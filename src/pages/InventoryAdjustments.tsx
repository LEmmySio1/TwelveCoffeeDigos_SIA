import { useState, useEffect } from "react";
import { Droplet, Bug, AlertTriangle, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getIngredients, Ingredient } from "@/lib/storage";
import {
  recordSpillage,
  recordSpoilage,
  writeOffExpiredStock,
  runDailyExpiryCheck,
  getAdjustments,
  InventoryAdjustment,
} from "@/lib/inventoryActions";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { format } from "date-fns";

const InventoryAdjustments = () => {
  const { user } = useAuth();
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [adjustments, setAdjustments] = useState<InventoryAdjustment[]>([]);
  const [selectedIngredient, setSelectedIngredient] = useState("");
  const [quantity, setQuantity] = useState<number>(0);
  const [reason, setReason] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const loadData = () => {
    setIngredients(getIngredients());
    setAdjustments(getAdjustments());
  };

  useEffect(() => {
    loadData();
    // Run daily expiry check on load
    const result = runDailyExpiryCheck(user?.username || "System");
    if (result.expired.length > 0) {
      toast.warning(`${result.expired.length} ingredient(s) have expired!`, {
        description: result.expired.map(e => e.name).join(", "),
      });
    }
    if (result.expiring.length > 0) {
      toast.info(`${result.expiring.length} ingredient(s) expiring soon`, {
        description: result.expiring.map(e => e.name).join(", "),
      });
    }
  }, []);

  const expiredIngredients = ingredients.filter(i => i.status === "EXPIRED" && i.stock > 0);
  const selectedItem = ingredients.find(i => i.id === selectedIngredient);

  const handleSpillage = () => {
    if (!selectedIngredient || quantity < 1) {
      toast.error("Select ingredient and enter quantity");
      return;
    }
    const success = recordSpillage(selectedIngredient, selectedItem!.name, quantity, reason || "No reason provided", user?.username || "Unknown");
    if (success) {
      toast.success(`Spillage recorded for ${selectedItem!.name}`);
      setSelectedIngredient("");
      setQuantity(0);
      setReason("");
      loadData();
    }
  };

  const handleSpoilage = () => {
    if (!selectedIngredient || quantity < 1) {
      toast.error("Select ingredient and enter quantity");
      return;
    }
    const success = recordSpoilage(selectedIngredient, selectedItem!.name, quantity, reason || "No reason provided", user?.username || "Unknown");
    if (success) {
      toast.success(`Spoilage recorded for ${selectedItem!.name}`);
      setSelectedIngredient("");
      setQuantity(0);
      setReason("");
      loadData();
    }
  };

  const handleWriteOff = (ingredient: Ingredient) => {
    writeOffExpiredStock(ingredient.id, user?.username || "Unknown");
    toast.success(`Wrote off ${ingredient.stock} ${ingredient.unit} of ${ingredient.name}`);
    loadData();
  };

  const filteredAdjustments = adjustments.filter(a =>
    a.ingredientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    a.type.toLowerCase().includes(searchQuery.toLowerCase()) ||
    a.reason.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getTypeBadge = (type: string) => {
    switch (type) {
      case "spillage": return <Badge className="bg-warning/20 text-warning-foreground border-warning/30">Spillage</Badge>;
      case "spoilage": return <Badge className="bg-destructive/20 text-destructive border-destructive/30">Spoilage</Badge>;
      case "expired": return <Badge className="bg-destructive/20 text-destructive border-destructive/30">Expired</Badge>;
      case "order_deduction": return <Badge className="bg-primary/20 text-primary border-primary/30">Order</Badge>;
      case "restock": return <Badge className="bg-success/20 text-success border-success/30">Restock</Badge>;
      default: return <Badge variant="secondary">{type}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="adjust">
        <TabsList>
          <TabsTrigger value="adjust">Record Adjustment</TabsTrigger>
          <TabsTrigger value="expired">Expired Items ({expiredIngredients.length})</TabsTrigger>
          <TabsTrigger value="log">Adjustment Log</TabsTrigger>
        </TabsList>

        <TabsContent value="adjust" className="space-y-4 mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Spillage Card */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Droplet size={18} />
                  Record Spillage
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-1">
                  <Label>Ingredient</Label>
                  <Select value={selectedIngredient} onValueChange={setSelectedIngredient}>
                    <SelectTrigger><SelectValue placeholder="Select ingredient" /></SelectTrigger>
                    <SelectContent>
                      {ingredients.map(i => (
                        <SelectItem key={i.id} value={i.id}>
                          {i.icon} {i.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Quantity {selectedItem ? `(${selectedItem.unit})` : ""}</Label>
                  <Input type="number" min="1" value={quantity || ""} onChange={e => setQuantity(Math.max(0, parseInt(e.target.value) || 0))} />
                </div>
                <div className="space-y-1">
                  <Label>Reason</Label>
                  <Textarea placeholder="e.g. Accidentally knocked over..." value={reason} onChange={e => setReason(e.target.value)} rows={2} />
                </div>
                <Button className="w-full" onClick={handleSpillage}>
                  <Droplet size={16} className="mr-2" /> Record Spillage
                </Button>
              </CardContent>
            </Card>

            {/* Spoilage Card */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Bug size={18} />
                  Record Spoilage
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-1">
                  <Label>Ingredient</Label>
                  <Select value={selectedIngredient} onValueChange={setSelectedIngredient}>
                    <SelectTrigger><SelectValue placeholder="Select ingredient" /></SelectTrigger>
                    <SelectContent>
                      {ingredients.map(i => (
                        <SelectItem key={i.id} value={i.id}>
                          {i.icon} {i.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label>Quantity {selectedItem ? `(${selectedItem.unit})` : ""}</Label>
                  <Input type="number" min="1" value={quantity || ""} onChange={e => setQuantity(Math.max(0, parseInt(e.target.value) || 0))} />
                </div>
                <div className="space-y-1">
                  <Label>Reason</Label>
                  <Textarea placeholder="e.g. Found mold, contaminated..." value={reason} onChange={e => setReason(e.target.value)} rows={2} />
                </div>
                <Button className="w-full" variant="destructive" onClick={handleSpoilage}>
                  <Bug size={16} className="mr-2" /> Record Spoilage
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="expired" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle size={18} />
                Expired Items with Remaining Stock
              </CardTitle>
            </CardHeader>
            <CardContent>
              {expiredIngredients.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">No expired items with stock remaining.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="bg-secondary/50 hover:bg-secondary/50">
                      <TableHead>Ingredient</TableHead>
                      <TableHead>Stock</TableHead>
                      <TableHead>Expiry</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {expiredIngredients.map(item => (
                      <TableRow key={item.id} className="bg-destructive/5">
                        <TableCell className="font-medium">{item.icon} {item.name}</TableCell>
                        <TableCell>{item.stock} {item.unit}</TableCell>
                        <TableCell className="text-destructive">{item.expiry}</TableCell>
                        <TableCell className="text-right">
                          <Button variant="destructive" size="sm" onClick={() => handleWriteOff(item)}>
                            Write Off Stock
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="log" className="mt-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Adjustment Log</CardTitle>
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                <Input
                  placeholder="Search adjustments..."
                  className="pl-10 bg-secondary border-0"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
              </div>
            </CardHeader>
            <CardContent>
              {filteredAdjustments.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">No adjustments recorded yet.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="bg-secondary/50 hover:bg-secondary/50">
                      <TableHead>Timestamp</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Ingredient</TableHead>
                      <TableHead>Quantity</TableHead>
                      <TableHead>Reason</TableHead>
                      <TableHead>By</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredAdjustments.slice(0, 100).map(adj => (
                      <TableRow key={adj.id}>
                        <TableCell className="text-muted-foreground whitespace-nowrap">
                          {format(new Date(adj.timestamp), "yyyy-MM-dd HH:mm")}
                        </TableCell>
                        <TableCell>{getTypeBadge(adj.type)}</TableCell>
                        <TableCell className="font-medium">{adj.ingredientName}</TableCell>
                        <TableCell className={adj.quantity < 0 ? "text-destructive" : "text-success"}>
                          {adj.quantity > 0 ? "+" : ""}{adj.quantity}
                        </TableCell>
                        <TableCell className="max-w-xs truncate">{adj.reason}</TableCell>
                        <TableCell>{adj.performedBy}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default InventoryAdjustments;
