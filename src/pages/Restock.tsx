import { useState, useEffect } from "react";
import { Search, Plus, Minus, RefreshCw, Calendar } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getIngredients, updateIngredientStock, addAuditLog, Ingredient } from "@/lib/storage";
import { saveRestockEntry, getRestockLog, RestockEntry } from "@/lib/inventoryActions";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { format } from "date-fns";

interface RestockCartItem {
  ingredient: Ingredient;
  quantity: number;
  newExpiry: string;
}

const Restock = () => {
  const { user } = useAuth();
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [restockLog, setRestockLog] = useState<RestockEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [cart, setCart] = useState<RestockCartItem[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadData = () => {
    setIngredients(getIngredients());
    setRestockLog(getRestockLog());
  };

  useEffect(() => { loadData(); }, []);

  const filteredIngredients = ingredients.filter(i =>
    i.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleSelectIngredient = (ingredient: Ingredient) => {
    const existing = cart.find(c => c.ingredient.id === ingredient.id);
    if (existing) {
      setCart(cart.map(c => c.ingredient.id === ingredient.id ? { ...c, quantity: c.quantity + 1 } : c));
    } else {
      setCart([...cart, { ingredient, quantity: 1, newExpiry: "" }]);
    }
  };

  const handleUpdateQuantity = (id: string, delta: number) => {
    setCart(cart.map(c => {
      if (c.ingredient.id === id) {
        const newQty = c.quantity + delta;
        return newQty > 0 ? { ...c, quantity: newQty } : c;
      }
      return c;
    }).filter(c => c.quantity > 0));
  };

  const handleSetQuantity = (id: string, qty: number) => {
    if (qty < 1) return;
    setCart(cart.map(c => c.ingredient.id === id ? { ...c, quantity: qty } : c));
  };

  const handleSetExpiry = (id: string, expiry: string) => {
    setCart(cart.map(c => c.ingredient.id === id ? { ...c, newExpiry: expiry } : c));
  };

  const handleRemoveItem = (id: string) => {
    setCart(cart.filter(c => c.ingredient.id !== id));
  };

  const handleSubmitRestock = () => {
    if (cart.length === 0) { toast.error("Cart is empty"); return; }
    setIsSubmitting(true);

    cart.forEach(item => {
      // Pass new expiry date to auto-update status
      const newExpiry = item.newExpiry || undefined;
      updateIngredientStock(item.ingredient.id, item.quantity, newExpiry);
      saveRestockEntry({
        ingredientId: item.ingredient.id,
        ingredientName: item.ingredient.name,
        quantity: item.quantity,
        performedBy: user?.username || "Unknown",
      });
    });

    const summary = cart.map(c => `${c.quantity} ${c.ingredient.unit} ${c.ingredient.name}`).join(", ");
    addAuditLog("RESTOCK", user?.username || "Unknown", `Restocked: ${summary}`);
    toast.success("Restock complete!", { description: `${cart.length} item(s) restocked` });

    setCart([]);
    setIsSubmitting(false);
    loadData();
  };

  const totalItems = cart.reduce((s, c) => s + c.quantity, 0);

  return (
    <div className="space-y-4">
      <Tabs defaultValue="restock">
        <TabsList>
          <TabsTrigger value="restock">Restock</TabsTrigger>
          <TabsTrigger value="log">Restock Log</TabsTrigger>
        </TabsList>

        <TabsContent value="restock" className="mt-4">
          <div className="flex h-[calc(100vh-200px)] gap-4">
            {/* Ingredient Grid */}
            <div className="flex-1 flex flex-col min-w-0">
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                <Input
                  placeholder="Search ingredients..."
                  className="pl-10 bg-secondary border-0"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                />
              </div>

              <div className="flex-1 overflow-auto">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                  {filteredIngredients.map(ingredient => {
                    const inCart = cart.find(c => c.ingredient.id === ingredient.id);
                    return (
                      <Card
                        key={ingredient.id}
                        className="cursor-pointer hover:shadow-md transition-shadow relative"
                        onClick={() => handleSelectIngredient(ingredient)}
                      >
                        <CardContent className="p-4 text-center">
                          <div className="text-3xl mb-2">{ingredient.icon}</div>
                          <h4 className="font-medium text-sm line-clamp-1">{ingredient.name}</h4>
                          <p className="text-xs text-muted-foreground mt-1">
                            Stock: {ingredient.stock} {ingredient.unit}
                          </p>
                          {inCart && (
                            <div className="absolute top-2 right-2 bg-primary text-primary-foreground text-xs w-6 h-6 rounded-full flex items-center justify-center font-bold">
                              {inCart.quantity}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Restock Cart */}
            <div className="w-80 flex-shrink-0 hidden lg:block">
              <Card className="h-full flex flex-col">
                <div className="p-4 pb-3 border-b">
                  <h3 className="font-semibold flex items-center gap-2">
                    <RefreshCw size={18} />
                    Restock Cart
                    {totalItems > 0 && (
                      <span className="ml-auto bg-primary text-primary-foreground text-xs px-2 py-1 rounded-full">
                        {totalItems}
                      </span>
                    )}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">By: {user?.username}</p>
                </div>

                <div className="flex-1 flex flex-col p-4 pt-0">
                  {cart.length === 0 ? (
                    <div className="flex-1 flex items-center justify-center text-muted-foreground">
                      <p className="text-sm">Tap ingredients to add</p>
                    </div>
                  ) : (
                    <>
                      <ScrollArea className="flex-1 -mx-4 px-4 mt-3">
                        <div className="space-y-3">
                          {cart.map(item => (
                            <div key={item.ingredient.id} className="bg-secondary/50 rounded-lg p-3 space-y-2">
                              <div className="flex gap-3">
                                <div className="text-2xl flex-shrink-0">{item.ingredient.icon}</div>
                                <div className="flex-1 min-w-0">
                                  <h4 className="font-medium text-sm line-clamp-1">{item.ingredient.name}</h4>
                                  <p className="text-xs text-muted-foreground">{item.ingredient.unit}</p>
                                  <div className="flex items-center gap-2 mt-2">
                                    <Button variant="outline" size="icon" className="h-7 w-7" onClick={e => { e.stopPropagation(); handleUpdateQuantity(item.ingredient.id, -1); }}>
                                      <Minus size={14} />
                                    </Button>
                                    <Input
                                      type="number"
                                      className="w-16 h-7 text-center text-sm"
                                      value={item.quantity}
                                      onClick={e => e.stopPropagation()}
                                      onChange={e => handleSetQuantity(item.ingredient.id, parseInt(e.target.value) || 1)}
                                      min="1"
                                    />
                                    <Button variant="outline" size="icon" className="h-7 w-7" onClick={e => { e.stopPropagation(); handleUpdateQuantity(item.ingredient.id, 1); }}>
                                      <Plus size={14} />
                                    </Button>
                                    <Button variant="ghost" size="sm" className="ml-auto text-destructive text-xs h-7" onClick={e => { e.stopPropagation(); handleRemoveItem(item.ingredient.id); }}>
                                      Remove
                                    </Button>
                                  </div>
                                </div>
                              </div>
                              {/* New Expiry Date */}
                              <div className="flex items-center gap-2 pl-10">
                                <Calendar size={12} className="text-muted-foreground flex-shrink-0" />
                                <Input
                                  type="date"
                                  className="h-7 text-xs flex-1"
                                  value={item.newExpiry}
                                  onClick={e => e.stopPropagation()}
                                  onChange={e => handleSetExpiry(item.ingredient.id, e.target.value)}
                                  placeholder="New expiry"
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </ScrollArea>

                      <div className="space-y-3 pt-3 mt-3 border-t">
                        <Separator />
                        <div className="grid grid-cols-2 gap-2">
                          <Button variant="outline" onClick={() => setCart([])} disabled={isSubmitting}>
                            Clear
                          </Button>
                          <Button onClick={handleSubmitRestock} disabled={isSubmitting || cart.length === 0}>
                            Restock All
                          </Button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="log" className="mt-4">
          <Card>
            <div className="p-4">
              <h3 className="font-semibold mb-4">Restock History</h3>
              {restockLog.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">No restock entries yet.</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="bg-secondary/50 hover:bg-secondary/50">
                      <TableHead>Timestamp</TableHead>
                      <TableHead>Ingredient</TableHead>
                      <TableHead>Quantity Added</TableHead>
                      <TableHead>By</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {restockLog.slice(0, 100).map(entry => (
                      <TableRow key={entry.id}>
                        <TableCell className="text-muted-foreground whitespace-nowrap">
                          {format(new Date(entry.timestamp), "yyyy-MM-dd HH:mm")}
                        </TableCell>
                        <TableCell className="font-medium">{entry.ingredientName}</TableCell>
                        <TableCell className="text-success">+{entry.quantity}</TableCell>
                        <TableCell>{entry.performedBy}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default Restock;
