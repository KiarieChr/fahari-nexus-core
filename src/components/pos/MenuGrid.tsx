import React, { useState } from "react";
import { Search, Utensils, Beer, Pizza, LayoutGrid, List, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { useProducts } from "@/lib/api-hooks";

interface MenuGridProps {
  onAddItem: (product: any) => void;
}

const CATEGORIES = [
  { id: "all", name: "All Items", icon: Utensils, color: "text-slate-600", bg: "bg-slate-100" },
  { id: "restaurant", name: "Kitchen & Food", icon: Pizza, color: "text-amber-600", bg: "bg-amber-50 border-amber-200" },
  { id: "bar", name: "Drinks & Bar", icon: Beer, color: "text-indigo-600", bg: "bg-indigo-50 border-indigo-200" },
];

const getFullImageUrl = (src: string | null | undefined): string | null => {
  if (!src) return null;
  if (src.startsWith("http://") || src.startsWith("https://") || src.startsWith("data:")) {
    return src;
  }
  let path = src;
  if (!path.startsWith("/")) {
    path = "/" + path;
  }
  if (!path.startsWith("/media/")) {
    path = "/media" + path;
  }
  const apiBase = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";
  const base = apiBase.endsWith("/") ? apiBase.slice(0, -1) : apiBase;
  return `${base}${path}`;
};

function MenuItemImage({ src, alt }: { src: string | null | undefined; alt: string }) {
  const [error, setError] = useState(false);
  const fullUrl = getFullImageUrl(src);

  React.useEffect(() => {
    setError(false);
  }, [src]);

  if (!fullUrl || error) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 border border-dashed border-slate-200 text-slate-400 p-2 text-center select-none group-hover:bg-slate-100/80 transition-colors">
        <div className="size-8 rounded-xl bg-white shadow-2xs flex items-center justify-center mb-1 text-slate-400">
          <Utensils className="size-4 opacity-70 text-amber-500" />
        </div>
        <span className="text-[10px] font-bold text-slate-400 tracking-tight leading-tight">
          Image Not Set
        </span>
      </div>
    );
  }

  return (
    <img
      src={fullUrl}
      alt=""
      aria-label={alt}
      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
      onError={() => setError(true)}
    />
  );
}

export const MenuGrid: React.FC<MenuGridProps> = ({ onAddItem }) => {
  const [activeCategory, setActiveCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewType, setViewType] = useState<"grid" | "list">("grid");

  const { data, isLoading } = useProducts({ is_pos: true });
  const products = data?.results || [];

  const filteredProducts = products.filter((p) => {
    const BAR_CATEGORY_NAMES = [
      "beers",
      "wine",
      "cocktails",
      "spirits",
      "bar",
      "drinks",
      "whiskey",
      "whisky",
      "beer",
      "wine & cocktails",
    ];
    const catName = (p.category_name || "").toLowerCase();
    const isBar = p.category_type === "bar" || BAR_CATEGORY_NAMES.some((b) => catName.includes(b));
    const isRestaurant = p.category_type === "restaurant" || p.product_type === "menu_item";

    if (isBar && p.product_type === "product" && (p.stock_quantity === undefined || p.stock_quantity <= 0)) {
      return false;
    }

    const isFoodOrDrink = isBar || isRestaurant;

    let matchesCategory = activeCategory === "all";
    if (activeCategory === "restaurant" && isRestaurant) {
      matchesCategory = true;
    }
    if (activeCategory === "bar" && isBar) {
      matchesCategory = true;
    }

    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
    return isFoodOrDrink && matchesCategory && matchesSearch;
  });

  return (
    <div className="flex flex-col h-full bg-[#f1f5f9] select-none">
      {/* Category Ribbon */}
      <div className="p-3.5 bg-white border-b border-slate-200/90 shadow-2xs">
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer shadow-2xs",
                  isActive
                    ? "bg-slate-900 text-white shadow-sm ring-2 ring-indigo-500/20"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900"
                )}
              >
                <Icon className={cn("w-3.5 h-3.5", isActive ? "text-indigo-400" : cat.color)} />
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Search Bar & View Selector */}
      <div className="p-3.5 flex items-center justify-between gap-3">
        <div className="relative flex-1 group">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-indigo-600 transition-colors" />
          <input
            type="text"
            placeholder="Search menu items..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200/90 rounded-xl text-xs font-medium text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 transition-all shadow-2xs"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-400 hidden sm:inline">
            {filteredProducts.length} items
          </span>
          <div className="flex bg-white border border-slate-200 rounded-xl p-0.5 shadow-2xs shrink-0">
            <button
              onClick={() => setViewType("grid")}
              className={cn(
                "p-1.5 rounded-lg transition-all cursor-pointer",
                viewType === "grid" ? "bg-slate-900 text-white shadow-2xs" : "text-slate-400 hover:text-slate-700"
              )}
              title="Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewType("list")}
              className={cn(
                "p-1.5 rounded-lg transition-all cursor-pointer",
                viewType === "list" ? "bg-slate-900 text-white shadow-2xs" : "text-slate-400 hover:text-slate-700"
              )}
              title="List View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Product Grid / List */}
      <div className="flex-1 overflow-y-auto p-3.5 pt-0 custom-scrollbar">
        {isLoading ? (
          <div className="h-full flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-slate-400 text-xs">
            <Utensils className="w-8 h-8 opacity-30 mb-2" />
            <span>No menu items found</span>
          </div>
        ) : viewType === "grid" ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3.5">
            {filteredProducts.map((product) => {
              const portionCount = product.portions_available ?? 0;
              const isLowPortion = product.product_type === "menu_item" && portionCount < 5;
              const isOutOfStock =
                product.product_type === "menu_item"
                  ? portionCount <= 0
                  : (product.stock_quantity ?? 0) <= 0;

              return (
                <button
                  key={product.id}
                  disabled={isOutOfStock}
                  onClick={() => onAddItem(product)}
                  className={cn(
                    "group flex flex-col justify-between p-3.5 border rounded-2xl transition-all text-left shadow-2xs relative overflow-hidden",
                    isOutOfStock
                      ? "bg-slate-50/70 border-slate-200/80 opacity-60 cursor-not-allowed"
                      : "bg-white border-slate-200/90 hover:border-indigo-400 hover:shadow-md active:scale-[0.98] cursor-pointer"
                  )}
                >
                  <div className="w-full aspect-square rounded-xl mb-3 overflow-hidden relative shadow-inner">
                    <MenuItemImage src={product.image_url || product.image} alt={product.name} />

                    {/* Stock / Portion Badge */}
                    <div className="absolute top-2 right-2">
                      {product.product_type === "service" ? (
                        <span className="px-2 py-0.5 rounded-full bg-slate-900/80 text-[10px] font-bold text-white backdrop-blur-md">
                          Unlimited
                        </span>
                      ) : isOutOfStock ? (
                        <span className="px-2 py-0.5 rounded-full bg-rose-500 text-[10px] font-black text-white shadow-xs">
                          Sold Out
                        </span>
                      ) : isLowPortion ? (
                        <span className="px-2 py-0.5 rounded-full bg-amber-500 text-[10px] font-black text-white shadow-xs animate-pulse">
                          {portionCount} left
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-slate-900/80 text-[10px] font-bold text-white backdrop-blur-md">
                          {product.product_type === "menu_item"
                            ? `${portionCount} portions`
                            : `${product.stock_quantity} left`}
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <h4 className="font-bold text-xs text-slate-800 leading-tight mb-1 truncate w-full group-hover:text-indigo-600 transition-colors">
                      {product.name}
                    </h4>
                    <p className="text-indigo-600 font-black text-sm tabular-nums">
                      <span className="text-[10px] font-bold text-slate-400 mr-1">KES</span>
                      {product.selling_price.toLocaleString()}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {filteredProducts.map((product) => {
              const portionCount = product.portions_available ?? 0;
              const isOutOfStock =
                product.product_type === "menu_item"
                  ? portionCount <= 0
                  : (product.stock_quantity ?? 0) <= 0;

              return (
                <button
                  key={product.id}
                  disabled={isOutOfStock}
                  onClick={() => onAddItem(product)}
                  className={cn(
                    "group flex items-center justify-between p-3 border rounded-2xl transition-all text-left shadow-2xs",
                    isOutOfStock
                      ? "bg-slate-50/70 border-slate-200/80 opacity-60 cursor-not-allowed"
                      : "bg-white border-slate-200/90 hover:border-indigo-400 hover:shadow-md active:scale-[0.99] cursor-pointer"
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="size-14 rounded-xl overflow-hidden shrink-0 relative shadow-inner">
                      <MenuItemImage src={product.image_url || product.image} alt={product.name} />
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-xs text-slate-800 truncate group-hover:text-indigo-600 transition-colors">
                        {product.name}
                      </h4>
                      <p className="text-indigo-600 font-black text-sm tabular-nums mt-0.5">
                        <span className="text-[10px] font-bold text-slate-400 mr-1">KES</span>
                        {product.selling_price.toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <div
                    className={cn(
                      "px-2.5 py-1 rounded-full text-[10px] font-bold",
                      isOutOfStock
                        ? "bg-rose-100 text-rose-700 border border-rose-200"
                        : "bg-slate-100 text-slate-600"
                    )}
                  >
                    {product.product_type === "service"
                      ? "Unlimited"
                      : isOutOfStock
                      ? "Sold Out (0 portions)"
                      : product.product_type === "menu_item"
                      ? `${portionCount} portions`
                      : `${product.stock_quantity} in stock`}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
