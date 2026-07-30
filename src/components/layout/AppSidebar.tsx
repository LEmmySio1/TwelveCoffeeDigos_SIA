import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { 
  Menu, 
  ShoppingCart, 
  Package, 
  RefreshCw, 
  ClipboardList, 
  DollarSign, 
  ChevronLeft,
  Users,
  Shield,
  Droplet,
  Coffee,
  Bell,
  BookOpen
} from "lucide-react";
import twelveLogo from "@/assets/twelve-logo.jpg";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";

interface NavItemProps {
  to: string;
  icon: React.ReactNode;
  label: string;
  collapsed: boolean;
}

const NavItem = ({ to, icon, label, collapsed }: NavItemProps) => {
  const location = useLocation();
  const isActive = location.pathname === to;
  
  return (
    <NavLink
      to={to}
      className={cn(
        "nav-item",
        isActive && "active"
      )}
    >
      <span className="flex-shrink-0">{icon}</span>
      {!collapsed && <span>{label}</span>}
    </NavLink>
  );
};

interface NavGroupProps {
  label: string;
  children: React.ReactNode;
  collapsed: boolean;
}

const NavGroup = ({ label, children, collapsed }: NavGroupProps) => (
  <div className="mb-2">
    {!collapsed && <div className="nav-group-label">{label}</div>}
    {collapsed && <div className="h-4" />}
    <div className="space-y-1">
      {children}
    </div>
  </div>
);

export function AppSidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const { isAdmin, displayName, role } = useAuth();

  return (
    <aside 
      className={cn(
        "flex flex-col h-screen bg-sidebar border-r border-sidebar-border transition-all duration-300",
        collapsed ? "w-[72px]" : "w-60"
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-sidebar-border">
        <button 
          onClick={() => setCollapsed(!collapsed)}
          className="p-2 rounded-full hover:bg-secondary transition-colors"
        >
          {collapsed ? <Menu size={20} /> : <ChevronLeft size={20} />}
        </button>
        {!collapsed && (
          <div className="flex items-center gap-2 mr-auto ml-2">
            <img 
              src={twelveLogo} 
              alt="Twelve Coffee" 
              className="w-8 h-8 rounded-lg object-cover"
            />
            <span className="font-semibold text-sm">TWELVE</span>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto min-h-0 py-2 px-2">
        <NavGroup label="Operations" collapsed={collapsed}>
          <NavItem 
            to="/place-order" 
            icon={<ShoppingCart size={20} />} 
            label="Place Order" 
            collapsed={collapsed}
          />
          <NavItem 
            to="/" 
            icon={<Package size={20} />} 
            label="Inventory" 
            collapsed={collapsed}
          />
          <NavItem 
            to="/inventory-adjustments" 
            icon={<Droplet size={20} />} 
            label="Adjustments" 
            collapsed={collapsed}
          />
          <NavItem 
            to="/ingredient-log" 
            icon={<BookOpen size={20} />} 
            label="Ingredient Log" 
            collapsed={collapsed}
          />
          {isAdmin && (
            <>
              <NavItem 
                to="/restock" 
                icon={<RefreshCw size={20} />} 
                label="Restock" 
                collapsed={collapsed}
              />
              <NavItem 
                to="/manage-drinks" 
                icon={<Coffee size={20} />} 
                label="Manage Drinks" 
                collapsed={collapsed}
              />
            </>
          )}
        </NavGroup>

        <NavGroup label="Logs" collapsed={collapsed}>
          <NavItem 
            to="/orders" 
            icon={<ClipboardList size={20} />} 
            label="Orders & Attendance" 
            collapsed={collapsed}
          />
        </NavGroup>

        {isAdmin && (
          <>
            <NavGroup label="Finance" collapsed={collapsed}>
              <NavItem 
                to="/finance" 
                icon={<DollarSign size={20} />} 
                label="Finance Overview" 
                collapsed={collapsed}
              />
            </NavGroup>

            <NavGroup label="Admin" collapsed={collapsed}>
              <NavItem 
                to="/notifications" 
                icon={<Bell size={20} />} 
                label="Notifications" 
                collapsed={collapsed}
              />
              <NavItem 
                to="/manage-users" 
                icon={<Users size={20} />} 
                label="Manage Users" 
                collapsed={collapsed}
              />
              <NavItem 
                to="/audit-log" 
                icon={<Shield size={20} />} 
                label="Audit Log" 
                collapsed={collapsed}
              />
            </NavGroup>
          </>
        )}
      </nav>

      {/* Footer - Always fixed at bottom */}
      <div className="flex-shrink-0 p-3 border-t border-sidebar-border mt-auto">
        <div className={cn(
          "flex items-center gap-3",
          collapsed && "justify-center"
        )}>
          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-sm font-medium">
            {displayName?.charAt(0).toUpperCase() || "U"}
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{displayName || "User"}</p>
              <p className="text-xs text-muted-foreground truncate capitalize">{role || "Loading..."}</p>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
