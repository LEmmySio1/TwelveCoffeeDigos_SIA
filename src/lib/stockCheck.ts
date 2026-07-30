// Utility to check ingredient availability for a drink
// Uses authoritative expiry + stock validation — does NOT rely on status column
import { getAllIngredients } from "./storage";
import { getRecipeForDrink } from "./recipes";
import { isIngredientUsable } from "./inventoryValidator";

export interface StockStatus {
  available: boolean;
  missing: string[]; // ingredient names that are out of stock or expired
  low: string[];     // ingredient names that are low
  expired: string[]; // ingredient names that are expired
}

const LOW_STOCK_THRESHOLD = 200;

export function checkDrinkStock(drinkId: string, size: string = "12", qty: number = 1): StockStatus {
  const recipe = getRecipeForDrink(drinkId);
  if (!recipe) return { available: true, missing: [], low: [], expired: [] };

  const allIngredients = getAllIngredients();
  const missing: string[] = [];
  const low: string[] = [];
  const expired: string[] = [];

  for (const ri of recipe.ingredients) {
    const amount = size === "16" ? ri.amount16oz : ri.amount12oz;
    const totalNeeded = amount * qty;
    const ingredient = allIngredients.find(i => i.id === ri.ingredientId && !i.isArchived);

    // Authoritative usability check (expiry + stock, independent of status column)
    const usability = isIngredientUsable(ri.ingredientId);

    if (!usability.usable) {
      // Determine if expired specifically
      if (ingredient?.expiry) {
        const expiryDate = new Date(ingredient.expiry);
        expiryDate.setHours(23, 59, 59, 999);
        if (new Date() >= expiryDate) {
          expired.push(ri.ingredientName);
        }
      }
      missing.push(ri.ingredientName);
    } else if (ingredient && ingredient.stock < totalNeeded) {
      missing.push(ri.ingredientName);
    } else if (ingredient && ingredient.stock <= LOW_STOCK_THRESHOLD) {
      low.push(ri.ingredientName);
    }
  }

  return {
    available: missing.length === 0,
    missing,
    low,
    expired,
  };
}
