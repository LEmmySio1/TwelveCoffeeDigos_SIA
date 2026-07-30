import { useState, useEffect, useCallback } from "react";
import { ShoppingCart, AlertTriangle, XCircle, RefreshCw, CheckCircle, Clock, PackageX } from "lucide-react";
import { StatCard } from "@/components/inventory/StatCard";
import { InventoryTable } from "@/components/inventory/InventoryTable";
import { getTodayOrders, getIngredients, calculateExpiryDaysLeft, INVENTORY_UPDATED_EVENT } from "@/lib/storage";
import { runInventoryValidation } from "@/lib/inventoryValidator";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const Index = () => {
  const [todayOrderCount, setTodayOrderCount] = useState(0);
  const [lowCount, setLowCount] = useState(0);
  const [expiredCount, setExpiredCount] = useState(0);
  const [outOfStockCount, setOutOfStockCount] = useState(0);
  const [okCount, setOkCount] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastCheckTime, setLastCheckTime] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const recalcStats = useCallback(() => {
    setTodayOrderCount(getTodayOrders().length);
    const ingredients = getIngredients();
    let low = 0, expired = 0, ok = 0, oos = 0;

    ingredients.forEach(item => {
      if (item.expiry) {
        const diffDays = calculateExpiryDaysLeft(item.expiry) ?? 0;
        if (diffDays <= 0) { expired++; return; }
        if (diffDays <= 5) { low++; return; }
      }
      if (item.stock <= 0) { oos++; return; }
      if (item.stock <= 200) { low++; return; }
      ok++;
    });

    setLowCount(low);
    setExpiredCount(expired);
    setOutOfStockCount(oos);
    setOkCount(ok);
  }, []);

  useEffect(() => {
    // Run centralized validation on page load
    const result = runInventoryValidation("Dashboard Load");
    if (result.expired.length > 0) {
      toast.warning(`${result.expired.length} ingredient(s) have expired!`, {
        description: result.expired.map(e => e.name).join(", "),
      });
    }
    recalcStats();
    setLastCheckTime(new Date().toLocaleTimeString());

    const handleInventoryUpdated = () => {
      recalcStats();
      setRefreshKey(prev => prev + 1);
      setLastCheckTime(new Date().toLocaleTimeString());
    };

    window.addEventListener(INVENTORY_UPDATED_EVENT, handleInventoryUpdated);

    return () => {
      window.removeEventListener(INVENTORY_UPDATED_EVENT, handleInventoryUpdated);
    };
  }, [recalcStats]);

  const handleManualExpiryCheck = () => {
    setIsRefreshing(true);
    
    // Run centralized validation
    const result = runInventoryValidation("Manual Dashboard Check");

    const now = new Date();
    setLastCheckTime(now.toLocaleTimeString());

    setTimeout(() => {
      recalcStats();
      setRefreshKey(prev => prev + 1);
      setIsRefreshing(false);

      if (result.expired.length > 0) {
        toast.warning(`${result.expired.length} expired ingredient(s) found and removed`, {
          description: result.expired.map(e => e.name).join(", "),
          duration: 8000,
        });
      } else {
        toast.success("Validation complete — all ingredients are valid", {
          duration: 4000,
        });
      }
    }, 600);
  };

  return (
    <div className="space-y-6">
      {/* Quick Actions Bar */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">Inventory Dashboard</h2>
          <p className="text-sm text-muted-foreground">
            Monitor stock levels, expiry status, and ingredient health
          </p>
        </div>
        <div className="flex items-center gap-3">
          {lastCheckTime && (
            <span className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Clock size={12} />
              Last check: {lastCheckTime}
            </span>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={handleManualExpiryCheck}
            disabled={isRefreshing}
            className="gap-2"
          >
            <RefreshCw size={14} className={isRefreshing ? "animate-spin" : ""} />
            {isRefreshing ? "Validating..." : "Run Validation"}
          </Button>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard 
          icon={ShoppingCart} 
          label="Today's Orders" 
          value={todayOrderCount} 
        />
        <StatCard 
          icon={CheckCircle} 
          label="Available" 
          value={okCount} 
          variant="default"
        />
        <StatCard 
          icon={AlertTriangle} 
          label="Low / Expiring" 
          value={lowCount} 
          variant="warning"
        />
        <StatCard 
          icon={PackageX} 
          label="Out of Stock" 
          value={outOfStockCount} 
          variant="danger"
        />
        <StatCard 
          icon={XCircle} 
          label="Expired" 
          value={expiredCount} 
          variant="danger"
        />
      </div>

      {/* Inventory Table */}
      <InventoryTable key={refreshKey} />
    </div>
  );
};

export default Index;
