import { Outlet, useLocation } from "react-router-dom";
import { AppSidebar } from "./AppSidebar";
import { Power } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Badge } from "@/components/ui/badge";
import { useInventoryValidation } from "@/hooks/useInventoryValidation";
import { InventoryAlertBanner } from "@/components/inventory/InventoryAlertBanner";

const pageTitles: Record<string, string> = {
  "/": "Inventory",
  "/place-order": "Place Order",
  "/restock": "Restock",
  "/orders": "Orders & Attendance",
  "/finance": "Finance Overview",
  "/manage-users": "Manage Users",
  "/notifications": "Notifications",
  "/ingredient-log": "Ingredient Log",
  "/inventory-adjustments": "Adjustments",
  "/manage-drinks": "Manage Drinks",
  "/audit-log": "Audit Log",
};

export function AppLayout() {
  const location = useLocation();
  const { displayName, role, signOut } = useAuth();
  const pageTitle = pageTitles[location.pathname] || "Dashboard";

  // Centralized inventory validation — runs on load, focus, and 11:59 PM
  const { result, lastCheck, hasCriticalAlerts } = useInventoryValidation();

  const handleLogout = async () => {
    await signOut();
  };

  return (
    <div className="flex min-h-screen w-full bg-background">
      <AppSidebar />
      
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="h-14 border-b border-border flex items-center justify-between px-6">
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold">{pageTitle}</h1>
            {hasCriticalAlerts && (
              <span className="flex h-2.5 w-2.5 rounded-full bg-destructive animate-pulse" title="Critical inventory alerts" />
            )}
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground flex items-center gap-2">
              Logged in as: <span className="text-foreground font-medium">{displayName}</span>
              <Badge variant="outline" className="capitalize">{role}</Badge>
            </span>
            <button 
              onClick={handleLogout}
              className="p-2 rounded-full bg-destructive text-destructive-foreground hover:opacity-90 transition-opacity"
              title="Logout"
            >
              <Power size={16} />
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-auto p-6">
          {/* Real-time alert banner visible to ALL users (employees + admins) */}
          <InventoryAlertBanner result={result} lastCheck={lastCheck} />
          <Outlet />
        </main>
      </div>
    </div>
  );
}
