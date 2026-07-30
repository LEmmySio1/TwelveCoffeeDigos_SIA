import { useState, useMemo } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { DrinkCard } from "@/components/pos/DrinkCard";
import { CategoryTabs } from "@/components/pos/CategoryTabs";
import { OrderCart, CartItem } from "@/components/pos/OrderCart";
import { MENU_ITEMS, MenuItem, MenuCategory, SIZE_OPTIONS } from "@/lib/menuData";
import { checkDrinkStock } from "@/lib/stockCheck";
import { toast } from "sonner";

const PlaceOrder = () => {
  const [activeCategory, setActiveCategory] = useState<MenuCategory>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  const filteredItems = useMemo(() => {
    return MENU_ITEMS.filter((item) => {
      const matchesCategory = activeCategory === "All" || item.category === activeCategory;
      const matchesSearch =
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (item.subtitle?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);
      return matchesCategory && matchesSearch;
    });
  }, [activeCategory, searchQuery]);

  const handleSelectDrink = (item: MenuItem) => {
    // Authoritative stock + expiry check before adding
    const stockStatus = checkDrinkStock(item.id);
    if (!stockStatus.available) {
      const reasons: string[] = [];
      if (stockStatus.expired.length > 0) {
        reasons.push(`Expired: ${stockStatus.expired.join(", ")}`);
      }
      const nonExpiredMissing = stockStatus.missing.filter(m => !stockStatus.expired.includes(m));
      if (nonExpiredMissing.length > 0) {
        reasons.push(`Out of stock: ${nonExpiredMissing.join(", ")}`);
      }
      toast.error(`${item.name} is unavailable`, {
        description: reasons.join(" | "),
      });
      return;
    }
    if (stockStatus.low.length > 0) {
      toast.warning(`Low stock warning for ${item.name}`, {
        description: `Running low: ${stockStatus.low.join(", ")}`,
      });
    }

    const defaultSize = "12";
    const existingIndex = cartItems.findIndex(
      (cartItem) => cartItem.menuItem.id === item.id && cartItem.size === defaultSize
    );

    if (existingIndex >= 0) {
      const updated = [...cartItems];
      updated[existingIndex].quantity += 1;
      setCartItems(updated);
    } else {
      setCartItems([
        ...cartItems,
        {
          menuItem: item,
          quantity: 1,
          size: defaultSize,
          sizeModifier: 0,
        },
      ]);
    }
  };

  const handleUpdateQuantity = (itemId: string, size: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) => {
          if (item.menuItem.id === itemId && item.size === size) {
            const newQuantity = item.quantity + delta;
            return newQuantity > 0 ? { ...item, quantity: newQuantity } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const handleRemoveItem = (itemId: string, size: string) => {
    setCartItems((prev) =>
      prev.filter((item) => !(item.menuItem.id === itemId && item.size === size))
    );
  };

  const handleClearCart = () => {
    setCartItems([]);
  };

  const handleUpdateSize = (itemId: string, oldSize: string, newSize: string) => {
    if (oldSize === newSize) return;

    const sizeOption = SIZE_OPTIONS.find((s) => s.value === newSize);
    const newModifier = sizeOption?.modifier ?? 0;

    // Check if there's already an item with the new size
    const existingIndex = cartItems.findIndex(
      (item) => item.menuItem.id === itemId && item.size === newSize
    );

    if (existingIndex >= 0) {
      // Merge quantities
      setCartItems((prev) => {
        const oldItem = prev.find(
          (item) => item.menuItem.id === itemId && item.size === oldSize
        );
        if (!oldItem) return prev;

        return prev
          .map((item, index) => {
            if (index === existingIndex) {
              return { ...item, quantity: item.quantity + oldItem.quantity };
            }
            if (item.menuItem.id === itemId && item.size === oldSize) {
              return null;
            }
            return item;
          })
          .filter(Boolean) as CartItem[];
      });
    } else {
      // Update size
      setCartItems((prev) =>
        prev.map((item) => {
          if (item.menuItem.id === itemId && item.size === oldSize) {
            return { ...item, size: newSize, sizeModifier: newModifier };
          }
          return item;
        })
      );
    }
  };

  return (
    <div className="flex h-[calc(100vh-120px)] gap-4">
      {/* Menu Section */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
          <Input
            placeholder="Search drinks..."
            className="pl-10 bg-secondary border-0"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Category Tabs */}
        <CategoryTabs
          activeCategory={activeCategory}
          onCategoryChange={setActiveCategory}
        />

        {/* Drink Grid */}
        <div className="flex-1 overflow-auto">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {filteredItems.map((item) => (
              <DrinkCard key={item.id} item={item} onSelect={handleSelectDrink} />
            ))}
          </div>
          {filteredItems.length === 0 && (
            <div className="flex items-center justify-center h-40 text-muted-foreground">
              No drinks found
            </div>
          )}
        </div>
      </div>

      {/* Order Cart */}
      <div className="w-80 flex-shrink-0 hidden lg:block">
        <OrderCart
          items={cartItems}
          onUpdateQuantity={handleUpdateQuantity}
          onRemoveItem={handleRemoveItem}
          onClearCart={handleClearCart}
          onUpdateSize={handleUpdateSize}
        />
      </div>
    </div>
  );
};

export default PlaceOrder;
