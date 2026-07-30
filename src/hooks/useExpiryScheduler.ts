import { useEffect, useRef } from "react";
import { getAllIngredients, updateIngredient, addAuditLog } from "@/lib/storage";
import { saveAdjustment } from "@/lib/inventoryActions";
import { toast } from "sonner";

const LAST_EXPIRY_CHECK_KEY = "twelve_last_expiry_check_date";

export function runScheduledExpiryCheck() {
  const allIngredients = getAllIngredients();
  const now = new Date();
  const expiredItems: string[] = [];

  allIngredients.forEach((ingredient) => {
    if (ingredient.isArchived || !ingredient.expiry) return;

    const expiryDate = new Date(ingredient.expiry);
    // Set expiry to end of day for fair comparison
    expiryDate.setHours(23, 59, 59, 999);

    if (now >= expiryDate && ingredient.stock > 0) {
      const previousStock = ingredient.stock;

      updateIngredient(ingredient.id, {
        stock: 0,
        status: "EXPIRED",
        lastUpdatedBy: "System (Auto-Expiry)",
        lastUpdatedAt: now.toISOString(),
      });

      saveAdjustment({
        ingredientId: ingredient.id,
        ingredientName: ingredient.name,
        type: "expired",
        quantity: -previousStock,
        reason: `Auto-removed: expired on ${ingredient.expiry} (was ${previousStock} ${ingredient.unit})`,
        performedBy: "System (Auto-Expiry)",
      });

      expiredItems.push(`${ingredient.name} (${previousStock} ${ingredient.unit})`);
    } else if (now >= expiryDate && ingredient.status !== "EXPIRED") {
      // Already 0 stock but mark status
      updateIngredient(ingredient.id, {
        status: "EXPIRED",
        lastUpdatedBy: "System (Auto-Expiry)",
        lastUpdatedAt: now.toISOString(),
      });
    }
  });

  if (expiredItems.length > 0) {
    addAuditLog(
      "AUTO_EXPIRY_CHECK",
      "System",
      `Automatic expiry check removed ${expiredItems.length} expired item(s): ${expiredItems.join(", ")}`
    );
    toast.warning(`${expiredItems.length} expired ingredient(s) removed from inventory`, {
      description: expiredItems.join(", "),
      duration: 10000,
    });
  }

  // Mark today as checked
  localStorage.setItem(LAST_EXPIRY_CHECK_KEY, now.toISOString().split("T")[0]);
}

function getMsUntil2359(): number {
  const now = new Date();
  const target = new Date(now);
  target.setHours(23, 59, 0, 0);

  let ms = target.getTime() - now.getTime();
  if (ms <= 0) {
    target.setDate(target.getDate() + 1);
    ms = target.getTime() - now.getTime();
  }
  return ms;
}

export function useExpiryScheduler() {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    // On mount: run catch-up check if we missed today's check
    const lastCheck = localStorage.getItem(LAST_EXPIRY_CHECK_KEY);
    const today = new Date().toISOString().split("T")[0];

    if (lastCheck !== today) {
      runScheduledExpiryCheck();
    }

    // Schedule next run at 11:59 PM
    const msUntilTarget = getMsUntil2359();

    timerRef.current = setTimeout(() => {
      runScheduledExpiryCheck();

      // Then repeat every 24 hours
      intervalRef.current = setInterval(() => {
        runScheduledExpiryCheck();
      }, 24 * 60 * 60 * 1000);
    }, msUntilTarget);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);
}
