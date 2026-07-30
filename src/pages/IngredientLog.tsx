import { useState, useEffect, useMemo } from "react";
import { BookOpen, Search, Calendar, Filter } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getAllIngredients, Ingredient } from "@/lib/storage";
import { getAdjustments, InventoryAdjustment } from "@/lib/inventoryActions";
import { format } from "date-fns";

const IngredientLog = () => {
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [adjustments, setAdjustments] = useState<InventoryAdjustment[]>([]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");

  useEffect(() => {
    setIngredients(getAllIngredients());
    setAdjustments(getAdjustments());
  }, []);

  // Build a combined log: ingredient additions + all adjustments
  const logEntries = useMemo(() => {
    const entries: Array<{
      id: string;
      date: string;
      ingredientName: string;
      icon: string;
      type: string;
      detail: string;
      quantity: string;
      performedBy: string;
    }> = [];

    // Ingredient creation entries
    ingredients.forEach((ing) => {
      const addedDate = ing.lastUpdatedAt || new Date().toISOString();
      entries.push({
        id: `add-${ing.id}`,
        date: addedDate,
        ingredientName: ing.name,
        icon: ing.icon,
        type: "added",
        detail: `Initial stock: ${ing.stock} ${ing.unit}${ing.expiry ? ` | Expires: ${ing.expiry}` : ""}`,
        quantity: `${ing.stock} ${ing.unit}`,
        performedBy: ing.lastUpdatedBy || "System",
      });
    });

    // Adjustment entries
    adjustments.forEach((adj) => {
      entries.push({
        id: adj.id,
        date: adj.timestamp,
        ingredientName: adj.ingredientName,
        icon: "",
        type: adj.type,
        detail: adj.reason,
        quantity: `${adj.quantity > 0 ? "+" : ""}${adj.quantity}`,
        performedBy: adj.performedBy,
      });
    });

    // Sort by date descending
    entries.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return entries;
  }, [ingredients, adjustments]);

  const filteredEntries = logEntries.filter((entry) => {
    const matchesSearch = entry.ingredientName.toLowerCase().includes(search.toLowerCase()) ||
      entry.detail.toLowerCase().includes(search.toLowerCase());
    const matchesType = typeFilter === "all" || entry.type === typeFilter;
    return matchesSearch && matchesType;
  });

  const getTypeBadge = (type: string) => {
    switch (type) {
      case "added":
        return <Badge className="bg-primary/10 text-primary border-primary/20">Added</Badge>;
      case "restock":
        return <Badge className="bg-success/20 text-success border-success/30">Restock</Badge>;
      case "order_deduction":
        return <Badge variant="secondary">Order</Badge>;
      case "spillage":
        return <Badge className="bg-warning/20 text-warning-foreground border-warning/30">Spillage</Badge>;
      case "spoilage":
        return <Badge className="bg-warning/20 text-warning-foreground border-warning/30">Spoilage</Badge>;
      case "expired":
        return <Badge variant="destructive">Expired</Badge>;
      default:
        return <Badge variant="outline">{type}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-primary/10">
          <BookOpen size={22} className="text-primary" />
        </div>
        <div>
          <h2 className="text-xl font-bold">Ingredient Log Book</h2>
          <p className="text-sm text-muted-foreground">Complete history of all ingredient additions, adjustments, and removals</p>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
              <Input
                placeholder="Search by ingredient or detail..."
                className="pl-9 bg-secondary/50 border-0"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-[180px]">
                <Filter size={14} className="mr-2" />
                <SelectValue placeholder="Filter type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="added">Added</SelectItem>
                <SelectItem value="restock">Restock</SelectItem>
                <SelectItem value="order_deduction">Order Deduction</SelectItem>
                <SelectItem value="spillage">Spillage</SelectItem>
                <SelectItem value="spoilage">Spoilage</SelectItem>
                <SelectItem value="expired">Expired</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold">{ingredients.filter(i => !i.isArchived).length}</p>
            <p className="text-xs text-muted-foreground">Active Ingredients</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold">{adjustments.filter(a => a.type === "restock").length}</p>
            <p className="text-xs text-muted-foreground">Total Restocks</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold">{adjustments.filter(a => a.type === "expired").length}</p>
            <p className="text-xs text-muted-foreground">Expired Removals</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-center">
            <p className="text-2xl font-bold">{filteredEntries.length}</p>
            <p className="text-xs text-muted-foreground">Total Log Entries</p>
          </CardContent>
        </Card>
      </div>

      {/* Log Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Calendar size={18} />
            Activity Log
            <Badge variant="outline" className="ml-1">{filteredEntries.length}</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {filteredEntries.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <BookOpen size={40} className="mx-auto mb-2 opacity-30" />
              <p>No log entries found.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-secondary/50 hover:bg-secondary/50">
                  <TableHead>Date & Time</TableHead>
                  <TableHead>Ingredient</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Quantity</TableHead>
                  <TableHead>Details</TableHead>
                  <TableHead>By</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredEntries.slice(0, 200).map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="text-sm whitespace-nowrap">
                      <div className="flex flex-col">
                        <span className="font-medium">{format(new Date(entry.date), "MMM dd, yyyy")}</span>
                        <span className="text-xs text-muted-foreground">{format(new Date(entry.date), "hh:mm a")}</span>
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">
                      {entry.icon && <span className="mr-1.5">{entry.icon}</span>}
                      {entry.ingredientName}
                    </TableCell>
                    <TableCell>{getTypeBadge(entry.type)}</TableCell>
                    <TableCell className="font-mono text-sm">{entry.quantity}</TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-[250px] truncate">
                      {entry.detail}
                    </TableCell>
                    <TableCell className="text-sm">{entry.performedBy}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default IngredientLog;
