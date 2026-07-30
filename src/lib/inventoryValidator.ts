// Centralized Inventory Validation Engine
// Runs on: page load, stock changes, batch additions, and 11:59 PM schedule
import { getAllIngredients, updateIngredient, addAuditLog, Ingredient } from "./storage";
import { saveAdjustment } from "./inventoryActions";

const VALIDATION_LOG_KEY = "twelve_validation_log";
const LAST_VALIDATION_KEY = "twelve_last_validation";

export interface ValidationAlert {
  id: string;
  ingredientId: string;
  ingredientName: string;
  type: "expired" | "out_of_stock" | "low_stock" | "expiring_soon";
  severity: "critical" | "warning";
  message: string;
  timestamp: string;
  resolvedAt?: string;
}

export interface ValidationResult {
  expired: Ingredient[];
  outOfStock: Ingredient[];
  lowStock: Ingredient[];
  expiringSoon: Ingredient[];
  alerts: ValidationAlert[];
  validCount: number;
  totalChecked: number;
}

const LOW_STOCK_THRESHOLD = 200;
const EXPIRING_SOON_DAYS = 5;

/**
 * Core validation function — checks every ingredient by expiry date AND stock quantity.
 * Does NOT rely on stored status columns; recalculates from raw data.
 * Automatically:
 *  - Marks expired ingredients as unusable (status=EXPIRED, stock=0)
 *  - Preserves valid non-expired batches
 *  - Logs all changes to audit trail
 */
export function runInventoryValidation(trigger: string = "System"): ValidationResult {
  const allIngredients = getAllIngredients();
  const now = new Date();
  const alerts: ValidationAlert[] = [];
  const expired: Ingredient[] = [];
  const outOfStock: Ingredient[] = [];
  const lowStock: Ingredient[] = [];
  const expiringSoon: Ingredient[] = [];
  let validCount = 0;

  allIngredients.forEach((ingredient) => {
    if (ingredient.isArchived) return;

    // === EXPIRY VALIDATION (independent of status column) ===
    if (ingredient.expiry) {
      const expiryDate = new Date(ingredient.expiry);
      expiryDate.setHours(23, 59, 59, 999);
      const daysLeft = Math.ceil((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

      if (daysLeft <= 0) {
        // EXPIRED — mark as unusable and zero out stock
        if (ingredient.stock > 0) {
          const previousStock = ingredient.stock;
          updateIngredient(ingredient.id, {
            stock: 0,
            status: "EXPIRED",
            lastUpdatedBy: `System (Validation: ${trigger})`,
            lastUpdatedAt: now.toISOString(),
          });
          saveAdjustment({
            ingredientId: ingredient.id,
            ingredientName: ingredient.name,
            type: "expired",
            quantity: -previousStock,
            reason: `Auto-removed: expired on ${ingredient.expiry} — validation triggered by ${trigger}`,
            performedBy: `System (Validation)`,
          });
        } else if (ingredient.status !== "EXPIRED") {
          updateIngredient(ingredient.id, {
            status: "EXPIRED",
            lastUpdatedBy: `System (Validation: ${trigger})`,
            lastUpdatedAt: now.toISOString(),
          });
        }

        expired.push({ ...ingredient, status: "EXPIRED", stock: 0 });
        alerts.push({
          id: crypto.randomUUID(),
          ingredientId: ingredient.id,
          ingredientName: ingredient.name,
          type: "expired",
          severity: "critical",
          message: `${ingredient.name} expired on ${ingredient.expiry} — removed from active inventory`,
          timestamp: now.toISOString(),
        });
        return; // Skip further checks for this ingredient
      }

      if (daysLeft <= EXPIRING_SOON_DAYS) {
        if (ingredient.status !== "EXPIRING") {
          updateIngredient(ingredient.id, {
            status: "EXPIRING",
            lastUpdatedBy: `System (Validation: ${trigger})`,
            lastUpdatedAt: now.toISOString(),
          });
        }
        expiringSoon.push({ ...ingredient, status: "EXPIRING" });
        alerts.push({
          id: crypto.randomUUID(),
          ingredientId: ingredient.id,
          ingredientName: ingredient.name,
          type: "expiring_soon",
          severity: "warning",
          message: `${ingredient.name} expires in ${daysLeft} day(s) on ${ingredient.expiry}`,
          timestamp: now.toISOString(),
        });
      } else if (ingredient.status === "EXPIRED" || ingredient.status === "EXPIRING") {
        // Status was stale — fix it
        updateIngredient(ingredient.id, {
          status: "OK",
          lastUpdatedBy: `System (Validation: ${trigger})`,
          lastUpdatedAt: now.toISOString(),
        });
      }
    }

    // === STOCK QUANTITY VALIDATION (independent of expiry) ===
    // Re-read after possible expiry update
    let currentStock = ingredient.stock;
    if (ingredient.expiry) {
      const expiryDate = new Date(ingredient.expiry);
      expiryDate.setHours(23, 59, 59, 999);
      currentStock = now >= expiryDate ? 0 : ingredient.stock;
    }

    if (currentStock <= 0 && !expired.find(e => e.id === ingredient.id)) {
      outOfStock.push(ingredient);
      alerts.push({
        id: crypto.randomUUID(),
        ingredientId: ingredient.id,
        ingredientName: ingredient.name,
        type: "out_of_stock",
        severity: "critical",
        message: `${ingredient.name} is out of stock (0 ${ingredient.unit})`,
        timestamp: now.toISOString(),
      });
    } else if (currentStock > 0 && currentStock <= LOW_STOCK_THRESHOLD && !expiringSoon.find(e => e.id === ingredient.id)) {
      lowStock.push(ingredient);
      alerts.push({
        id: crypto.randomUUID(),
        ingredientId: ingredient.id,
        ingredientName: ingredient.name,
        type: "low_stock",
        severity: "warning",
        message: `${ingredient.name} is running low (${ingredient.stock} ${ingredient.unit} remaining)`,
        timestamp: now.toISOString(),
      });
    } else if (!expired.find(e => e.id === ingredient.id) && !expiringSoon.find(e => e.id === ingredient.id)) {
      validCount++;
    }
  });

  // Log critical events
  if (expired.length > 0) {
    addAuditLog(
      "INVENTORY_VALIDATION",
      `System (${trigger})`,
      `Validation removed ${expired.length} expired item(s): ${expired.map(e => e.name).join(", ")}`
    );
  }

  // Persist alerts for manager panel
  const existingAlerts = getValidationAlerts();
  const mergedAlerts = [...alerts, ...existingAlerts].slice(0, 500);
  localStorage.setItem(VALIDATION_LOG_KEY, JSON.stringify(mergedAlerts));
  localStorage.setItem(LAST_VALIDATION_KEY, now.toISOString());

  return {
    expired,
    outOfStock,
    lowStock,
    expiringSoon,
    alerts,
    validCount,
    totalChecked: allIngredients.filter(i => !i.isArchived).length,
  };
}

/** Get persisted validation alerts (for manager notification panel) */
export function getValidationAlerts(): ValidationAlert[] {
  const stored = localStorage.getItem(VALIDATION_LOG_KEY);
  return stored ? JSON.parse(stored) : [];
}

/** Clear resolved alerts */
export function clearValidationAlerts(): void {
  localStorage.removeItem(VALIDATION_LOG_KEY);
}

/** Get last validation timestamp */
export function getLastValidationTime(): string | null {
  return localStorage.getItem(LAST_VALIDATION_KEY);
}

/**
 * Check if a specific ingredient is currently valid for use in orders.
 * This is the authoritative check — does NOT rely on status column.
 */
export function isIngredientUsable(ingredientId: string): { usable: boolean; reason?: string } {
  const allIngredients = getAllIngredients();
  const ingredient = allIngredients.find(i => i.id === ingredientId && !i.isArchived);
  
  if (!ingredient) {
    return { usable: false, reason: "Ingredient not found or archived" };
  }

  if (ingredient.stock <= 0) {
    return { usable: false, reason: `Out of stock (0 ${ingredient.unit})` };
  }

  if (ingredient.expiry) {
    const expiryDate = new Date(ingredient.expiry);
    expiryDate.setHours(23, 59, 59, 999);
    if (new Date() >= expiryDate) {
      return { usable: false, reason: `Expired on ${ingredient.expiry}` };
    }
  }

  return { usable: true };
}
