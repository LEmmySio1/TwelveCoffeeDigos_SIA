import { Button } from "@/components/ui/button";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { MenuCategory, MENU_CATEGORIES } from "@/lib/menuData";
import { cn } from "@/lib/utils";

interface CategoryTabsProps {
  activeCategory: MenuCategory;
  onCategoryChange: (category: MenuCategory) => void;
}

const categoryColors: Record<MenuCategory, string> = {
  "All": "bg-primary hover:bg-primary/90",
  "Twelve Classics": "bg-amber-600 hover:bg-amber-700",
  "Cold Brew": "bg-sky-600 hover:bg-sky-700",
  "Twelve Signature": "bg-rose-600 hover:bg-rose-700",
  "Matcha Club": "bg-emerald-600 hover:bg-emerald-700",
  "Non-Coffee Based": "bg-orange-500 hover:bg-orange-600",
  "Fruit Tea Freshers": "bg-pink-500 hover:bg-pink-600",
  "Frappe": "bg-violet-600 hover:bg-violet-700",
};

export function CategoryTabs({ activeCategory, onCategoryChange }: CategoryTabsProps) {
  return (
    <ScrollArea className="w-full whitespace-nowrap">
      <div className="flex gap-2 pb-3">
        {MENU_CATEGORIES.map((category) => (
          <Button
            key={category}
            variant={activeCategory === category ? "default" : "outline"}
            size="sm"
            className={cn(
              "flex-shrink-0 text-xs font-medium transition-all",
              activeCategory === category && `${categoryColors[category]} text-white border-0`
            )}
            onClick={() => onCategoryChange(category)}
          >
            {category}
          </Button>
        ))}
      </div>
      <ScrollBar orientation="horizontal" />
    </ScrollArea>
  );
}
