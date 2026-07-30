import { useState, useEffect, useCallback, useRef } from "react";
import { runInventoryValidation, ValidationResult, getLastValidationTime } from "@/lib/inventoryValidator";
import { INVENTORY_UPDATED_EVENT } from "@/lib/storage";

/**
 * Hook that runs inventory validation:
 * 1. On mount (page load)
 * 2. On window focus (user returns to tab)
 * 3. Exposes revalidate() for stock changes and batch additions
 * 4. Auto-schedules 11:59 PM check
 */
export function useInventoryValidation() {
  const [result, setResult] = useState<ValidationResult | null>(null);
  const [lastCheck, setLastCheck] = useState<string | null>(getLastValidationTime());
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const validate = useCallback((trigger: string = "Page Load") => {
    const res = runInventoryValidation(trigger);
    setResult(res);
    setLastCheck(new Date().toISOString());
    return res;
  }, []);

  useEffect(() => {
    // Run on mount
    validate("Page Load");

    // Re-run on window focus
    const handleFocus = () => validate("Window Focus");
    window.addEventListener("focus", handleFocus);

    // Re-run whenever inventory stock/details change
    const handleInventoryUpdated = () => validate("Inventory Update");
    window.addEventListener(INVENTORY_UPDATED_EVENT, handleInventoryUpdated);

    // Schedule 11:59 PM
    const now = new Date();
    const target = new Date(now);
    target.setHours(23, 59, 0, 0);
    let ms = target.getTime() - now.getTime();
    if (ms <= 0) {
      target.setDate(target.getDate() + 1);
      ms = target.getTime() - now.getTime();
    }

    timerRef.current = setTimeout(() => {
      validate("Scheduled 11:59 PM");
      intervalRef.current = setInterval(() => {
        validate("Scheduled 11:59 PM");
      }, 24 * 60 * 60 * 1000);
    }, ms);

    return () => {
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener(INVENTORY_UPDATED_EVENT, handleInventoryUpdated);
      if (timerRef.current) clearTimeout(timerRef.current);
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [validate]);

  return {
    result,
    lastCheck,
    revalidate: validate,
    hasCriticalAlerts: (result?.expired.length ?? 0) + (result?.outOfStock.length ?? 0) > 0,
    hasWarnings: (result?.lowStock.length ?? 0) + (result?.expiringSoon.length ?? 0) > 0,
  };
}
