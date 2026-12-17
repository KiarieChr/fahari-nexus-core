import { useState, useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Search,
  Plus,
  MoreHorizontal,
  FolderTree,
  Utensils,
  Wine,
  Store,
  ChevronRight,
  Package,
  Edit3,
} from "lucide-react";
import { useCategories } from "@/lib/api-hooks";
import { cn } from "@/lib/utils";
import { CategoryFormSheet } from "@/components/inventory/CategoryFormSheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export const Route = createFileRoute("/inventory/categories")({
  head: () => ({
    meta: [
      { title: "Product Categories — Fahari Nexus" },
      {
        name: "description",
        content: "Organize your products into Retail, Restaurant, and Bar categories.",
      },
    ],
  }),
  component: CategoriesPage,
});

function CategoriesPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [sectionFilter, setSectionFilter] = useState<"all" | "general" | "restaurant" | "bar">("all");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<any>(null);
  const { data, isLoading } = useCategories();
  const categories = data?.results || [];

  const filteredCategories = useMemo(() => {
    return categories.filter((c: any) => {
      const matchesSearch =
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (c.category_type || "").toLowerCase().includes(searchQuery.toLowerCase());
      const matchesSection =
        sectionFilter === "all" || (c.category_type || "general") === sectionFilter;
      return matchesSearch && matchesSection;
    });
  }, [categories, searchQuery, sectionFilter]);

  const stats = {
    total: categories.length,
    restaurant: categories.filter((c: any) => c.category_type === "restaurant").length,
    bar: categories.filter((c: any) => c.category_type === "bar").length,
    retail: categories.filter((c: any) => c.category_type === "general" || !c.category_type).length,
  };

  return (
    <div className="min-h-screen bg-[#f1f5f9] p-4 sm:p-6 md:p-8 font-sans animate-in fade-in duration-300">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Executive Header */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-md border border-indigo-100">
                Inventory · Organization
              </span>
              <span className="text-xs text-slate-400 font-semibold">• Catalog Taxonomy</span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-1">
              Product Categories
            </h1>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Manage your catalog hierarchy and section classifications across Retail, Kitchen, and Bar.
            </p>
          </div>

          <button
            onClick={() => {
              setSelectedCategory(null);
              setIsFormOpen(true);
            }}
            className="h-10 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-2 shadow-2xs transition-colors cursor-pointer shrink-0"
          >
            <Plus className="size-4" />
            <span>New Category</span>
          </button>
        </div>

        {/* 4 KPI Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="relative overflow-hidden bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs flex items-center gap-4">
            <div className="size-11 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center shrink-0">
              <FolderTree className="size-5" />
            </div>
            <div>
              <div className="text-2xl font-black text-slate-900 tabular-nums">{stats.total}</div>
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                Total Categories
              </div>
            </div>
          </div>

          <div className="relative overflow-hidden bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs flex items-center gap-4">
            <div className="size-11 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0">
              <Store className="size-5" />
            </div>
            <div>
              <div className="text-2xl font-black text-slate-900 tabular-nums">{stats.retail}</div>
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                Retail Sections
              </div>
            </div>
          </div>

          <div className="relative overflow-hidden bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs flex items-center gap-4">
            <div className="size-11 rounded-2xl bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center shrink-0">
              <Utensils className="size-5" />
            </div>
            <div>
              <div className="text-2xl font-black text-slate-900 tabular-nums">{stats.restaurant}</div>
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                Kitchen Sections
              </div>
            </div>
          </div>

          <div className="relative overflow-hidden bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs flex items-center gap-4">
            <div className="size-11 rounded-2xl bg-purple-50 text-purple-600 border border-purple-100 flex items-center justify-center shrink-0">
              <Wine className="size-5" />
            </div>
            <div>
              <div className="text-2xl font-black text-slate-900 tabular-nums">{stats.bar}</div>
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                Bar Sections
              </div>
            </div>
          </div>
        </div>

        {/* Search & Section Filter Toolbar */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-3 shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search categories by name or type..."
              className="w-full h-10 pl-10 pr-4 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-medium text-slate-900 outline-none focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 transition-all placeholder:text-slate-400"
            />
          </div>

          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/80 overflow-x-auto">
            {[
              { id: "all", label: "All" },
              { id: "general", label: "Retail" },
              { id: "restaurant", label: "Kitchen" },
              { id: "bar", label: "Bar" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSectionFilter(tab.id as any)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap",
                  sectionFilter === tab.id
                    ? "bg-white text-slate-900 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Categories Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {isLoading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="animate-pulse rounded-2xl border border-slate-200 bg-white h-24" />
            ))
          ) : filteredCategories.length === 0 ? (
            <div className="col-span-full py-16 text-center bg-white border border-dashed border-slate-300 rounded-3xl">
              <FolderTree className="size-10 mx-auto mb-3 text-slate-300" />
              <p className="text-sm font-bold text-slate-700">No categories found</p>
              <p className="text-xs text-slate-400 mt-1">
                Try adjusting your search query or create a new category.
              </p>
            </div>
          ) : (
            filteredCategories.map((category: any) => {
              const type = category.category_type || "general";
              return (
                <div
                  key={category.id}
                  onClick={() => {
                    setSelectedCategory(category);
                    setIsFormOpen(true);
                  }}
                  className="group relative p-5 rounded-2xl border border-slate-200/90 bg-white hover:border-indigo-300 hover:shadow-md transition-all flex items-center gap-4 cursor-pointer shadow-2xs"
                >
                  <div
                    className={cn(
                      "size-12 rounded-2xl flex items-center justify-center shrink-0 border",
                      type === "restaurant"
                        ? "bg-amber-50 text-amber-600 border-amber-100"
                        : type === "bar"
                          ? "bg-purple-50 text-purple-600 border-purple-100"
                          : "bg-indigo-50 text-indigo-600 border-indigo-100"
                    )}
                  >
                    {type === "restaurant" ? (
                      <Utensils className="size-5" />
                    ) : type === "bar" ? (
                      <Wine className="size-5" />
                    ) : (
                      <Store className="size-5" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-bold text-sm text-slate-900 truncate group-hover:text-indigo-600 transition-colors">
                        {category.name}
                      </h3>
                      <span
                        className={cn(
                          "px-2 py-0.5 rounded-md text-[9px] font-extrabold uppercase tracking-wider border shrink-0",
                          type === "restaurant"
                            ? "bg-amber-50 text-amber-700 border-amber-200"
                            : type === "bar"
                              ? "bg-purple-50 text-purple-700 border-purple-200"
                              : "bg-slate-100 text-slate-700 border-slate-200"
                        )}
                      >
                        {type === "general" ? "Retail" : type}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-slate-500">
                      <Package className="size-3.5 text-slate-400" />
                      <span className="font-bold text-slate-700 tabular-nums">
                        {category.products_count ?? 0}
                      </span>
                      <span className="text-[11px] font-medium text-slate-400">products linked</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          onClick={(e) => e.stopPropagation()}
                          className="size-8 rounded-xl hover:bg-slate-100 text-slate-400 hover:text-slate-700 grid place-items-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                          title="Category actions"
                        >
                          <MoreHorizontal className="size-4" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        align="end"
                        className="w-44 bg-white border border-slate-200 text-slate-900 shadow-xl rounded-xl p-1"
                      >
                        <DropdownMenuItem
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedCategory(category);
                            setIsFormOpen(true);
                          }}
                          className="gap-2 focus:bg-slate-100 focus:text-slate-900 cursor-pointer text-xs font-semibold rounded-lg px-2.5 py-2"
                        >
                          <Edit3 className="size-3.5 text-indigo-600" />
                          Edit Category
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                    <ChevronRight className="size-4 text-slate-300 group-hover:text-indigo-500 group-hover:translate-x-0.5 transition-all" />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <CategoryFormSheet isOpen={isFormOpen} onOpenChange={setIsFormOpen} category={selectedCategory} />
    </div>
  );
}
