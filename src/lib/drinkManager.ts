// Drink CRUD - custom drinks stored in localStorage
import { MenuItem, MENU_ITEMS } from "./menuData";
import { addAuditLog } from "./storage";

const CUSTOM_DRINKS_KEY = "twelve_custom_drinks";
const ARCHIVED_DRINKS_KEY = "twelve_archived_drinks";

export function getCustomDrinks(): MenuItem[] {
  const stored = localStorage.getItem(CUSTOM_DRINKS_KEY);
  return stored ? JSON.parse(stored) : [];
}

function getArchivedIds(): string[] {
  const stored = localStorage.getItem(ARCHIVED_DRINKS_KEY);
  return stored ? JSON.parse(stored) : [];
}

export function getAllActiveDrinks(): MenuItem[] {
  const archivedIds = getArchivedIds();
  const defaults = MENU_ITEMS.filter(d => !archivedIds.includes(d.id));
  const customs = getCustomDrinks().filter(d => !archivedIds.includes(d.id));
  return [...defaults, ...customs];
}

export function addDrink(drink: Omit<MenuItem, "id">, performedBy: string): MenuItem {
  const customs = getCustomDrinks();
  const newDrink: MenuItem = {
    ...drink,
    id: `custom-${crypto.randomUUID()}`,
  };
  customs.push(newDrink);
  localStorage.setItem(CUSTOM_DRINKS_KEY, JSON.stringify(customs));
  addAuditLog("DRINK_ADDED", performedBy, `Added drink: ${drink.name}`);
  return newDrink;
}

export function updateDrink(id: string, updates: Partial<MenuItem>, performedBy: string): MenuItem | null {
  // Check if it's a custom drink
  const customs = getCustomDrinks();
  const idx = customs.findIndex(d => d.id === id);
  if (idx >= 0) {
    customs[idx] = { ...customs[idx], ...updates };
    localStorage.setItem(CUSTOM_DRINKS_KEY, JSON.stringify(customs));
    addAuditLog("DRINK_EDITED", performedBy, `Edited drink: ${customs[idx].name}`);
    return customs[idx];
  }
  
  // Default drinks can't be edited in place - create a custom override
  const defaultDrink = MENU_ITEMS.find(d => d.id === id);
  if (defaultDrink) {
    const overridden: MenuItem = { ...defaultDrink, ...updates, id };
    customs.push(overridden);
    localStorage.setItem(CUSTOM_DRINKS_KEY, JSON.stringify(customs));
    addAuditLog("DRINK_EDITED", performedBy, `Edited default drink: ${overridden.name}`);
    return overridden;
  }

  return null;
}

export function archiveDrink(id: string, performedBy: string): void {
  const archived = getArchivedIds();
  if (!archived.includes(id)) {
    archived.push(id);
    localStorage.setItem(ARCHIVED_DRINKS_KEY, JSON.stringify(archived));
  }
  const drink = [...MENU_ITEMS, ...getCustomDrinks()].find(d => d.id === id);
  addAuditLog("DRINK_DELETED", performedBy, `Archived drink: ${drink?.name || id}`);
}
