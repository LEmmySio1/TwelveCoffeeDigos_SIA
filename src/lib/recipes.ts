// Drink-to-ingredient recipe mappings
// Each recipe defines how much of each ingredient is consumed per cup (12oz base)

export interface RecipeIngredient {
  ingredientId: string; // matches Ingredient.id
  ingredientName: string; // for display/matching
  amount12oz: number; // amount used for 12oz
  amount16oz: number; // amount used for 16oz
}

export interface DrinkRecipe {
  drinkId: string; // matches MenuItem.id
  drinkName: string;
  ingredients: RecipeIngredient[];
}

// Default recipes based on typical coffee shop usage
// ingredientName is used for flexible matching since IDs may change
export const DEFAULT_RECIPES: DrinkRecipe[] = [
  // Twelve Classics
  { drinkId: "1", drinkName: "Black Hole", ingredients: [
    { ingredientId: "1", ingredientName: "Espresso Beans", amount12oz: 18, amount16oz: 24 },
    { ingredientId: "9", ingredientName: "Ice", amount12oz: 150, amount16oz: 200 },
  ]},
  { drinkId: "2", drinkName: "Barcelona", ingredients: [
    { ingredientId: "1", ingredientName: "Espresso Beans", amount12oz: 18, amount16oz: 24 },
    { ingredientId: "4", ingredientName: "Oat Milk", amount12oz: 200, amount16oz: 280 },
    { ingredientId: "5", ingredientName: "Sugar", amount12oz: 15, amount16oz: 20 },
    { ingredientId: "9", ingredientName: "Ice", amount12oz: 150, amount16oz: 200 },
  ]},
  { drinkId: "3", drinkName: "Milkyway", ingredients: [
    { ingredientId: "1", ingredientName: "Espresso Beans", amount12oz: 18, amount16oz: 24 },
    { ingredientId: "2", ingredientName: "Milk", amount12oz: 200, amount16oz: 280 },
    { ingredientId: "10", ingredientName: "Chocolate Syrup", amount12oz: 20, amount16oz: 30 },
    { ingredientId: "9", ingredientName: "Ice", amount12oz: 150, amount16oz: 200 },
  ]},
  { drinkId: "4", drinkName: "White Noise", ingredients: [
    { ingredientId: "1", ingredientName: "Espresso Beans", amount12oz: 18, amount16oz: 24 },
    { ingredientId: "2", ingredientName: "Milk", amount12oz: 250, amount16oz: 340 },
    { ingredientId: "9", ingredientName: "Ice", amount12oz: 150, amount16oz: 200 },
  ]},
  // Cold Brew
  { drinkId: "5", drinkName: "Afterdark", ingredients: [
    { ingredientId: "1", ingredientName: "Espresso Beans", amount12oz: 25, amount16oz: 32 },
    { ingredientId: "5", ingredientName: "Sugar", amount12oz: 20, amount16oz: 25 },
    { ingredientId: "9", ingredientName: "Ice", amount12oz: 150, amount16oz: 200 },
  ]},
  { drinkId: "6", drinkName: "First Dose", ingredients: [
    { ingredientId: "1", ingredientName: "Espresso Beans", amount12oz: 25, amount16oz: 32 },
    { ingredientId: "2", ingredientName: "Milk", amount12oz: 100, amount16oz: 150 },
    { ingredientId: "9", ingredientName: "Ice", amount12oz: 150, amount16oz: 200 },
  ]},
  { drinkId: "7", drinkName: "Godfather", ingredients: [
    { ingredientId: "1", ingredientName: "Espresso Beans", amount12oz: 25, amount16oz: 32 },
    { ingredientId: "2", ingredientName: "Milk", amount12oz: 80, amount16oz: 120 },
    { ingredientId: "9", ingredientName: "Ice", amount12oz: 150, amount16oz: 200 },
  ]},
  // Twelve Signature
  { drinkId: "8", drinkName: "December Affair", ingredients: [
    { ingredientId: "1", ingredientName: "Espresso Beans", amount12oz: 18, amount16oz: 24 },
    { ingredientId: "2", ingredientName: "Milk", amount12oz: 200, amount16oz: 280 },
    { ingredientId: "10", ingredientName: "Chocolate Syrup", amount12oz: 25, amount16oz: 35 },
    { ingredientId: "3", ingredientName: "Ice Cream", amount12oz: 1, amount16oz: 2 },
    { ingredientId: "9", ingredientName: "Ice", amount12oz: 150, amount16oz: 200 },
  ]},
  { drinkId: "9", drinkName: "Dulce de Leche", ingredients: [
    { ingredientId: "1", ingredientName: "Espresso Beans", amount12oz: 18, amount16oz: 24 },
    { ingredientId: "2", ingredientName: "Milk", amount12oz: 200, amount16oz: 280 },
    { ingredientId: "6", ingredientName: "Caramel Syrup", amount12oz: 25, amount16oz: 35 },
    { ingredientId: "9", ingredientName: "Ice", amount12oz: 150, amount16oz: 200 },
  ]},
  { drinkId: "10", drinkName: "Love & Thunder", ingredients: [
    { ingredientId: "1", ingredientName: "Espresso Beans", amount12oz: 18, amount16oz: 24 },
    { ingredientId: "2", ingredientName: "Milk", amount12oz: 200, amount16oz: 280 },
    { ingredientId: "10", ingredientName: "Chocolate Syrup", amount12oz: 20, amount16oz: 30 },
    { ingredientId: "9", ingredientName: "Ice", amount12oz: 150, amount16oz: 200 },
  ]},
  { drinkId: "11", drinkName: "Madrid", ingredients: [
    { ingredientId: "1", ingredientName: "Espresso Beans", amount12oz: 18, amount16oz: 24 },
    { ingredientId: "2", ingredientName: "Milk", amount12oz: 200, amount16oz: 280 },
    { ingredientId: "5", ingredientName: "Sugar", amount12oz: 20, amount16oz: 25 },
    { ingredientId: "9", ingredientName: "Ice", amount12oz: 150, amount16oz: 200 },
  ]},
  { drinkId: "12", drinkName: "Pick Me Up!", ingredients: [
    { ingredientId: "1", ingredientName: "Espresso Beans", amount12oz: 18, amount16oz: 24 },
    { ingredientId: "2", ingredientName: "Milk", amount12oz: 200, amount16oz: 280 },
    { ingredientId: "10", ingredientName: "Chocolate Syrup", amount12oz: 15, amount16oz: 20 },
    { ingredientId: "9", ingredientName: "Ice", amount12oz: 150, amount16oz: 200 },
  ]},
  { drinkId: "13", drinkName: "Shibuya Crossing", ingredients: [
    { ingredientId: "1", ingredientName: "Espresso Beans", amount12oz: 18, amount16oz: 24 },
    { ingredientId: "2", ingredientName: "Milk", amount12oz: 200, amount16oz: 280 },
    { ingredientId: "11", ingredientName: "Matcha Powder", amount12oz: 5, amount16oz: 7 },
    { ingredientId: "9", ingredientName: "Ice", amount12oz: 150, amount16oz: 200 },
  ]},
  // Matcha Club
  { drinkId: "14", drinkName: "Ceremonial Matcha Latte", ingredients: [
    { ingredientId: "11", ingredientName: "Matcha Powder", amount12oz: 8, amount16oz: 12 },
    { ingredientId: "2", ingredientName: "Milk", amount12oz: 250, amount16oz: 340 },
    { ingredientId: "9", ingredientName: "Ice", amount12oz: 150, amount16oz: 200 },
  ]},
  { drinkId: "15", drinkName: "Matcha Cream Frappe", ingredients: [
    { ingredientId: "11", ingredientName: "Matcha Powder", amount12oz: 8, amount16oz: 12 },
    { ingredientId: "2", ingredientName: "Milk", amount12oz: 200, amount16oz: 280 },
    { ingredientId: "9", ingredientName: "Ice", amount12oz: 200, amount16oz: 250 },
  ]},
  { drinkId: "16", drinkName: "Signature Matcha Latte", ingredients: [
    { ingredientId: "11", ingredientName: "Matcha Powder", amount12oz: 10, amount16oz: 14 },
    { ingredientId: "2", ingredientName: "Milk", amount12oz: 250, amount16oz: 340 },
    { ingredientId: "9", ingredientName: "Ice", amount12oz: 150, amount16oz: 200 },
  ]},
  { drinkId: "17", drinkName: "Strawberry Matcha Latte", ingredients: [
    { ingredientId: "11", ingredientName: "Matcha Powder", amount12oz: 6, amount16oz: 9 },
    { ingredientId: "2", ingredientName: "Milk", amount12oz: 200, amount16oz: 280 },
    { ingredientId: "9", ingredientName: "Ice", amount12oz: 150, amount16oz: 200 },
  ]},
  // Non-Coffee Based
  { drinkId: "18", drinkName: "Fresh Honey Lemonade", ingredients: [
    { ingredientId: "5", ingredientName: "Sugar", amount12oz: 10, amount16oz: 15 },
    { ingredientId: "9", ingredientName: "Ice", amount12oz: 200, amount16oz: 250 },
  ]},
  { drinkId: "19", drinkName: "Fresh Honey Orange Juice", ingredients: [
    { ingredientId: "5", ingredientName: "Sugar", amount12oz: 10, amount16oz: 15 },
    { ingredientId: "9", ingredientName: "Ice", amount12oz: 200, amount16oz: 250 },
  ]},
  { drinkId: "20", drinkName: "Malagos Hot Chocolate", ingredients: [
    { ingredientId: "10", ingredientName: "Chocolate Syrup", amount12oz: 30, amount16oz: 40 },
    { ingredientId: "2", ingredientName: "Milk", amount12oz: 250, amount16oz: 340 },
  ]},
  { drinkId: "21", drinkName: "Malagos Iced Chocolate", ingredients: [
    { ingredientId: "10", ingredientName: "Chocolate Syrup", amount12oz: 30, amount16oz: 40 },
    { ingredientId: "2", ingredientName: "Milk", amount12oz: 200, amount16oz: 280 },
    { ingredientId: "9", ingredientName: "Ice", amount12oz: 200, amount16oz: 250 },
  ]},
  { drinkId: "22", drinkName: "Passion-X Soda", ingredients: [
    { ingredientId: "5", ingredientName: "Sugar", amount12oz: 15, amount16oz: 20 },
    { ingredientId: "9", ingredientName: "Ice", amount12oz: 200, amount16oz: 250 },
  ]},
  { drinkId: "23", drinkName: "Strawberry Milk", ingredients: [
    { ingredientId: "2", ingredientName: "Milk", amount12oz: 250, amount16oz: 340 },
    { ingredientId: "5", ingredientName: "Sugar", amount12oz: 10, amount16oz: 15 },
    { ingredientId: "9", ingredientName: "Ice", amount12oz: 150, amount16oz: 200 },
  ]},
  { drinkId: "24", drinkName: "Ube Pastillas Latte", ingredients: [
    { ingredientId: "2", ingredientName: "Milk", amount12oz: 250, amount16oz: 340 },
    { ingredientId: "5", ingredientName: "Sugar", amount12oz: 15, amount16oz: 20 },
    { ingredientId: "9", ingredientName: "Ice", amount12oz: 150, amount16oz: 200 },
  ]},
  // Fruit Tea Freshers
  { drinkId: "25", drinkName: "Acai Mixed Berries Tea Fresher", ingredients: [
    { ingredientId: "8", ingredientName: "Tea Base", amount12oz: 200, amount16oz: 280 },
    { ingredientId: "5", ingredientName: "Sugar", amount12oz: 15, amount16oz: 20 },
    { ingredientId: "9", ingredientName: "Ice", amount12oz: 150, amount16oz: 200 },
  ]},
  { drinkId: "26", drinkName: "Cranberry Pomegranate Tea Fresher", ingredients: [
    { ingredientId: "8", ingredientName: "Tea Base", amount12oz: 200, amount16oz: 280 },
    { ingredientId: "5", ingredientName: "Sugar", amount12oz: 15, amount16oz: 20 },
    { ingredientId: "9", ingredientName: "Ice", amount12oz: 150, amount16oz: 200 },
  ]},
  { drinkId: "27", drinkName: "Mango Passionfruit Tea Fresher", ingredients: [
    { ingredientId: "8", ingredientName: "Tea Base", amount12oz: 200, amount16oz: 280 },
    { ingredientId: "5", ingredientName: "Sugar", amount12oz: 15, amount16oz: 20 },
    { ingredientId: "9", ingredientName: "Ice", amount12oz: 150, amount16oz: 200 },
  ]},
  // Frappe
  { drinkId: "28", drinkName: "Mixed Berries Frappe", ingredients: [
    { ingredientId: "2", ingredientName: "Milk", amount12oz: 150, amount16oz: 200 },
    { ingredientId: "9", ingredientName: "Ice", amount12oz: 200, amount16oz: 250 },
    { ingredientId: "5", ingredientName: "Sugar", amount12oz: 15, amount16oz: 20 },
  ]},
  { drinkId: "29", drinkName: "Nutella Hazelnut Frappe", ingredients: [
    { ingredientId: "2", ingredientName: "Milk", amount12oz: 200, amount16oz: 280 },
    { ingredientId: "10", ingredientName: "Chocolate Syrup", amount12oz: 25, amount16oz: 35 },
    { ingredientId: "9", ingredientName: "Ice", amount12oz: 200, amount16oz: 250 },
  ]},
  { drinkId: "30", drinkName: "Tres Leches Caramel Frappe", ingredients: [
    { ingredientId: "2", ingredientName: "Milk", amount12oz: 200, amount16oz: 280 },
    { ingredientId: "6", ingredientName: "Caramel Syrup", amount12oz: 25, amount16oz: 35 },
    { ingredientId: "9", ingredientName: "Ice", amount12oz: 200, amount16oz: 250 },
  ]},
];

// Saved custom recipes key
const CUSTOM_RECIPES_KEY = "twelve_custom_recipes";

export function getRecipes(): DrinkRecipe[] {
  const stored = localStorage.getItem(CUSTOM_RECIPES_KEY);
  if (stored) {
    const custom = JSON.parse(stored) as DrinkRecipe[];
    // Merge: custom overrides default by drinkId
    const map = new Map<string, DrinkRecipe>();
    DEFAULT_RECIPES.forEach(r => map.set(r.drinkId, r));
    custom.forEach(r => map.set(r.drinkId, r));
    return Array.from(map.values());
  }
  return DEFAULT_RECIPES;
}

export function getRecipeForDrink(drinkId: string): DrinkRecipe | undefined {
  return getRecipes().find(r => r.drinkId === drinkId);
}

export function saveCustomRecipe(recipe: DrinkRecipe): void {
  const stored = localStorage.getItem(CUSTOM_RECIPES_KEY);
  const custom: DrinkRecipe[] = stored ? JSON.parse(stored) : [];
  const idx = custom.findIndex(r => r.drinkId === recipe.drinkId);
  if (idx >= 0) custom[idx] = recipe;
  else custom.push(recipe);
  localStorage.setItem(CUSTOM_RECIPES_KEY, JSON.stringify(custom));
}
