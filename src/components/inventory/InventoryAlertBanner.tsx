import { AlertTriangle, XCircle, Clock, ShieldAlert } from "lucide-react";
import { ValidationResult } from "@/lib/inventoryValidator";

interface InventoryAlertBannerProps {
  result: ValidationResult | null;
  lastCheck: string | null;
}

export function InventoryAlertBanner({ result, lastCheck }: InventoryAlertBannerProps) {
  if (!result) return null;

  const criticalCount = result.expired.length + result.outOfStock.length;
  const warningCount = result.lowStock.length + result.expiringSoon.length;

  if (criticalCount === 0 && warningCount === 0) return null;

  return (
    <div className="space-y-2 mb-4">
      {/* Critical alerts */}
      {criticalCount > 0 && (
        <div className="flex items-start gap-3 rounded-lg border border-destructive/30 bg-destructive/5 p-3">
          <ShieldAlert className="text-destructive mt-0.5 flex-shrink-0" size={18} />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-destructive">
              {criticalCount} Critical Alert{criticalCount > 1 ? "s" : ""}
            </p>
            <div className="text-xs text-muted-foreground mt-1 space-y-0.5">
              {result.expired.map((item) => (
                <div key={`exp-${item.id}`} className="flex items-center gap-1.5">
                  <XCircle size={12} className="text-destructive flex-shrink-0" />
                  <span>
                    <strong>{item.name}</strong> — expired {item.expiry ? `on ${item.expiry}` : ""}, removed from inventory
                  </span>
                </div>
              ))}
              {result.outOfStock.map((item) => (
                <div key={`oos-${item.id}`} className="flex items-center gap-1.5">
                  <XCircle size={12} className="text-destructive flex-shrink-0" />
                  <span>
                    <strong>{item.name}</strong> — out of stock (0 {item.unit})
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Warning alerts */}
      {warningCount > 0 && (
        <div className="flex items-start gap-3 rounded-lg border border-warning/30 bg-warning/5 p-3">
          <AlertTriangle className="text-warning mt-0.5 flex-shrink-0" size={18} />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-warning-foreground">
              {warningCount} Warning{warningCount > 1 ? "s" : ""}
            </p>
            <div className="text-xs text-muted-foreground mt-1 space-y-0.5">
              {result.expiringSoon.map((item) => (
                <div key={`exps-${item.id}`} className="flex items-center gap-1.5">
                  <Clock size={12} className="text-warning flex-shrink-0" />
                  <span>
                    <strong>{item.name}</strong> — expiring soon ({item.expiry})
                  </span>
                </div>
              ))}
              {result.lowStock.map((item) => (
                <div key={`low-${item.id}`} className="flex items-center gap-1.5">
                  <AlertTriangle size={12} className="text-warning flex-shrink-0" />
                  <span>
                    <strong>{item.name}</strong> — low stock ({item.stock} {item.unit})
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {lastCheck && (
        <p className="text-[10px] text-muted-foreground flex items-center gap-1">
          <Clock size={10} />
          Last validation: {new Date(lastCheck).toLocaleString()}
        </p>
      )}
    </div>
  );
}
