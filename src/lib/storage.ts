// LocalStorage keys
export const ORDERS_KEY = "twelve_orders";
export const INGREDIENTS_KEY = "twelve_ingredients";
export const AUDIT_LOG_KEY = "twelve_audit_log";
export const INVENTORY_UPDATED_EVENT = "inventory-updated";

// Drink prices
export const DRINK_PRICES: Record<string, number> = {
  "Black Hole (Americano)": 120,
  "White Noise (Caffè Latte)": 140,
  "Caramel Macchiato": 160,
  "Matcha Latte": 150,
  "Iced Matcha": 140,
  "Matcha Frappe": 170,
  "Mango Paradise": 130,
  "Berry Blast": 130,
  "Strawberry Sunset": 130,
  "Tiramisu Latte": 180,
  "Ube Delight": 160,
  "Muscovado Magic": 150,
};

// Size modifiers
export const SIZE_MODIFIERS: Record<string, number> = {
  "12": 0,
  "16": 20,
};

export type OrderStatus = "in-progress" | "served" | "cancelled";

export interface Order {
  id: string;
  employee: string;
  drink: string;
  drinkMenuId?: string;
  size: string;
  qty: number;
  price: number;
  timestamp: string;
  status: OrderStatus;
  notes?: string;
  cancelledBy?: string;
  cancelReason?: string;
  cancelledAt?: string;
  servedAt?: string;
}

export interface Ingredient {
  id: string;
  name: string;
  icon: string;
  stock: number;
  unit: string;
  expiry: string | null;
  status: "OK" | "EXPIRING" | "EXPIRED";
  costPerUnit?: number;
  isArchived?: boolean;
  lastUpdatedBy?: string;
  lastUpdatedAt?: string;
}

export interface AuditEntry {
  id: string;
  action: string;
  performedBy: string;
  timestamp: string;
  details: string;
}

export function calculateExpiryDaysLeft(expiry: string | null): number | null {
  if (!expiry) return null;

  const now = new Date();
  const expiryDate = new Date(expiry);
  expiryDate.setHours(23, 59, 59, 999);

  return Math.ceil((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export function calculateIngredientStatus(
  stock: number,
  expiry: string | null
): Ingredient["status"] {
  const daysLeft = calculateExpiryDaysLeft(expiry);

  if (daysLeft !== null) {
    if (daysLeft <= 0) return "EXPIRED";
    if (daysLeft <= 5) return "EXPIRING";
  }

  return "OK";
}

function notifyInventoryUpdated(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(INVENTORY_UPDATED_EVENT));
  }
}

// Default ingredients
const defaultIngredients: Ingredient[] = [
  { id: "1", name: "Espresso Beans", icon: "☕", stock: 1000, unit: "g", expiry: "2026-02-01", status: "OK", costPerUnit: 0.5 },
  { id: "2", name: "Milk", icon: "🥛", stock: 5000, unit: "ml", expiry: "2026-01-20", status: "EXPIRING", costPerUnit: 0.02 },
  { id: "3", name: "Ice Cream", icon: "🍨", stock: 40, unit: "scoop", expiry: "2026-01-15", status: "EXPIRED", costPerUnit: 15 },
  { id: "4", name: "Oat Milk", icon: "🌾", stock: 2000, unit: "ml", expiry: "2026-01-25", status: "OK", costPerUnit: 0.04 },
  { id: "5", name: "Sugar", icon: "🧂", stock: 1500, unit: "g", expiry: null, status: "OK", costPerUnit: 0.02 },
  { id: "6", name: "Caramel Syrup", icon: "🍯", stock: 900, unit: "ml", expiry: "2026-01-25", status: "OK", costPerUnit: 0.08 },
  { id: "7", name: "Milo Powder", icon: "🍫", stock: 600, unit: "g", expiry: null, status: "OK", costPerUnit: 0.1 },
  { id: "8", name: "Tea Base", icon: "🍵", stock: 2500, unit: "ml", expiry: null, status: "OK", costPerUnit: 0.03 },
  { id: "9", name: "Ice", icon: "🧊", stock: 6000, unit: "g", expiry: null, status: "OK", costPerUnit: 0.01 },
  { id: "10", name: "Chocolate Syrup", icon: "🍫", stock: 1500, unit: "ml", expiry: null, status: "OK", costPerUnit: 0.06 },
  { id: "11", name: "Matcha Powder", icon: "🍵", stock: 500, unit: "g", expiry: "2026-03-01", status: "OK", costPerUnit: 0.8 },
];

// Audit Log functions
export function getAuditLogs(): AuditEntry[] {
  const stored = localStorage.getItem(AUDIT_LOG_KEY);
  return stored ? JSON.parse(stored) : [];
}

export function addAuditLog(action: string, performedBy: string, details: string): void {
  const logs = getAuditLogs();
  const newEntry: AuditEntry = {
    id: crypto.randomUUID(),
    action,
    performedBy,
    timestamp: new Date().toISOString(),
    details,
  };
  logs.unshift(newEntry); // Add to beginning
  // Keep only last 500 entries
  const trimmedLogs = logs.slice(0, 500);
  localStorage.setItem(AUDIT_LOG_KEY, JSON.stringify(trimmedLogs));
}

// Orders functions
export function getOrders(): Order[] {
  const stored = localStorage.getItem(ORDERS_KEY);
  if (!stored) return [];
  const orders = JSON.parse(stored) as Order[];
  // Migrate old orders without status
  return orders.map(o => ({
    ...o,
    status: o.status || "served" as OrderStatus,
  }));
}

export function saveOrder(order: Omit<Order, "id" | "timestamp" | "status">): Order {
  const orders = getOrders();
  const newOrder: Order = {
    ...order,
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    status: "in-progress",
  };
  orders.push(newOrder);
  localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
  return newOrder;
}

export function updateOrder(id: string, updates: Partial<Order>): Order | null {
  const orders = getOrders();
  const index = orders.findIndex(o => o.id === id);
  if (index === -1) return null;
  
  orders[index] = { ...orders[index], ...updates };
  localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
  return orders[index];
}

export function deleteOrder(id: string): boolean {
  const orders = getOrders();
  const filtered = orders.filter(o => o.id !== id);
  if (filtered.length === orders.length) return false;
  localStorage.setItem(ORDERS_KEY, JSON.stringify(filtered));
  return true;
}

export function serveOrder(id: string): Order | null {
  return updateOrder(id, { 
    status: "served", 
    servedAt: new Date().toISOString() 
  });
}

export function cancelOrder(id: string, cancelledBy: string, reason: string): Order | null {
  return updateOrder(id, { 
    status: "cancelled",
    cancelledBy,
    cancelReason: reason,
    cancelledAt: new Date().toISOString(),
  });
}

export function getInProgressOrders(): Order[] {
  return getOrders().filter(o => o.status === "in-progress");
}

// Ingredients functions
export function getIngredients(): Ingredient[] {
  const stored = localStorage.getItem(INGREDIENTS_KEY);
  if (!stored) {
    localStorage.setItem(INGREDIENTS_KEY, JSON.stringify(defaultIngredients));
    return defaultIngredients;
  }
  // Filter out archived ingredients by default
  const ingredients = JSON.parse(stored) as Ingredient[];
  return ingredients.filter(i => !i.isArchived);
}

export function getAllIngredients(): Ingredient[] {
  const stored = localStorage.getItem(INGREDIENTS_KEY);
  if (!stored) {
    localStorage.setItem(INGREDIENTS_KEY, JSON.stringify(defaultIngredients));
    return defaultIngredients;
  }
  return JSON.parse(stored);
}

export function saveIngredient(ingredient: Omit<Ingredient, "id">): Ingredient {
  const allIngredients = getAllIngredients();
  const newIngredient: Ingredient = {
    ...ingredient,
    id: crypto.randomUUID(),
  };
  allIngredients.push(newIngredient);
  localStorage.setItem(INGREDIENTS_KEY, JSON.stringify(allIngredients));
  notifyInventoryUpdated();
  return newIngredient;
}

export function updateIngredient(id: string, updates: Partial<Ingredient>): Ingredient | null {
  const allIngredients = getAllIngredients();
  const index = allIngredients.findIndex(i => i.id === id);
  if (index === -1) return null;
  
  allIngredients[index] = { ...allIngredients[index], ...updates };
  localStorage.setItem(INGREDIENTS_KEY, JSON.stringify(allIngredients));
  notifyInventoryUpdated();
  return allIngredients[index];
}

export function updateIngredientStock(id: string, addStock: number, newExpiry?: string | null): Ingredient | null {
  const allIngredients = getAllIngredients();
  const index = allIngredients.findIndex(i => i.id === id);
  if (index === -1) return null;
  
  const ingredient = allIngredients[index];
  const isNewBatch = newExpiry !== undefined;

  if (isNewBatch) {
    ingredient.stock = Math.max(0, addStock);
    ingredient.expiry = newExpiry ?? null;
  } else {
    ingredient.stock = Math.max(0, ingredient.stock + addStock);
  }

  ingredient.status = calculateIngredientStatus(ingredient.stock, ingredient.expiry);
  allIngredients[index].lastUpdatedBy = "System (Restock)";
  allIngredients[index].lastUpdatedAt = new Date().toISOString();
  
  localStorage.setItem(INGREDIENTS_KEY, JSON.stringify(allIngredients));
  notifyInventoryUpdated();
  return allIngredients[index];
}

export function archiveIngredient(id: string): Ingredient | null {
  return updateIngredient(id, { isArchived: true });
}

// Finance helpers
export function getTodayOrders(): Order[] {
  const orders = getOrders();
  const today = new Date().toISOString().split('T')[0];
  return orders.filter(o => o.timestamp.startsWith(today) && o.status !== "cancelled");
}

export function getOrdersByDate(date: string): Order[] {
  const orders = getOrders();
  return orders.filter(o => o.timestamp.startsWith(date));
}

export function getOrdersByDateRange(startDate: string, endDate: string): Order[] {
  const orders = getOrders();
  return orders.filter(o => {
    const orderDate = o.timestamp.split('T')[0];
    return orderDate >= startDate && orderDate <= endDate;
  });
}

export function calculateTotalRevenue(): number {
  return getOrders()
    .filter(o => o.status !== "cancelled")
    .reduce((sum, o) => sum + o.price, 0);
}

export function calculateTodaySales(): number {
  return getTodayOrders().reduce((sum, o) => sum + o.price, 0);
}
