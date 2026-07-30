import { useState, useEffect } from "react";
import { Search, Plus, Pencil, Trash2, ChevronDown, ChevronRight, History } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  getIngredients,
  saveIngredient,
  updateIngredient,
  archiveIngredient,
  addAuditLog,
  Ingredient,
  calculateExpiryDaysLeft,
  INVENTORY_UPDATED_EVENT,
} from "@/lib/storage";
import { getAdjustments, InventoryAdjustment, getRestockLog, RestockEntry } from "@/lib/inventoryActions";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { format } from "date-fns";

const icons = ["☕", "🥛", "🍨", "🌾", "🧂", "🍯", "🍫", "🍵", "🧊", "🍓", "🥭", "🫐"];
const units = ["g", "ml", "scoop", "pc", "kg", "L"];

interface BatchHistoryItem {
  id: string;
  type: string;
  quantity: number;
  reason: string;
  performedBy: string;
  timestamp: string;
}

function getBatchHistory(ingredientId: string): BatchHistoryItem[] {
  const adjustments = getAdjustments();
  const restockLog = getRestockLog();

  const items: BatchHistoryItem[] = [];

  // Add adjustments for this ingredient
  adjustments
    .filter(a => a.ingredientId === ingredientId)
    .forEach(a => {
      items.push({
        id: a.id,
        type: a.type,
        quantity: a.quantity,
        reason: a.reason,
        performedBy: a.performedBy,
        timestamp: a.timestamp,
      });
    });

  // Sort by timestamp descending
  items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  return items.slice(0, 50); // Cap at 50
}

function getTypeLabel(type: string): { label: string; color: string } {
  switch (type) {
    case "restock": return { label: "Restock", color: "text-success" };
    case "order_deduction": return { label: "Order", color: "text-primary" };
    case "spillage": return { label: "Spillage", color: "text-warning" };
    case "spoilage": return { label: "Spoilage", color: "text-warning" };
    case "expired": return { label: "Expired", color: "text-destructive" };
    default: return { label: type, color: "text-muted-foreground" };
  }
}

export function InventoryTable() {
  const { user } = useAuth();
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedIngredient, setSelectedIngredient] = useState<Ingredient | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  
  // Form state
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("☕");
  const [stock, setStock] = useState<number>(0);
  const [unit, setUnit] = useState("g");
  const [expiry, setExpiry] = useState("");
  const [costPerUnit, setCostPerUnit] = useState<number>(0);

  const loadIngredients = () => {
    setIngredients(getIngredients());
  };

  useEffect(() => {
    loadIngredients();

    const handleInventoryUpdated = () => loadIngredients();
    window.addEventListener(INVENTORY_UPDATED_EVENT, handleInventoryUpdated);

    return () => {
      window.removeEventListener(INVENTORY_UPDATED_EVENT, handleInventoryUpdated);
    };
  }, []);

  const filteredIngredients = ingredients.filter(item =>
    item.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const calculateDaysLeft = (expiryDate: string | null): number | null => {
    return calculateExpiryDaysLeft(expiryDate);
  };

  const getStatus = (expiryDate: string | null): "OK" | "EXPIRING" | "EXPIRED" => {
    const daysLeft = calculateDaysLeft(expiryDate);
    if (daysLeft === null) return "OK";
    if (daysLeft <= 0) return "EXPIRED";
    if (daysLeft <= 5) return "EXPIRING";
    return "OK";
  };

  const getComputedStatus = (item: Ingredient): { label: string; color: string } => {
    const expiryStatus = getStatus(item.expiry);
    if (expiryStatus === "EXPIRED") return { label: "Expired", color: "text-destructive font-semibold" };
    if (item.stock <= 0) return { label: "Out of Stock", color: "text-destructive font-semibold" };
    if (item.stock <= 200) return { label: "Low Stock", color: "text-warning font-semibold" };
    if (expiryStatus === "EXPIRING") return { label: "Expiring Soon", color: "text-warning font-semibold" };
    return { label: "Available", color: "text-success font-semibold" };
  };

  const resetForm = () => {
    setName("");
    setIcon("☕");
    setStock(0);
    setUnit("g");
    setExpiry("");
    setCostPerUnit(0);
    setSelectedIngredient(null);
  };

  const handleAddIngredient = () => {
    if (!name.trim()) {
      toast.error("Please enter an ingredient name");
      return;
    }

    if (stock < 0) {
      toast.error("Stock cannot be negative");
      return;
    }

    const status = getStatus(expiry || null);

    saveIngredient({
      name: name.trim(),
      icon,
      stock,
      unit,
      expiry: expiry || null,
      status,
      costPerUnit,
      lastUpdatedBy: user?.username,
      lastUpdatedAt: new Date().toISOString(),
    });

    addAuditLog("INGREDIENT_ADDED", user?.username || "Unknown", `Added ingredient: ${name}`);
    toast.success(`Added ${name}!`);
    loadIngredients();
    resetForm();
    setIsAddOpen(false);
  };

  const handleEditClick = (ingredient: Ingredient) => {
    setSelectedIngredient(ingredient);
    setName(ingredient.name);
    setIcon(ingredient.icon);
    setStock(ingredient.stock);
    setUnit(ingredient.unit);
    setExpiry(ingredient.expiry || "");
    setCostPerUnit(ingredient.costPerUnit || 0);
    setIsEditOpen(true);
  };

  const handleEditIngredient = () => {
    if (!selectedIngredient) return;
    
    if (!name.trim()) {
      toast.error("Please enter an ingredient name");
      return;
    }

    if (stock < 0) {
      toast.error("Stock cannot be negative");
      return;
    }

    const status = getStatus(expiry || null);

    updateIngredient(selectedIngredient.id, {
      name: name.trim(),
      icon,
      stock,
      unit,
      expiry: expiry || null,
      status,
      costPerUnit,
      lastUpdatedBy: user?.username,
      lastUpdatedAt: new Date().toISOString(),
    });

    addAuditLog("INGREDIENT_EDITED", user?.username || "Unknown", `Edited ingredient: ${name}`);
    toast.success(`Updated ${name}!`);
    loadIngredients();
    resetForm();
    setIsEditOpen(false);
  };

  const handleDeleteClick = (ingredient: Ingredient) => {
    setSelectedIngredient(ingredient);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (!selectedIngredient) return;
    
    archiveIngredient(selectedIngredient.id);
    addAuditLog("INGREDIENT_DELETED", user?.username || "Unknown", `Archived ingredient: ${selectedIngredient.name}`);
    toast.success(`Archived ${selectedIngredient.name}`);
    loadIngredients();
    setDeleteDialogOpen(false);
    setSelectedIngredient(null);
  };

  const getDaysLeftBadge = (expiryDate: string | null) => {
    const daysLeft = calculateDaysLeft(expiryDate);
    if (daysLeft === null) return <span className="text-muted-foreground">NO EXPIRY</span>;
    if (daysLeft <= 0) return <span className="status-danger">{daysLeft} days</span>;
    if (daysLeft <= 3) return <span className="status-warning">{daysLeft} days</span>;
    return <span className="text-muted-foreground">{daysLeft} days</span>;
  };

  const isAdmin = user?.role === "admin";

  const toggleExpand = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const IngredientForm = ({ onSubmit, submitLabel }: { onSubmit: () => void; submitLabel: string }) => (
    <div className="space-y-4 pt-4">
      <div className="grid grid-cols-4 gap-4">
        <div className="space-y-2">
          <Label>Icon</Label>
          <Select value={icon} onValueChange={setIcon}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {icons.map((i) => (
                <SelectItem key={i} value={i}>{i}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="col-span-3 space-y-2">
          <Label>Name</Label>
          <Input
            placeholder="Ingredient name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="space-y-2">
          <Label>Stock</Label>
          <Input
            type="number"
            min="0"
            value={stock || ""}
            onChange={(e) => setStock(Math.max(0, parseInt(e.target.value) || 0))}
          />
        </div>
        <div className="space-y-2">
          <Label>Unit</Label>
          <Select value={unit} onValueChange={setUnit}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {units.map((u) => (
                <SelectItem key={u} value={u}>{u}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label>Cost/Unit (₱)</Label>
          <Input
            type="number"
            min="0"
            step="0.01"
            value={costPerUnit || ""}
            onChange={(e) => setCostPerUnit(Math.max(0, parseFloat(e.target.value) || 0))}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Expiry Date (optional)</Label>
        <Input
          type="date"
          value={expiry}
          onChange={(e) => setExpiry(e.target.value)}
        />
      </div>

      <Button className="w-full" onClick={onSubmit}>
        {submitLabel}
      </Button>
    </div>
  );

  const colCount = isAdmin ? 8 : 7;

  return (
    <div className="bg-card rounded-xl border border-border">
      {/* Toolbar */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div className="relative w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
          <Input
            placeholder="Search inventory..."
            className="pl-10 bg-secondary border-0"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        {isAdmin && (
          <Dialog open={isAddOpen} onOpenChange={(open) => { setIsAddOpen(open); if (!open) resetForm(); }}>
            <DialogTrigger asChild>
              <Button variant="outline" className="gap-2">
                <Plus size={16} />
                Add Ingredient
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add New Ingredient</DialogTitle>
                <DialogDescription>
                  Enter the details for the new ingredient below.
                </DialogDescription>
              </DialogHeader>
              <IngredientForm onSubmit={handleAddIngredient} submitLabel="Add Ingredient" />
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Table */}
      <Table>
        <TableHeader>
          <TableRow className="bg-secondary/50 hover:bg-secondary/50">
            <TableHead className="font-semibold w-8"></TableHead>
            <TableHead className="font-semibold">Ingredient</TableHead>
            <TableHead className="font-semibold">Stock</TableHead>
            <TableHead className="font-semibold">Unit</TableHead>
            <TableHead className="font-semibold">Cost/Unit</TableHead>
            <TableHead className="font-semibold">Expiry</TableHead>
            <TableHead className="font-semibold">Days Left</TableHead>
            <TableHead className="font-semibold">Status</TableHead>
            {isAdmin && <TableHead className="font-semibold text-right">Actions</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {filteredIngredients.map((item) => {
            const status = getStatus(item.expiry);
            const isExpanded = expandedId === item.id;
            const batchHistory = isExpanded ? getBatchHistory(item.id) : [];
            return (
              <>
                <TableRow 
                  key={item.id}
                  className={cn(
                    "cursor-pointer",
                    status === "EXPIRING" && "bg-warning/5",
                    status === "EXPIRED" && "bg-destructive/5"
                  )}
                  onClick={() => toggleExpand(item.id)}
                >
                  <TableCell className="w-8 px-2">
                    {isExpanded ? <ChevronDown size={16} className="text-muted-foreground" /> : <ChevronRight size={16} className="text-muted-foreground" />}
                  </TableCell>
                  <TableCell className="font-medium">
                    <div className="flex flex-col">
                      <span>
                        <span className="mr-2">{item.icon}</span>
                        {item.name}
                      </span>
                      {item.lastUpdatedBy && (
                        <span className="text-xs text-muted-foreground">
                          Last updated by {item.lastUpdatedBy}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>{item.stock}</TableCell>
                  <TableCell className="text-muted-foreground">{item.unit}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {item.costPerUnit ? `₱${item.costPerUnit.toFixed(2)}` : "-"}
                  </TableCell>
                  <TableCell>
                    {item.expiry || <span className="text-muted-foreground">NO EXPIRY</span>}
                  </TableCell>
                  <TableCell>
                    {getDaysLeftBadge(item.expiry)}
                  </TableCell>
                  <TableCell>
                    {(() => {
                      const computed = getComputedStatus(item);
                      return <span className={computed.color}>{computed.label}</span>;
                    })()}
                  </TableCell>
                  {isAdmin && (
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2" onClick={e => e.stopPropagation()}>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEditClick(item)}
                        >
                          <Pencil size={16} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive"
                          onClick={() => handleDeleteClick(item)}
                        >
                          <Trash2 size={16} />
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
                {/* Batch History Expandable Row */}
                {isExpanded && (
                  <TableRow key={`${item.id}-history`} className="bg-muted/30 hover:bg-muted/30">
                    <TableCell colSpan={isAdmin ? 9 : 8} className="p-0">
                      <div className="px-6 py-3">
                        <div className="flex items-center gap-2 mb-2">
                          <History size={14} className="text-muted-foreground" />
                          <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Batch History</span>
                        </div>
                        {batchHistory.length === 0 ? (
                          <p className="text-xs text-muted-foreground py-2">No activity recorded yet.</p>
                        ) : (
                          <ScrollArea className="max-h-48">
                            <div className="space-y-1">
                              {batchHistory.map(entry => {
                                const typeInfo = getTypeLabel(entry.type);
                                return (
                                  <div key={entry.id} className="flex items-center gap-3 text-xs py-1.5 border-b border-border/50 last:border-0">
                                    <span className="text-muted-foreground w-32 flex-shrink-0">
                                      {format(new Date(entry.timestamp), "MMM dd, yyyy HH:mm")}
                                    </span>
                                    <span className={cn("w-20 flex-shrink-0 font-medium", typeInfo.color)}>
                                      {typeInfo.label}
                                    </span>
                                    <span className={cn("w-16 flex-shrink-0 font-medium text-right", entry.quantity > 0 ? "text-success" : "text-destructive")}>
                                      {entry.quantity > 0 ? "+" : ""}{entry.quantity}
                                    </span>
                                    <span className="text-muted-foreground flex-1 truncate">{entry.reason}</span>
                                    <span className="text-muted-foreground w-20 flex-shrink-0 text-right">{entry.performedBy}</span>
                                  </div>
                                );
                              })}
                            </div>
                          </ScrollArea>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </>
            );
          })}
        </TableBody>
      </Table>

      {/* Edit Dialog */}
      <Dialog open={isEditOpen} onOpenChange={(open) => { setIsEditOpen(open); if (!open) resetForm(); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Ingredient</DialogTitle>
            <DialogDescription>
              Update the ingredient details below.
            </DialogDescription>
          </DialogHeader>
          <IngredientForm onSubmit={handleEditIngredient} submitLabel="Save Changes" />
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive Ingredient?</AlertDialogTitle>
            <AlertDialogDescription>
              This will archive "{selectedIngredient?.name}". The ingredient will be hidden from the inventory but kept for historical records.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Archive
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
