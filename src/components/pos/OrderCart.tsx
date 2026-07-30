import { useState } from "react";
import { Minus, Plus, Trash2, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MenuItem, SIZE_OPTIONS } from "@/lib/menuData";
import { toast } from "sonner";
import { saveOrder, addAuditLog, getAllIngredients as getAllIngredientsFromStorage } from "@/lib/storage";
import { deductIngredientsForOrder } from "@/lib/inventoryActions";
import { getRecipeForDrink } from "@/lib/recipes";
import { isIngredientUsable } from "@/lib/inventoryValidator";
import { useAuth } from "@/contexts/AuthContext";

export interface CartItem {
  menuItem: MenuItem;
  quantity: number;
  size: string;
  sizeModifier: number;
}

interface OrderCartProps {
  items: CartItem[];
  onUpdateQuantity: (itemId: string, size: string, delta: number) => void;
  onRemoveItem: (itemId: string, size: string) => void;
  onClearCart: () => void;
  onUpdateSize: (itemId: string, oldSize: string, newSize: string) => void;
}

export function OrderCart({
  items,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onUpdateSize,
}: OrderCartProps) {
  const { user } = useAuth();
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const calculateItemTotal = (item: CartItem) => {
    return (item.menuItem.price + item.sizeModifier) * item.quantity;
  };

  const totalAmount = items.reduce((sum, item) => sum + calculateItemTotal(item), 0);
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  const handleSubmitOrder = () => {
    if (items.length === 0) {
      toast.error("Cart is empty");
      return;
    }

    setIsSubmitting(true);

    // Authoritative stock + expiry validation (not relying on status column)
    const allInsufficientItems: string[] = [];
    const allExpiredItems: string[] = [];
    for (const item of items) {
      const recipe = getRecipeForDrink(item.menuItem.id);
      if (recipe) {
        const allIngredients = getAllIngredientsFromStorage();
        for (const ri of recipe.ingredients) {
          // Check usability (expiry + existence)
          const usability = isIngredientUsable(ri.ingredientId);
          if (!usability.usable) {
            if (usability.reason?.includes("Expired")) {
              allExpiredItems.push(`${item.menuItem.name}: ${ri.ingredientName} is expired`);
            } else {
              allInsufficientItems.push(`${item.menuItem.name}: ${ri.ingredientName} unavailable`);
            }
            continue;
          }
          // Check quantity
          const amount = item.size === "16" ? ri.amount16oz : ri.amount12oz;
          const totalNeeded = amount * item.quantity;
          const ingredient = allIngredients.find(i => i.id === ri.ingredientId && !i.isArchived);
          if (!ingredient || ingredient.stock < totalNeeded) {
            allInsufficientItems.push(`${item.menuItem.name}: needs more ${ri.ingredientName}`);
          }
        }
      }
    }

    if (allExpiredItems.length > 0) {
      toast.error("Order blocked — expired ingredients detected!", {
        description: allExpiredItems.join("; "),
        duration: 8000,
      });
      setIsSubmitting(false);
      return;
    }

    if (allInsufficientItems.length > 0) {
      toast.error("Insufficient stock!", {
        description: allInsufficientItems.join("; "),
      });
      setIsSubmitting(false);
      return;
    }

    // Deduct ingredients
    for (const item of items) {
      deductIngredientsForOrder(
        item.menuItem.id,
        item.menuItem.name,
        item.size,
        item.quantity,
        user?.username || "Unknown"
      );
    }

    // Save each item as a separate order
    items.forEach((item) => {
      const drinkName = item.menuItem.subtitle 
        ? `${item.menuItem.name} (${item.menuItem.subtitle})`
        : item.menuItem.name;
      
      saveOrder({
        employee: user?.username || "Unknown",
        drink: drinkName,
        size: item.size,
        qty: item.quantity,
        price: calculateItemTotal(item),
        notes: notes.trim() || undefined,
        drinkMenuId: item.menuItem.id,
      });
    });

    addAuditLog(
      "ORDER_PLACED", 
      user?.username || "Unknown", 
      `Placed order: ${totalItems} items, ₱${totalAmount.toLocaleString()}`
    );

    toast.success(`Order placed! ₱${totalAmount.toLocaleString()}`, {
      description: `${totalItems} item(s) by ${user?.username}`,
    });

    setNotes("");
    onClearCart();
    setIsSubmitting(false);
  };

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-lg">
          <ShoppingCart size={20} />
          Current Order
          {totalItems > 0 && (
            <span className="ml-auto bg-primary text-primary-foreground text-xs px-2 py-1 rounded-full">
              {totalItems}
            </span>
          )}
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Logged as: {user?.username}
        </p>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col p-4 pt-0">
        {items.length === 0 ? (
          <div className="flex-1 flex items-center justify-center text-muted-foreground">
            <p className="text-sm">Tap on drinks to add them</p>
          </div>
        ) : (
          <>
            <ScrollArea className="flex-1 -mx-4 px-4">
              <div className="space-y-3">
                {items.map((item) => (
                  <div
                    key={`${item.menuItem.id}-${item.size}`}
                    className="flex gap-3 bg-secondary/50 rounded-lg p-3"
                  >
                    <img
                      src={item.menuItem.image}
                      alt={item.menuItem.name}
                      className="w-14 h-14 rounded-md object-cover"
                    />
                    <div className="flex-1 min-w-0">
                      <h4 className="font-medium text-sm line-clamp-1">
                        {item.menuItem.name}
                      </h4>
                      <div className="flex items-center gap-2 mt-1">
                        <Select
                          value={item.size}
                          onValueChange={(newSize) => 
                            onUpdateSize(item.menuItem.id, item.size, newSize)
                          }
                        >
                          <SelectTrigger className="h-7 w-20 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {SIZE_OPTIONS.map((size) => (
                              <SelectItem key={size.value} value={size.value}>
                                {size.label}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <span className="text-sm font-semibold">
                          ₱{calculateItemTotal(item)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-2">
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => onUpdateQuantity(item.menuItem.id, item.size, -1)}
                        >
                          <Minus size={14} />
                        </Button>
                        <span className="w-8 text-center font-medium text-sm">
                          {item.quantity}
                        </span>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-7 w-7"
                          onClick={() => onUpdateQuantity(item.menuItem.id, item.size, 1)}
                        >
                          <Plus size={14} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:text-destructive ml-auto"
                          onClick={() => onRemoveItem(item.menuItem.id, item.size)}
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>

            <div className="space-y-3 pt-3 mt-3 border-t border-border">
              <div className="space-y-2">
                <Label className="text-xs">Notes (optional)</Label>
                <Textarea
                  placeholder="Less sugar, Extra ice, Customer complaint remake..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  className="text-sm resize-none"
                />
              </div>

              <Separator />

              <div className="flex justify-between items-center">
                <span className="font-medium">Total</span>
                <span className="text-xl font-bold">₱{totalAmount.toLocaleString()}</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  onClick={onClearCart}
                  disabled={isSubmitting}
                >
                  Clear
                </Button>
                <Button
                  onClick={handleSubmitOrder}
                  disabled={isSubmitting || items.length === 0}
                >
                  Place Order
                </Button>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
