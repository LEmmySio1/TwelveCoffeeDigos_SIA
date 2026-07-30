import { useState, useEffect } from "react";
import { AlertTriangle, XCircle, Bell, RefreshCw, ShieldAlert, Clock, Trash2, PackageX } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getIngredients, Ingredient, INVENTORY_UPDATED_EVENT } from "@/lib/storage";
import { runInventoryValidation, getValidationAlerts, clearValidationAlerts, ValidationAlert, ValidationResult } from "@/lib/inventoryValidator";
import { toast } from "sonner";

const LOW_STOCK_THRESHOLD = 200;

const Notifications = () => {
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [validationResult, setValidationResult] = useState<ValidationResult | null>(null);
  const [alertHistory, setAlertHistory] = useState<ValidationAlert[]>([]);

  const loadData = () => {
    setIngredients(getIngredients());
    setAlertHistory(getValidationAlerts());
  };

  const runValidation = () => {
    const result = runInventoryValidation("Admin Manual Check");
    setValidationResult(result);
    loadData();
    toast.success(`Validation complete — ${result.totalChecked} ingredients checked`, {
      description: `${result.expired.length} expired, ${result.outOfStock.length} out of stock, ${result.lowStock.length} low stock`,
    });
  };

  useEffect(() => {
    const result = runInventoryValidation("Notifications Page Load");
    setValidationResult(result);
    loadData();

    const handleInventoryUpdated = () => {
      setValidationResult(runInventoryValidation("Inventory Update"));
      loadData();
    };

    window.addEventListener(INVENTORY_UPDATED_EVENT, handleInventoryUpdated);

    return () => {
      window.removeEventListener(INVENTORY_UPDATED_EVENT, handleInventoryUpdated);
    };
  }, []);

  const handleClearHistory = () => {
    clearValidationAlerts();
    setAlertHistory([]);
    toast.success("Alert history cleared");
  };

  const outOfStock = ingredients.filter((i) => i.stock <= 0);
  const lowStock = ingredients.filter(
    (i) => i.stock > 0 && i.stock <= LOW_STOCK_THRESHOLD
  );
  const expiredItems = ingredients.filter((i) => i.status === "EXPIRED");
  const expiringItems = ingredients.filter((i) => i.status === "EXPIRING");

  const allAlerts = [
    ...outOfStock.map((i) => ({
      ingredient: i,
      level: "critical" as const,
      message: `OUT OF STOCK — ${i.name} has 0 ${i.unit} remaining`,
    })),
    ...expiredItems.map((i) => ({
      ingredient: i,
      level: "critical" as const,
      message: `EXPIRED — ${i.name} expired on ${i.expiry}`,
    })),
    ...lowStock.map((i) => ({
      ingredient: i,
      level: "warning" as const,
      message: `LOW STOCK — ${i.name} has ${i.stock} ${i.unit} remaining`,
    })),
    ...expiringItems
      .filter((i) => i.status !== "EXPIRED")
      .map((i) => ({
        ingredient: i,
        level: "warning" as const,
        message: `EXPIRING SOON — ${i.name} expires on ${i.expiry}`,
      })),
  ];

  return (
    <div className="space-y-6">
      {/* Validation Summary */}
      {validationResult && (
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <ShieldAlert size={20} className="text-primary" />
                <div>
                  <p className="text-sm font-semibold">Inventory Validation Engine</p>
                  <p className="text-xs text-muted-foreground">
                    {validationResult.totalChecked} ingredients checked — {validationResult.validCount} valid, {" "}
                    {validationResult.expired.length} expired, {validationResult.outOfStock.length} out of stock, {" "}
                    {validationResult.lowStock.length} low stock, {validationResult.expiringSoon.length} expiring soon
                  </p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={runValidation} className="gap-2">
                <RefreshCw size={14} />
                Re-validate
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="p-4 flex items-center gap-3">
            <PackageX className="text-destructive" size={24} />
            <div>
              <p className="text-2xl font-bold">{outOfStock.length}</p>
              <p className="text-xs text-muted-foreground">Out of Stock</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-destructive/30 bg-destructive/5">
          <CardContent className="p-4 flex items-center gap-3">
            <XCircle className="text-destructive" size={24} />
            <div>
              <p className="text-2xl font-bold">{expiredItems.length}</p>
              <p className="text-xs text-muted-foreground">Expired</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-warning/30 bg-warning/5">
          <CardContent className="p-4 flex items-center gap-3">
            <AlertTriangle className="text-warning" size={24} />
            <div>
              <p className="text-2xl font-bold">{lowStock.length}</p>
              <p className="text-xs text-muted-foreground">Low Stock</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-warning/30 bg-warning/5">
          <CardContent className="p-4 flex items-center gap-3">
            <Clock className="text-warning" size={24} />
            <div>
              <p className="text-2xl font-bold">{expiringItems.length}</p>
              <p className="text-xs text-muted-foreground">Expiring Soon</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Active Alerts Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Bell size={20} />
            Active Stock Alerts
            {allAlerts.length > 0 && (
              <Badge variant="destructive" className="ml-2">
                {allAlerts.length}
              </Badge>
            )}
          </CardTitle>
          <Button variant="outline" size="sm" onClick={loadData}>
            <RefreshCw size={14} className="mr-2" /> Refresh
          </Button>
        </CardHeader>
        <CardContent>
          {allAlerts.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Bell size={40} className="mx-auto mb-2 opacity-30" />
              <p>All ingredients are stocked and within expiry. No alerts.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-secondary/50 hover:bg-secondary/50">
                  <TableHead>Severity</TableHead>
                  <TableHead>Ingredient</TableHead>
                  <TableHead>Stock</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Alert</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {allAlerts.map((alert, idx) => (
                  <TableRow
                    key={`${alert.ingredient.id}-${idx}`}
                    className={
                      alert.level === "critical"
                        ? "bg-destructive/5"
                        : "bg-warning/5"
                    }
                  >
                    <TableCell>
                      {alert.level === "critical" ? (
                        <Badge variant="destructive">Critical</Badge>
                      ) : (
                        <Badge className="bg-warning/20 text-warning-foreground border-warning/30">
                          Warning
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="font-medium">
                      {alert.ingredient.icon} {alert.ingredient.name}
                    </TableCell>
                    <TableCell>
                      {alert.ingredient.stock} {alert.ingredient.unit}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          alert.ingredient.status === "EXPIRED"
                            ? "destructive"
                            : alert.ingredient.status === "EXPIRING"
                            ? "outline"
                            : "secondary"
                        }
                      >
                        {alert.ingredient.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm">{alert.message}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Validation Alert History (Manager Only) */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <ShieldAlert size={20} />
            Validation History Log
            {alertHistory.length > 0 && (
              <Badge variant="secondary" className="ml-2">
                {alertHistory.length}
              </Badge>
            )}
          </CardTitle>
          {alertHistory.length > 0 && (
            <Button variant="ghost" size="sm" onClick={handleClearHistory} className="gap-2 text-destructive hover:text-destructive">
              <Trash2 size={14} />
              Clear History
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {alertHistory.length === 0 ? (
            <div className="text-center py-6 text-muted-foreground">
              <ShieldAlert size={36} className="mx-auto mb-2 opacity-30" />
              <p className="text-sm">No validation history recorded yet.</p>
            </div>
          ) : (
            <ScrollArea className="h-[300px]">
              <Table>
                <TableHeader>
                  <TableRow className="bg-secondary/50 hover:bg-secondary/50">
                    <TableHead>Time</TableHead>
                    <TableHead>Severity</TableHead>
                    <TableHead>Ingredient</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Details</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {alertHistory.map((alert) => (
                    <TableRow key={alert.id}>
                      <TableCell className="text-xs whitespace-nowrap">
                        {new Date(alert.timestamp).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        {alert.severity === "critical" ? (
                          <Badge variant="destructive" className="text-[10px]">Critical</Badge>
                        ) : (
                          <Badge className="bg-warning/20 text-warning-foreground border-warning/30 text-[10px]">Warning</Badge>
                        )}
                      </TableCell>
                      <TableCell className="font-medium text-sm">{alert.ingredientName}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-[10px] capitalize">
                          {alert.type.replace(/_/g, " ")}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{alert.message}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Notifications;
