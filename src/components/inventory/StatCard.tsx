import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: number;
  variant?: "default" | "warning" | "danger";
}

export function StatCard({ icon: Icon, label, value, variant = "default" }: StatCardProps) {
  return (
    <div className={cn(
      "flex items-center gap-3 px-5 py-4 rounded-xl border transition-colors",
      variant === "default" && "bg-card border-border",
      variant === "warning" && "bg-warning/10 border-warning/30",
      variant === "danger" && "bg-destructive/10 border-destructive/30"
    )}>
      <div className={cn(
        "p-2 rounded-lg",
        variant === "default" && "bg-secondary",
        variant === "warning" && "bg-warning/20",
        variant === "danger" && "bg-destructive/20"
      )}>
        <Icon size={20} className={cn(
          variant === "default" && "text-foreground",
          variant === "warning" && "text-warning",
          variant === "danger" && "text-destructive"
        )} />
      </div>
      <div>
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-xl font-semibold">{value}</p>
      </div>
    </div>
  );
}
