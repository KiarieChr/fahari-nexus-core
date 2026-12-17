import { useState, useMemo, useEffect } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  Utensils,
  Search,
  Plus,
  Loader2,
  X,
  Layers,
  ChefHat,
  Wine,
  Clock,
  TrendingUp,
  Edit3,
  Check,
} from "lucide-react";
import {
  useProducts,
  useRecipeForProduct,
  useCreateRecipe,
  useUpdateRecipe,
  useAddRecipeIngredient,
  useRemoveRecipeIngredient,
  useUnitsOfMeasure,
} from "@/lib/api-hooks";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const Route = createFileRoute("/inventory/recipes")({
  head: () => ({
    meta: [{ title: "Recipe Management — Fahari Nexus" }],
  }),
  component: RecipesPage,
});

function RecipesPage() {
  const { data: productsData, isLoading: loadingProducts } = useProducts();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeProductId, setActiveProductId] = useState<number | null>(null);

  const menuItems = useMemo(() => {
    if (!productsData) return [];
    const prods = Array.isArray(productsData) ? productsData : (productsData as any).results || [];
    return prods.filter(
      (p: any) =>
        p.product_type === "menu_item" ||
        p.category_type === "restaurant" ||
        p.category_type === "bar"
    );
  }, [productsData]);

  const filteredItems = useMemo(() => {
    return menuItems.filter(
      (p: any) =>
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.sku || "").toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [menuItems, searchQuery]);

  const activeProduct = useMemo(() => {
    return menuItems.find((p: any) => p.id === activeProductId);
  }, [menuItems, activeProductId]);

  return (
    <div className="flex flex-col md:flex-row h-[calc(100vh-64px)] w-full overflow-hidden bg-[#f1f5f9] font-sans">
      {/* LEFT COLUMN: Menu Items List */}
      <div className="w-full md:w-[320px] shrink-0 border-b md:border-b-0 md:border-r border-slate-200/90 bg-white flex flex-col z-10 shadow-2xs max-h-[40vh] md:max-h-none">
        <div className="p-4 border-b border-slate-100 space-y-3">
          <div className="flex items-center gap-3">
            <div className="size-9 rounded-xl bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center shrink-0">
              <ChefHat className="size-5" />
            </div>
            <div>
              <h2 className="text-sm font-black text-slate-900 tracking-tight">Recipe Menu</h2>
              <p className="text-[11px] text-slate-400 font-semibold">
                {filteredItems.length} Menu Items
              </p>
            </div>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-slate-400" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search menu items..."
              className="w-full h-9 pl-9 pr-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-medium text-slate-900 outline-none focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 transition-all placeholder:text-slate-400"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2.5 space-y-1">
          {loadingProducts ? (
            <div className="p-8 text-center text-slate-400 text-xs font-semibold flex flex-col items-center gap-2">
              <Loader2 className="size-5 animate-spin text-indigo-600" />
              Loading Catalog...
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs font-medium">
              No menu items found
            </div>
          ) : (
            filteredItems.map((item: any) => {
              const isSelected = activeProductId === item.id;
              const isBar = item.category_type === "bar";
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveProductId(item.id)}
                  className={cn(
                    "w-full text-left px-3 py-3 rounded-2xl border transition-all group flex items-center gap-3 cursor-pointer",
                    isSelected
                      ? "bg-indigo-50/80 border-indigo-200 shadow-2xs"
                      : "bg-transparent border-transparent hover:bg-slate-50"
                  )}
                >
                  <div
                    className={cn(
                      "size-9 rounded-xl grid place-items-center shrink-0 border",
                      isBar
                        ? "bg-purple-50 text-purple-600 border-purple-100"
                        : "bg-amber-50 text-amber-600 border-amber-100"
                    )}
                  >
                    {isBar ? <Wine className="size-4" /> : <Utensils className="size-4" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div
                      className={cn(
                        "text-xs font-bold truncate transition-colors",
                        isSelected ? "text-indigo-700" : "text-slate-900 group-hover:text-indigo-600"
                      )}
                    >
                      {item.name}
                    </div>
                    <div className="text-[10px] text-slate-400 font-medium flex items-center justify-between mt-0.5">
                      <span className="font-mono truncate">{item.sku || "NO-SKU"}</span>
                      <span className="font-bold text-emerald-600 tabular-nums ml-2">
                        KES {Number(item.selling_price || 0).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: Recipe Editor */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8">
        {activeProduct ? (
          <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in duration-200">
            {/* Active Item Header Card */}
            <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-md border border-indigo-100">
                    {activeProduct.category_name || activeProduct.category_type || "Menu Item"}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400 font-semibold">
                    SKU: {activeProduct.sku || "N/A"}
                  </span>
                </div>
                <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-1">
                  {activeProduct.name}
                </h1>
              </div>

              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl px-4 py-2.5 text-right shrink-0">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">
                  Menu Selling Price
                </div>
                <div className="text-lg font-black text-emerald-800 tabular-nums">
                  KES {Number(activeProduct.selling_price || 0).toLocaleString()}
                </div>
              </div>
            </div>

            <RecipeManagerSection
              productId={activeProduct.id}
              sellingPrice={activeProduct.selling_price}
            />
          </div>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-center p-8">
            <div className="size-20 rounded-3xl bg-white border border-slate-200/90 shadow-2xs flex items-center justify-center mb-4">
              <ChefHat className="size-10 text-slate-300" />
            </div>
            <h3 className="text-sm font-black text-slate-700">Select a Menu Item</h3>
            <p className="text-xs text-slate-400 font-medium mt-1 max-w-xs">
              Choose a dish or drink from the left panel to configure its Bill of Materials, portion costs, and prep steps.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ==========================================
// RECIPE MANAGER SECTION COMPONENT
// ==========================================
interface RecipeManagerSectionProps {
  productId: number;
  sellingPrice: number;
}

function RecipeManagerSection({ productId }: RecipeManagerSectionProps) {
  const { data: recipe, isLoading: loadingRecipe } = useRecipeForProduct(productId);
  const { data: productsData } = useProducts();

  const createRecipe = useCreateRecipe();
  const updateRecipe = useUpdateRecipe();
  const addIngredient = useAddRecipeIngredient();
  const removeIngredient = useRemoveRecipeIngredient();

  const [isEditingSteps, setIsEditingSteps] = useState(false);
  const [instructionsText, setInstructionsText] = useState("");
  const [prepTime, setPrepTime] = useState<number>(15);

  const [selectedIngredientId, setSelectedIngredientId] = useState<string>("");
  const [quantity, setQuantity] = useState<string>("0.1");
  const [wastage, setWastage] = useState<string>("0");
  const [uomId, setUomId] = useState<string>("");

  const { data: uomData } = useUnitsOfMeasure();
  const units = uomData || [];

  useEffect(() => {
    if (recipe) {
      setInstructionsText(recipe.instructions || "");
      setPrepTime(recipe.preparation_time_minutes || 15);
    }
  }, [recipe, productId]);

  const rawMaterials = useMemo(() => {
    if (!productsData) return [];
    const prods = Array.isArray(productsData) ? productsData : (productsData as any).results || [];
    return prods.filter((p: any) => p.product_type === "raw_material" || p.category_type === "general");
  }, [productsData]);

  if (loadingRecipe) {
    return (
      <div className="py-20 bg-white border border-slate-200/90 rounded-3xl flex flex-col items-center justify-center gap-3 text-xs font-semibold text-slate-400 shadow-2xs">
        <Loader2 className="size-7 animate-spin text-indigo-600" />
        Loading Recipe Card...
      </div>
    );
  }

  const handleCreateRecipe = async () => {
    try {
      await createRecipe.mutateAsync({
        menu_item: productId,
        instructions: "Standard preparation instructions.",
        preparation_time_minutes: 15,
      });
      toast.success("Recipe card created! Add your ingredients now.");
    } catch (err) {
      toast.error("Failed to create recipe card.");
    }
  };

  const handleSaveRecipeDetails = async () => {
    if (!recipe) return;
    try {
      await updateRecipe.mutateAsync({
        id: recipe.id,
        data: {
          instructions: instructionsText,
          preparation_time_minutes: Number(prepTime),
        },
      });
      setIsEditingSteps(false);
      toast.success("Recipe instructions updated!");
    } catch (err) {
      toast.error("Failed to save recipe instructions.");
    }
  };

  const handleAddIngredient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipe || !selectedIngredientId || !uomId) return;
    try {
      await addIngredient.mutateAsync({
        recipe: recipe.id,
        ingredient: Number(selectedIngredientId),
        quantity: Number(quantity),
        unit: Number(uomId),
        wastage_allowance_pct: Number(wastage),
      });
      setSelectedIngredientId("");
      setQuantity("0.1");
      setWastage("0");
      setUomId("");
      toast.success("Ingredient added to recipe!");
    } catch (err: any) {
      const detail = err?.response?.data;
      const msg = typeof detail === "string" ? detail : JSON.stringify(detail);
      toast.error(`Failed to add ingredient: ${msg || err.message}`);
    }
  };

  const handleRemoveIngredient = async (id: number) => {
    try {
      await removeIngredient.mutateAsync(id);
      toast.success("Ingredient removed from recipe.");
    } catch (err) {
      toast.error("Failed to remove ingredient.");
    }
  };

  if (!recipe) {
    return (
      <section className="p-12 rounded-3xl bg-white border border-slate-200/90 text-center space-y-4 shadow-2xs">
        <div className="size-16 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
          <Utensils className="size-8" />
        </div>
        <div>
          <h4 className="font-black text-slate-900 text-lg">No Recipe Linked</h4>
          <p className="text-xs text-slate-500 mt-1.5 max-w-md mx-auto">
            This menu item does not have a recipe card yet. Create one to enable automatic ingredient deduction and food cost analysis.
          </p>
        </div>
        <div className="pt-2">
          <Button
            onClick={handleCreateRecipe}
            className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs h-11 px-7 rounded-xl shadow-2xs cursor-pointer"
          >
            <Plus className="size-4 mr-1.5" />
            Build Recipe Card
          </Button>
        </div>
      </section>
    );
  }

  const baseCost = recipe.base_cost || 0;
  const foodCostPct = recipe.food_cost_percentage || 0;

  return (
    <section className="space-y-6">
      {/* BOM Header & Food Cost Badge */}
      <div className="flex items-center justify-between bg-white px-5 py-4 rounded-2xl border border-slate-200/90 shadow-2xs">
        <h3 className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-2">
          <Utensils className="size-4 text-indigo-600" />
          Bill of Materials (BOM)
        </h3>
        <Badge
          className={cn(
            "text-[10px] uppercase font-bold tracking-wider px-3 py-1 rounded-lg border",
            foodCostPct <= 30
              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
              : foodCostPct <= 45
                ? "bg-amber-50 text-amber-700 border-amber-200"
                : "bg-rose-50 text-rose-700 border-rose-200"
          )}
          variant="outline"
        >
          {foodCostPct.toFixed(1)}% Food Cost
        </Badge>
      </div>

      {/* 3 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs">
          <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
            Recipe Base Cost
          </p>
          <p className="text-2xl font-black text-slate-900 tabular-nums">
            KES {Number(baseCost).toLocaleString(undefined, { maximumFractionDigits: 2 })}
          </p>
        </div>

        <div className="p-5 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
              Prep Time
            </p>
            <p className="text-2xl font-black text-slate-900 tabular-nums">{prepTime} mins</p>
          </div>
          <div className="size-10 rounded-2xl bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center">
            <Clock className="size-5" />
          </div>
        </div>

        <div className="p-5 rounded-2xl sm:rounded-3xl bg-white border border-slate-200/90 shadow-2xs flex items-center justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
              Expected Margin
            </p>
            <p className="text-2xl font-black text-emerald-600 tabular-nums">
              {Math.max(0, 100 - foodCostPct).toFixed(1)}%
            </p>
          </div>
          <div className="size-10 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center">
            <TrendingUp className="size-5" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* Left: Ingredients Table + Instructions */}
        <div className="xl:col-span-2 space-y-5">
          {recipe.ingredients && recipe.ingredients.length > 0 ? (
            <div className="rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white overflow-hidden shadow-2xs">
              <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                <span className="text-xs font-black text-slate-900">Raw Ingredients</span>
                <span className="text-[11px] font-semibold text-slate-400">
                  {recipe.ingredients.length} items
                </span>
              </div>
              <Table>
                <TableHeader className="bg-slate-50/70">
                  <TableRow className="border-slate-100 hover:bg-transparent">
                    <TableHead className="text-[10px] uppercase tracking-wider font-black text-slate-400 px-5">
                      Ingredient
                    </TableHead>
                    <TableHead className="text-[10px] uppercase tracking-wider font-black text-right text-slate-400">
                      Portion
                    </TableHead>
                    <TableHead className="text-[10px] uppercase tracking-wider font-black text-right text-slate-400">
                      Wastage
                    </TableHead>
                    <TableHead className="text-[10px] uppercase tracking-wider font-black text-right text-slate-400">
                      Cost
                    </TableHead>
                    <TableHead className="w-12" />
                  </TableRow>
                </TableHeader>
                <TableBody className="divide-y divide-slate-100">
                  {recipe.ingredients.map((ing) => (
                    <TableRow key={ing.id} className="border-slate-100 hover:bg-slate-50/60">
                      <TableCell className="py-3.5 px-5">
                        <div className="flex flex-col">
                          <span className="font-bold text-xs text-slate-900">{ing.ingredient_name}</span>
                          <span className="text-[10px] font-mono text-slate-400 uppercase">
                            {ing.ingredient_sku}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right py-3.5 text-xs text-slate-700 font-mono font-semibold">
                        {ing.quantity} {ing.unit_name}
                      </TableCell>
                      <TableCell className="text-right py-3.5 text-xs text-slate-500 font-mono">
                        {ing.wastage_allowance_pct}%
                      </TableCell>
                      <TableCell className="text-right py-3.5 text-xs text-indigo-700 font-black tabular-nums">
                        KES{" "}
                        {Number(
                          (ing.cost_price || 0) * ing.quantity * (1 + ing.wastage_allowance_pct / 100)
                        ).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell className="py-3.5 text-center">
                        <button
                          onClick={() => handleRemoveIngredient(ing.id)}
                          className="size-8 inline-flex items-center justify-center rounded-xl hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                          title="Remove ingredient"
                        >
                          <X className="size-4" />
                        </button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="py-12 text-center rounded-3xl border border-dashed border-slate-300 bg-white shadow-2xs">
              <Layers className="size-8 text-slate-300 mx-auto mb-2" />
              <p className="text-xs font-bold text-slate-700">No Ingredients Configured</p>
              <p className="text-[11px] text-slate-400 mt-1">
                Use the panel on the right to add raw materials.
              </p>
            </div>
          )}

          {/* Preparation Steps Card */}
          <div className="p-5 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white shadow-2xs space-y-4">
            <div className="flex justify-between items-center">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-800">
                Preparation Steps
              </h4>
              <button
                type="button"
                onClick={() => {
                  if (isEditingSteps) {
                    handleSaveRecipeDetails();
                  } else {
                    setIsEditingSteps(true);
                  }
                }}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-700 bg-indigo-50 hover:bg-indigo-100/70 px-3 py-1.5 rounded-xl transition-colors cursor-pointer"
              >
                {isEditingSteps ? <Check className="size-3.5" /> : <Edit3 className="size-3.5" />}
                {isEditingSteps ? "Save Steps" : "Edit Steps"}
              </button>
            </div>

            {isEditingSteps ? (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                    Prep time (minutes)
                  </Label>
                  <Input
                    type="number"
                    value={prepTime}
                    onChange={(e: any) => setPrepTime(Number(e.target.value))}
                    className="h-10 rounded-xl bg-slate-50 border-slate-200 text-xs font-bold"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                    Instructions
                  </Label>
                  <Textarea
                    value={instructionsText}
                    onChange={(e: any) => setInstructionsText(e.target.value)}
                    className="rounded-xl bg-slate-50 border-slate-200 min-h-[120px] text-xs"
                  />
                </div>
              </div>
            ) : (
              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/70">
                <p className="text-xs text-slate-600 leading-relaxed font-medium">
                  {recipe.instructions || "No preparation steps documented yet."}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Right: Add Raw Material Form */}
        <div className="xl:col-span-1">
          <form
            onSubmit={handleAddIngredient}
            className="p-6 rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white shadow-2xs space-y-4 sticky top-4"
          >
            <div className="flex items-center gap-2.5 pb-2 border-b border-slate-100">
              <div className="size-8 rounded-xl bg-indigo-600 text-white grid place-items-center shadow-2xs">
                <Plus className="size-4" />
              </div>
              <div>
                <h4 className="text-sm font-black text-slate-900">Add Raw Material</h4>
                <p className="text-[11px] text-slate-400 font-medium">Link ingredient to BOM</p>
              </div>
            </div>

            <div className="space-y-3.5">
              <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                  Select Ingredient
                </Label>
                <select
                  value={selectedIngredientId}
                  onChange={(e: any) => setSelectedIngredientId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl h-10 px-3 text-xs font-semibold text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
                >
                  <option value="">-- Choose Ingredient --</option>
                  {rawMaterials.map((mat: any) => (
                    <option key={mat.id} value={mat.id.toString()}>
                      {mat.name} ({mat.sku})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                    Qty
                  </Label>
                  <Input
                    type="number"
                    step="any"
                    value={quantity}
                    onChange={(e: any) => setQuantity(e.target.value)}
                    className="h-10 rounded-xl bg-slate-50 border-slate-200 text-xs font-bold"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                    Unit
                  </Label>
                  <select
                    value={uomId}
                    onChange={(e: any) => setUomId(e.target.value)}
                    required
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl h-10 px-3 text-xs font-semibold text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
                  >
                    <option value="">-- Unit --</option>
                    {units.map((u) => (
                      <option key={u.id} value={u.id.toString()}>
                        {u.name} ({u.abbreviation})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                  Wastage %
                </Label>
                <Input
                  type="number"
                  step="any"
                  value={wastage}
                  onChange={(e: any) => setWastage(e.target.value)}
                  className="h-10 rounded-xl bg-slate-50 border-slate-200 text-xs font-bold"
                />
                <p className="text-[10px] text-slate-400">Expected trim/loss during prep</p>
              </div>
            </div>

            <Button
              type="submit"
              disabled={!selectedIngredientId || !uomId || addIngredient.isPending}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs h-11 rounded-xl mt-2 cursor-pointer"
            >
              {addIngredient.isPending ? "Adding..." : "Add Ingredient"}
            </Button>
          </form>
        </div>
      </div>
    </section>
  );
}
