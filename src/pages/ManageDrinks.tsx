import { useState, useEffect } from "react";
import { Plus, Pencil, Trash2, Search, Coffee } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MENU_CATEGORIES } from "@/lib/menuData";
import { getAllActiveDrinks, addDrink, updateDrink, archiveDrink } from "@/lib/drinkManager";
import { getRecipeForDrink, saveCustomRecipe, DrinkRecipe } from "@/lib/recipes";
import { getIngredients, Ingredient } from "@/lib/storage";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import type { MenuItem } from "@/lib/menuData";

const categories = MENU_CATEGORIES.filter(c => c !== "All");

const ManageDrinks = () => {
  const { user } = useAuth();
  const [drinks, setDrinks] = useState<MenuItem[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedDrink, setSelectedDrink] = useState<MenuItem | null>(null);

  // Form state
  const [name, setName] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [price, setPrice] = useState<number>(0);
  const [category, setCategory] = useState<string>(categories[0]);
  const [imageUrl, setImageUrl] = useState("");

  // Recipe state
  const [recipeIngredients, setRecipeIngredients] = useState<{ ingredientId: string; amount12oz: number; amount16oz: number }[]>([]);

  const loadData = () => {
    setDrinks(getAllActiveDrinks());
    setIngredients(getIngredients());
  };

  useEffect(() => { loadData(); }, []);

  const filteredDrinks = drinks.filter(d =>
    d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (d.subtitle?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false) ||
    d.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const resetForm = () => {
    setName("");
    setSubtitle("");
    setPrice(0);
    setCategory(categories[0]);
    setImageUrl("");
    setRecipeIngredients([]);
    setSelectedDrink(null);
  };

  const handleAddDrink = () => {
    if (!name.trim()) { toast.error("Enter a drink name"); return; }
    if (price < 1) { toast.error("Enter a valid price"); return; }

    const newDrink = addDrink({
      name: name.trim(),
      subtitle: subtitle.trim() || undefined,
      price,
      category,
      image: imageUrl || "",
    }, user?.username || "Unknown");

    // Save recipe if ingredients added
    if (recipeIngredients.length > 0) {
      const recipe: DrinkRecipe = {
        drinkId: newDrink.id,
        drinkName: newDrink.name,
        ingredients: recipeIngredients.map(ri => {
          const ing = ingredients.find(i => i.id === ri.ingredientId);
          return {
            ingredientId: ri.ingredientId,
            ingredientName: ing?.name || "",
            amount12oz: ri.amount12oz,
            amount16oz: ri.amount16oz,
          };
        }),
      };
      saveCustomRecipe(recipe);
    }

    toast.success(`Added ${name}!`);
    loadData();
    resetForm();
    setIsAddOpen(false);
  };

  const handleEditClick = (drink: MenuItem) => {
    setSelectedDrink(drink);
    setName(drink.name);
    setSubtitle(drink.subtitle || "");
    setPrice(drink.price);
    setCategory(drink.category);
    setImageUrl(drink.image || "");
    
    const recipe = getRecipeForDrink(drink.id);
    if (recipe) {
      setRecipeIngredients(recipe.ingredients.map(ri => ({
        ingredientId: ri.ingredientId,
        amount12oz: ri.amount12oz,
        amount16oz: ri.amount16oz,
      })));
    } else {
      setRecipeIngredients([]);
    }
    setIsEditOpen(true);
  };

  const handleEditDrink = () => {
    if (!selectedDrink) return;
    if (!name.trim()) { toast.error("Enter a drink name"); return; }

    updateDrink(selectedDrink.id, {
      name: name.trim(),
      subtitle: subtitle.trim() || undefined,
      price,
      category,
      image: imageUrl || "",
    }, user?.username || "Unknown");

    // Save recipe
    const recipe: DrinkRecipe = {
      drinkId: selectedDrink.id,
      drinkName: name.trim(),
      ingredients: recipeIngredients.map(ri => {
        const ing = ingredients.find(i => i.id === ri.ingredientId);
        return {
          ingredientId: ri.ingredientId,
          ingredientName: ing?.name || "",
          amount12oz: ri.amount12oz,
          amount16oz: ri.amount16oz,
        };
      }),
    };
    saveCustomRecipe(recipe);

    toast.success(`Updated ${name}!`);
    loadData();
    resetForm();
    setIsEditOpen(false);
  };

  const handleDeleteConfirm = () => {
    if (!selectedDrink) return;
    archiveDrink(selectedDrink.id, user?.username || "Unknown");
    toast.success(`Archived ${selectedDrink.name}`);
    loadData();
    setDeleteDialogOpen(false);
    setSelectedDrink(null);
  };

  const addRecipeIngredient = () => {
    setRecipeIngredients([...recipeIngredients, { ingredientId: "", amount12oz: 0, amount16oz: 0 }]);
  };

  const updateRecipeIngredient = (index: number, field: string, value: string | number) => {
    const updated = [...recipeIngredients];
    (updated[index] as any)[field] = value;
    setRecipeIngredients(updated);
  };

  const removeRecipeIngredient = (index: number) => {
    setRecipeIngredients(recipeIngredients.filter((_, i) => i !== index));
  };

  const DrinkForm = ({ onSubmit, submitLabel }: { onSubmit: () => void; submitLabel: string }) => (
    <div className="space-y-4 pt-4 max-h-[60vh] overflow-auto">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label>Name</Label>
          <Input value={name} onChange={e => setName(e.target.value)} placeholder="Drink name" />
        </div>
        <div className="space-y-1">
          <Label>Subtitle</Label>
          <Input value={subtitle} onChange={e => setSubtitle(e.target.value)} placeholder="e.g. Americano" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label>Price (₱)</Label>
          <Input type="number" min="1" value={price || ""} onChange={e => setPrice(parseInt(e.target.value) || 0)} />
        </div>
        <div className="space-y-1">
          <Label>Category</Label>
          <Select value={category} onValueChange={setCategory}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {categories.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-1">
        <Label>Image URL (optional)</Label>
        <Input value={imageUrl} onChange={e => setImageUrl(e.target.value)} placeholder="https://... or leave blank" />
      </div>

      {/* Recipe Section */}
      <div className="space-y-2 border-t pt-3">
        <div className="flex items-center justify-between">
          <Label className="text-sm font-semibold">Ingredients Recipe</Label>
          <Button variant="outline" size="sm" onClick={addRecipeIngredient}>
            <Plus size={14} className="mr-1" /> Add
          </Button>
        </div>
        {recipeIngredients.map((ri, idx) => (
          <div key={idx} className="grid grid-cols-[1fr_80px_80px_40px] gap-2 items-end">
            <div>
              <Select value={ri.ingredientId} onValueChange={v => updateRecipeIngredient(idx, "ingredientId", v)}>
                <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="Ingredient" /></SelectTrigger>
                <SelectContent>
                  {ingredients.map(i => <SelectItem key={i.id} value={i.id}>{i.icon} {i.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <Input type="number" className="h-9 text-xs" placeholder="12oz" value={ri.amount12oz || ""} onChange={e => updateRecipeIngredient(idx, "amount12oz", parseInt(e.target.value) || 0)} />
            <Input type="number" className="h-9 text-xs" placeholder="16oz" value={ri.amount16oz || ""} onChange={e => updateRecipeIngredient(idx, "amount16oz", parseInt(e.target.value) || 0)} />
            <Button variant="ghost" size="icon" className="h-9 w-9 text-destructive" onClick={() => removeRecipeIngredient(idx)}>
              <Trash2 size={14} />
            </Button>
          </div>
        ))}
        {recipeIngredients.length > 0 && (
          <p className="text-xs text-muted-foreground">Amounts per cup in ingredient units (g, ml, scoop, etc.)</p>
        )}
      </div>

      <Button className="w-full" onClick={onSubmit}>{submitLabel}</Button>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="relative w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
          <Input placeholder="Search drinks..." className="pl-10 bg-secondary border-0" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
        </div>
        <Dialog open={isAddOpen} onOpenChange={o => { setIsAddOpen(o); if (!o) resetForm(); }}>
          <DialogTrigger asChild>
            <Button className="gap-2"><Plus size={16} /> Add Drink</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Add New Drink</DialogTitle>
              <DialogDescription>Create a new drink with pricing and ingredient recipe.</DialogDescription>
            </DialogHeader>
            <DrinkForm onSubmit={handleAddDrink} submitLabel="Add Drink" />
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
        {filteredDrinks.map(drink => (
          <Card key={drink.id} className="overflow-hidden group">
            <div className="aspect-square relative bg-secondary">
              {drink.image ? (
                <img src={drink.image} alt={drink.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Coffee size={32} className="text-muted-foreground" />
                </div>
              )}
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100 gap-2">
                <Button size="icon" variant="secondary" className="h-8 w-8" onClick={() => handleEditClick(drink)}>
                  <Pencil size={14} />
                </Button>
                <Button size="icon" variant="destructive" className="h-8 w-8" onClick={() => { setSelectedDrink(drink); setDeleteDialogOpen(true); }}>
                  <Trash2 size={14} />
                </Button>
              </div>
            </div>
            <CardContent className="p-3">
              <h4 className="font-medium text-sm line-clamp-1">{drink.name}</h4>
              {drink.subtitle && <p className="text-xs text-muted-foreground line-clamp-1">{drink.subtitle}</p>}
              <div className="flex items-center justify-between mt-1">
                <span className="font-bold text-sm">₱{drink.price}</span>
                <Badge variant="secondary" className="text-[10px]">{drink.category}</Badge>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Edit Dialog */}
      <Dialog open={isEditOpen} onOpenChange={o => { setIsEditOpen(o); if (!o) resetForm(); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Drink</DialogTitle>
            <DialogDescription>Update drink details and ingredient recipe.</DialogDescription>
          </DialogHeader>
          <DrinkForm onSubmit={handleEditDrink} submitLabel="Save Changes" />
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive Drink?</AlertDialogTitle>
            <AlertDialogDescription>
              This will hide "{selectedDrink?.name}" from the menu. It can still appear in historical orders.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteConfirm} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Archive
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default ManageDrinks;
