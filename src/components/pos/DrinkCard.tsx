import { Card } from "@/components/ui/card";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { AlertTriangle, XCircle } from "lucide-react";
import { MenuItem } from "@/lib/menuData";
import { checkDrinkStock } from "@/lib/stockCheck";
import { getRecipeForDrink } from "@/lib/recipes";
import { useMemo, useState } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Info } from "lucide-react";

interface DrinkCardProps {
  item: MenuItem;
  onSelect: (item: MenuItem) => void;
}

export function DrinkCard({ item, onSelect }: DrinkCardProps) {
  const stockStatus = useMemo(() => checkDrinkStock(item.id), [item.id]);
  const recipe = useMemo(() => getRecipeForDrink(item.id), [item.id]);

  return (
    <Card
      className={`cursor-pointer overflow-hidden transition-all duration-200 hover:scale-[1.02] hover:shadow-lg border-border relative ${
        !stockStatus.available ? "opacity-60" : ""
      }`}
      onClick={() => onSelect(item)}
    >
      <AspectRatio ratio={1}>
        <img
          src={item.image}
          alt={item.name}
          className="h-full w-full object-cover"
        />
        {!stockStatus.available && (
          <div className="absolute inset-0 bg-background/60 flex items-center justify-center">
            <div className="bg-destructive/90 text-destructive-foreground text-xs font-bold px-2 py-1 rounded flex items-center gap-1">
              <XCircle size={12} />
              {stockStatus.expired.length > 0 ? "Expired" : "Unavailable"}
            </div>
          </div>
        )}
      </AspectRatio>
      <div className="p-3 space-y-1">
        <h3 className="font-semibold text-sm leading-tight line-clamp-1">{item.name}</h3>
        {item.subtitle && (
          <p className="text-xs text-muted-foreground line-clamp-1">{item.subtitle}</p>
        )}
        <div className="flex items-center justify-between">
          <p className="text-sm font-bold text-primary">₱{item.price}</p>
          <div className="flex items-center gap-1">
            {stockStatus.low.length > 0 && stockStatus.available && (
              <AlertTriangle size={14} className="text-warning" />
            )}
            {recipe && recipe.ingredients.length > 0 && (
              <Popover>
                <PopoverTrigger asChild>
                  <button
                    className="p-0.5 rounded hover:bg-secondary transition-colors"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Info size={14} className="text-muted-foreground" />
                  </button>
                </PopoverTrigger>
                <PopoverContent className="w-56 p-3" side="top" align="end">
                  <p className="text-xs font-semibold mb-2">Ingredients (12oz / 16oz)</p>
                  <div className="space-y-1">
                    {recipe.ingredients.map((ri) => (
                      <div key={ri.ingredientId} className="flex justify-between text-xs">
                        <span className="text-muted-foreground">{ri.ingredientName}</span>
                        <span className="font-medium">{ri.amount12oz} / {ri.amount16oz}</span>
                      </div>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
