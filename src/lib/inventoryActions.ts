// Inventory actions: deduction on order, spillage, spoilage, expiry handling
import { getAllIngredients, updateIngredient, addAuditLog, Ingredient } from "./storage";
import { getRecipeForDrink } from "./recipes";

const ADJUSTMENTS_KEY = "twelve_inventory_adjustments";
const RESTOCK_LOG_KEY = "twelve_restock_log";

export type AdjustmentType = "spillage" | "spoilage" | "expired" | "order_deduction" | "restock";

export interface InventoryAdjustment {
  id: string;
  ingredientId: string;
  ingredientName: string;
  type: AdjustmentType;
  quantity: number; // positive = added, negative = deducted
  reason: string;
  performedBy: string;
  timestamp: string;
}

// Get all adjustments
export function getAdjustments(): InventoryAdjustment[] {
  const stored = localStorage.getItem(ADJUSTMENTS_KEY);
  return stored ? JSON.parse(stored) : [];
}

// Save adjustment
export function saveAdjustment(adj: Omit<InventoryAdjustment, "id" | "timestamp">): InventoryAdjustment {
  const adjustments = getAdjustments();
  const newAdj: InventoryAdjustment = {
    ...adj,
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
  };
  adjustments.unshift(newAdj);
  localStorage.setItem(ADJUSTMENTS_KEY, JSON.stringify(adjustments.slice(0, 1000)));
  return newAdj;
}

// Deduct ingredients for an order
export function deductIngredientsForOrder(
  drinkMenuId: string,
  drinkName: string,
  size: string,
  qty: number,
  performedBy: string
): { success: boolean; insufficient: string[] } {
  const recipe = getRecipeForDrink(drinkMenuId);
  if (!recipe) {
    // No recipe found - skip deduction
    return { success: true, insufficient: [] };
  }

  const allIngredients = getAllIngredients();
  const insufficient: string[] = [];

  // Check stock first
  for (const ri of recipe.ingredients) {
    const amount = size === "16" ? ri.amount16oz : ri.amount12oz;
    const totalNeeded = amount * qty;
    const ingredient = allIngredients.find(i => i.id === ri.ingredientId && !i.isArchived);
    if (!ingredient || ingredient.stock < totalNeeded) {
      insufficient.push(ri.ingredientName);
    }
  }

  if (insufficient.length > 0) {
    return { success: false, insufficient };
  }

  // Deduct
  for (const ri of recipe.ingredients) {
    const amount = size === "16" ? ri.amount16oz : ri.amount12oz;
    const totalDeduct = amount * qty;
    const ingredient = allIngredients.find(i => i.id === ri.ingredientId);
    if (ingredient) {
      updateIngredient(ingredient.id, {
        stock: Math.max(0, ingredient.stock - totalDeduct),
        lastUpdatedBy: "System (Order)",
        lastUpdatedAt: new Date().toISOString(),
      });
      saveAdjustment({
        ingredientId: ingredient.id,
        ingredientName: ingredient.name,
        type: "order_deduction",
        quantity: -totalDeduct,
        reason: `Used for ${qty}x ${drinkName} (${size}oz)`,
        performedBy,
      });
    }
  }

  return { success: true, insufficient: [] };
}

// Restore ingredients on order cancel
export function restoreIngredientsForOrder(
  drinkMenuId: string,
  drinkName: string,
  size: string,
  qty: number,
  performedBy: string
): void {
  const recipe = getRecipeForDrink(drinkMenuId);
  if (!recipe) return;

  const allIngredients = getAllIngredients();

  for (const ri of recipe.ingredients) {
    const amount = size === "16" ? ri.amount16oz : ri.amount12oz;
    const totalRestore = amount * qty;
    const ingredient = allIngredients.find(i => i.id === ri.ingredientId);
    if (ingredient) {
      updateIngredient(ingredient.id, {
        stock: ingredient.stock + totalRestore,
        lastUpdatedBy: "System (Cancel Restore)",
        lastUpdatedAt: new Date().toISOString(),
      });
      saveAdjustment({
        ingredientId: ingredient.id,
        ingredientName: ingredient.name,
        type: "order_deduction",
        quantity: totalRestore,
        reason: `Restored from cancelled: ${qty}x ${drinkName} (${size}oz)`,
        performedBy,
      });
    }
  }
}

// Manual spillage deduction
export function recordSpillage(
  ingredientId: string,
  ingredientName: string,
  quantity: number,
  reason: string,
  performedBy: string
): boolean {
  const allIngredients = getAllIngredients();
  const ingredient = allIngredients.find(i => i.id === ingredientId);
  if (!ingredient) return false;

  updateIngredient(ingredientId, {
    stock: Math.max(0, ingredient.stock - quantity),
    lastUpdatedBy: performedBy,
    lastUpdatedAt: new Date().toISOString(),
  });

  saveAdjustment({
    ingredientId,
    ingredientName,
    type: "spillage",
    quantity: -quantity,
    reason,
    performedBy,
  });

  addAuditLog("SPILLAGE_RECORDED", performedBy, `Spillage: ${quantity} ${ingredient.unit} of ${ingredientName} - ${reason}`);
  return true;
}

// Manual spoilage deduction
export function recordSpoilage(
  ingredientId: string,
  ingredientName: string,
  quantity: number,
  reason: string,
  performedBy: string
): boolean {
  const allIngredients = getAllIngredients();
  const ingredient = allIngredients.find(i => i.id === ingredientId);
  if (!ingredient) return false;

  updateIngredient(ingredientId, {
    stock: Math.max(0, ingredient.stock - quantity),
    lastUpdatedBy: performedBy,
    lastUpdatedAt: new Date().toISOString(),
  });

  saveAdjustment({
    ingredientId,
    ingredientName,
    type: "spoilage",
    quantity: -quantity,
    reason,
    performedBy,
  });

  addAuditLog("SPOILAGE_RECORDED", performedBy, `Spoilage: ${quantity} ${ingredient.unit} of ${ingredientName} - ${reason}`);
  return true;
}

// Check and handle expired ingredients
export function runDailyExpiryCheck(performedBy: string = "System"): { expired: Ingredient[]; expiring: Ingredient[] } {
  const allIngredients = getAllIngredients();
  const today = new Date();
  const expired: Ingredient[] = [];
  const expiring: Ingredient[] = [];

  allIngredients.forEach(ingredient => {
    if (ingredient.isArchived || !ingredient.expiry) return;

    const expiryDate = new Date(ingredient.expiry);
    const diffDays = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays <= 0 && ingredient.status !== "EXPIRED") {
      // Mark as expired
      updateIngredient(ingredient.id, {
        status: "EXPIRED",
        lastUpdatedBy: performedBy,
        lastUpdatedAt: new Date().toISOString(),
      });
      expired.push({ ...ingredient, status: "EXPIRED" });
    } else if (diffDays > 0 && diffDays <= 5 && ingredient.status !== "EXPIRING") {
      updateIngredient(ingredient.id, {
        status: "EXPIRING",
        lastUpdatedBy: performedBy,
        lastUpdatedAt: new Date().toISOString(),
      });
      expiring.push({ ...ingredient, status: "EXPIRING" });
    } else if (diffDays > 5 && ingredient.status !== "OK") {
      updateIngredient(ingredient.id, {
        status: "OK",
        lastUpdatedBy: performedBy,
        lastUpdatedAt: new Date().toISOString(),
      });
    }
  });

  if (expired.length > 0) {
    addAuditLog("DAILY_EXPIRY_CHECK", performedBy, `Found ${expired.length} newly expired ingredient(s): ${expired.map(e => e.name).join(", ")}`);
  }

  return { expired, expiring };
}

// Write off expired ingredient stock (set to 0)
export function writeOffExpiredStock(ingredientId: string, performedBy: string): boolean {
  const allIngredients = getAllIngredients();
  const ingredient = allIngredients.find(i => i.id === ingredientId);
  if (!ingredient) return false;

  const previousStock = ingredient.stock;

  updateIngredient(ingredientId, {
    stock: 0,
    lastUpdatedBy: performedBy,
    lastUpdatedAt: new Date().toISOString(),
  });

  saveAdjustment({
    ingredientId,
    ingredientName: ingredient.name,
    type: "expired",
    quantity: -previousStock,
    reason: `Expired stock written off (was ${previousStock} ${ingredient.unit})`,
    performedBy,
  });

  addAuditLog("EXPIRED_WRITEOFF", performedBy, `Wrote off ${previousStock} ${ingredient.unit} of ${ingredient.name} (expired)`);
  return true;
}

// Restock log
export interface RestockEntry {
  id: string;
  ingredientId: string;
  ingredientName: string;
  quantity: number;
  performedBy: string;
  timestamp: string;
}

export function getRestockLog(): RestockEntry[] {
  const stored = localStorage.getItem(RESTOCK_LOG_KEY);
  return stored ? JSON.parse(stored) : [];
}

export function saveRestockEntry(entry: Omit<RestockEntry, "id" | "timestamp">): RestockEntry {
  const log = getRestockLog();
  const newEntry: RestockEntry = {
    ...entry,
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
  };
  log.unshift(newEntry);
  localStorage.setItem(RESTOCK_LOG_KEY, JSON.stringify(log.slice(0, 500)));

  saveAdjustment({
    ingredientId: entry.ingredientId,
    ingredientName: entry.ingredientName,
    type: "restock",
    quantity: entry.quantity,
    reason: `Restocked ${entry.quantity} units`,
    performedBy: entry.performedBy,
  });

  return newEntry;
}
