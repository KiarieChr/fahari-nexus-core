import { useState, useMemo, useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  Package,
  Search,
  Filter,
  Plus,
  Layers,
  Tag,
  Loader2,
  Image as ImageIcon,
  Utensils,
  Wine,
  ArrowRight,
  TrendingUp,
  Clock,
  FileSpreadsheet,
  Download,
  Upload,
  Zap,
  BookOpen,
  RefreshCw,
  GitBranch,
  AlertTriangle,
  LayoutGrid,
  List,
  CheckCircle2,
  AlertCircle,
  MoreHorizontal,
  ChevronRight,
  DollarSign,
  Boxes,
} from "lucide-react";
import {
  useProducts,
  useProductDetail,
  useProductBatches,
  Product,
  useExportExcel,
  useUserProfile,
  useSyncProductStock,
  useCompany,
} from "@/lib/api-hooks";
import { cn } from "@/lib/utils";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ProductFormSheet } from "@/components/inventory/ProductFormSheet";
import { BulkUploadDialog } from "@/components/inventory/BulkUploadDialog";
import { StockJournalDialog } from "@/components/inventory/StockJournalDialog";
import { CreateMainBranchDialog } from "@/components/inventory/CreateMainBranchDialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export const Route = createFileRoute("/inventory/products")({
  head: () => ({
    meta: [
      { title: "Product Catalog — Fahari Nexus" },
      { name: "description", content: "Manage your SKU catalog, pricing, and stock levels." },
    ],
  }),
  component: ProductsPage,
});

type SectionFilter = "all" | "general" | "restaurant" | "bar" | "service";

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

function ProductCardImage({
  src,
  alt,
  categoryType,
  className,
}: {
  src: string | null;
  alt: string;
  categoryType: string;
  className?: string;
}) {
  const [error, setError] = useState(false);
  const fullUrl = getFullImageUrl(src);

  useEffect(() => {
    setError(false);
  }, [src]);

  if (!fullUrl || error) {
    return (
      <div
        className={cn(
          "w-full h-full flex flex-col items-center justify-center p-3 text-slate-400 bg-slate-50 border-2 border-dashed border-slate-200 select-none",
          className
        )}
      >
        {categoryType === "restaurant" ? (
          <Utensils className="size-8 text-amber-500/40 mb-1" />
        ) : categoryType === "bar" ? (
          <Wine className="size-8 text-purple-500/40 mb-1" />
        ) : (
          <Package className="size-8 text-slate-400/50 mb-1" />
        )}
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider text-center">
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
      className={cn("w-full h-full object-cover transition-transform duration-500", className)}
      onError={() => setError(true)}
    />
  );
}

function ProductDetailsSheet({
  productId,
  isOpen,
  onOpenChange,
  setEditingProduct,
  setIsFormOpen,
  onOpenJournal,
}: {
  productId: number | null;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  setEditingProduct: (p: Product | null) => void;
  setIsFormOpen: (open: boolean) => void;
  onOpenJournal: (product: Product) => void;
}) {
  const { data: product, isLoading: isLoadingProduct } = useProductDetail(productId);
  const { data: batchesData } = useProductBatches(productId);

  const batches = useMemo(() => {
    if (!batchesData) return [];
    if (Array.isArray(batchesData)) return batchesData;
    const anyData = batchesData as any;
    return anyData.results || [];
  }, [batchesData]);

  const formatKES = (val: number) => {
    return new Intl.NumberFormat("en-KE", {
      style: "currency",
      currency: "KES",
      minimumFractionDigits: 0,
    }).format(val);
  };

  const financials = useMemo(() => {
    if (!product) return null;
    const cost = product.cost_price || 0;
    const sale = product.selling_price || 0;
    const qty = product.stock_quantity || 0;

    const totalCost = Number(cost) * Number(qty);
    const totalSale = Number(sale) * Number(qty);
    const profit = totalSale - totalCost;
    const margin = sale > 0 ? ((Number(sale) - Number(cost)) / Number(sale)) * 100 : 0;

    return { totalCost, totalSale, profit, margin };
  }, [product]);

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-2xl border-l border-slate-200 bg-white text-slate-900 p-0 overflow-hidden flex flex-col font-sans">
        <div className="sr-only">
          <SheetTitle>Product Details</SheetTitle>
          <SheetDescription>View detailed information and batch history for this product.</SheetDescription>
        </div>
        {isLoadingProduct ? (
          <div className="h-full flex items-center justify-center">
            <Loader2 className="size-8 text-indigo-600 animate-spin" />
          </div>
        ) : product ? (
          <>
            {/* Header Hero */}
            <div className="h-44 bg-slate-100 relative border-b border-slate-200 overflow-hidden">
              <ProductCardImage
                src={(product as any).image_url || product.image}
                alt={product.name}
                categoryType={product.category_type || "general"}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/30 to-transparent" />
              <div className="absolute bottom-4 left-6 right-6 text-white">
                <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/20 backdrop-blur-md uppercase tracking-wider mb-1">
                  {product.category_name || "Catalog"}
                </span>
                <h2 className="text-xl font-black text-white tracking-tight truncate">{product.name}</h2>
                <div className="flex items-center gap-3 text-xs text-slate-300 font-semibold mt-0.5">
                  <span>SKU: {product.sku || "N/A"}</span>
                  <span>•</span>
                  <span>{product.category_type || "Retail"}</span>
                </div>
              </div>
            </div>

            <ScrollArea className="flex-1 px-6 py-6">
              <div className="space-y-6">
                {/* Primary Metrics Grid */}
                <div className="grid grid-cols-2 gap-3.5">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                      Current Stock
                    </span>
                    <div className="text-2xl font-black text-slate-900 tabular-nums">
                      {product.product_type === "menu_item"
                        ? `${product.portions_available ?? 0} portions`
                        : `${product.stock_quantity ?? 0} units`}
                    </div>
                  </div>
                  <div className="p-4 rounded-2xl bg-indigo-50/50 border border-indigo-100">
                    <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider block mb-1">
                      Selling Price
                    </span>
                    <div className="text-2xl font-black text-indigo-950 tabular-nums">
                      {formatKES(product.selling_price)}
                    </div>
                  </div>
                </div>

                {/* Financial Margins */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-2">
                    <TrendingUp className="size-3.5 text-indigo-600" />
                    Financial Breakdown
                  </h3>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-400 block text-[11px] font-medium">Unit Purchase Cost</span>
                      <span className="font-bold text-slate-800">{formatKES(product.cost_price)}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px] font-medium">Gross Profit Margin</span>
                      <span className="font-bold text-emerald-600">{financials?.margin.toFixed(1)}%</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px] font-medium">Expected Valuation</span>
                      <span className="font-bold text-slate-800">{formatKES(financials?.totalSale || 0)}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px] font-medium">Projected Gross Gain</span>
                      <span className="font-bold text-emerald-600">{formatKES(financials?.profit || 0)}</span>
                    </div>
                  </div>
                </div>

                {/* Batch & Expiry Tracking */}
                <div className="space-y-3">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-2">
                    <Clock className="size-3.5 text-indigo-600" />
                    Batches & Expiry (FEFO)
                  </h3>

                  {batches.length > 0 ? (
                    <div className="rounded-xl border border-slate-200 overflow-hidden">
                      <Table className="text-xs">
                        <TableHeader className="bg-slate-50 text-[10px] font-bold uppercase text-slate-500">
                          <TableRow>
                            <TableHead>Batch #</TableHead>
                            <TableHead>Expiry</TableHead>
                            <TableHead className="text-right">Qty</TableHead>
                            <TableHead className="text-right">Status</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {batches.map((batch: any) => (
                            <TableRow key={batch.id}>
                              <TableCell className="font-bold">{batch.batch_number}</TableCell>
                              <TableCell>
                                {batch.expiry_date ? (
                                  <span
                                    className={cn(
                                      "font-semibold",
                                      (batch.days_to_expiry || 0) <= 7
                                        ? "text-rose-600"
                                        : (batch.days_to_expiry || 0) <= 30
                                        ? "text-amber-600"
                                        : "text-slate-600"
                                    )}
                                  >
                                    {batch.expiry_date}
                                  </span>
                                ) : (
                                  <span className="text-slate-400">No Expiry</span>
                                )}
                              </TableCell>
                              <TableCell className="text-right font-black tabular-nums">
                                {batch.available_quantity}
                              </TableCell>
                              <TableCell className="text-right">
                                <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                                  {batch.quality_status || "Approved"}
                                </span>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  ) : (
                    <div className="p-6 text-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 text-slate-400 text-xs">
                      No active batches tracked for this SKU
                    </div>
                  )}
                </div>

                {/* Recipe Link if Menu Item */}
                {product.product_type === "menu_item" && (
                  <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200/80 flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                        <Utensils className="size-3.5 text-amber-600" />
                        Restaurant Kitchen Recipe
                      </h4>
                      <p className="text-[11px] text-amber-700 mt-0.5">
                        Manage ingredient BOM and calculate portion availability.
                      </p>
                    </div>
                    <Link
                      to="/inventory/recipes"
                      className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs transition-colors flex items-center gap-1"
                    >
                      <span>Recipe</span>
                      <ArrowRight className="size-3" />
                    </Link>
                  </div>
                )}
              </div>
            </ScrollArea>

            {/* Bottom Actions */}
            <div className="p-4 border-t border-slate-200 bg-slate-50 flex gap-3">
              <button
                onClick={() => onOpenJournal(product)}
                className="flex-1 h-11 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-100 transition-colors flex items-center justify-center gap-2 shadow-2xs"
              >
                <BookOpen className="size-3.5 text-slate-500" />
                Stock Journal
              </button>
              <button
                onClick={() => {
                  setEditingProduct(product);
                  setIsFormOpen(true);
                }}
                className="flex-1 h-11 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-slate-800 transition-colors flex items-center justify-center gap-2 shadow-2xs"
              >
                Update SKU
                <ArrowRight className="size-3.5" />
              </button>
            </div>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

function ProductsPage() {
  const [activeSection, setActiveSection] = useState<SectionFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewType, setViewType] = useState<"grid" | "list">("grid");
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isBulkUploadOpen, setIsBulkUploadOpen] = useState(false);
  const [isJournalOpen, setIsJournalOpen] = useState(false);
  const [journalProduct, setJournalProduct] = useState<Product | null>(null);
  const [isBranchDialogOpen, setIsBranchDialogOpen] = useState(false);

  const { data, isLoading } = useProducts();
  const { data: company } = useCompany();
  const exportExcel = useExportExcel();
  const syncStock = useSyncProductStock();
  const { data: profile } = useUserProfile();
  const isSuperuser = (profile as any)?.is_superuser === true;

  const sections = useMemo(() => {
    const list: { value: SectionFilter; label: string }[] = [{ value: "all", label: "All Catalog" }];
    if (!company) {
      return [
        { value: "all", label: "All Catalog" },
        { value: "general", label: "Retail Shop" },
        { value: "restaurant", label: "Kitchen / Food" },
        { value: "bar", label: "Bar & Drinks" },
        { value: "service", label: "Services" },
      ] as const;
    }
    if (company.enable_retail_mode || company.enable_wholesale_mode) {
      list.push({ value: "general", label: "Retail Shop" });
    }
    if (company.enable_restaurant_mode) {
      list.push({ value: "restaurant", label: "Kitchen / Food" });
    }
    if (company.enable_bar_mode) {
      list.push({ value: "bar", label: "Bar & Drinks" });
    }
    if (company.enable_retail_mode || company.enable_wholesale_mode) {
      list.push({ value: "service", label: "Services" });
    }
    return list;
  }, [company]);

  const openJournal = (product: Product) => {
    setJournalProduct(product);
    setIsJournalOpen(true);
    setIsDetailsOpen(false);
  };

  const products = useMemo(() => {
    if (!data) return [];
    if (Array.isArray(data)) return data;
    return data.results || [];
  }, [data]);

  const modeFilteredProducts = useMemo(() => {
    return (products || []).filter((p: any) => {
      if (!p) return false;
      const categoryType = (p.category_type as string | null) || "general";
      if (!company) return true;

      const hasRetail = Boolean(company.enable_retail_mode || company.enable_wholesale_mode);
      const hasRestaurant = Boolean(company.enable_restaurant_mode);
      const hasBar = Boolean(company.enable_bar_mode);
      const hasFoodBev = hasRestaurant || hasBar;

      const isPreparedOrIngredient =
        p.product_type === "raw_material" ||
        p.product_type === "menu_item" ||
        categoryType === "restaurant" ||
        categoryType === "bar";

      if (hasFoodBev && !hasRetail) {
        if (!isPreparedOrIngredient) return false;
        if (!hasRestaurant && categoryType === "restaurant") return false;
        if (!hasBar && categoryType === "bar") return false;
        return true;
      }

      if (hasRetail && !hasFoodBev) {
        return !isPreparedOrIngredient;
      }

      if (!hasRestaurant && (categoryType === "restaurant" || (p.product_type === "menu_item" && categoryType !== "bar"))) {
        return false;
      }
      if (!hasBar && categoryType === "bar") return false;
      return true;
    });
  }, [products, company]);

  const filteredProducts = useMemo(() => {
    return modeFilteredProducts.filter((p: any) => {
      const name = (p.name || "").toLowerCase();
      const sku = (p.sku || "").toLowerCase();
      const cat = (p.category_name || "").toLowerCase();
      const search = (searchQuery || "").toLowerCase();

      const matchesSearch = name.includes(search) || sku.includes(search) || cat.includes(search);
      const categoryType = (p.category_type as string | null) || "general";

      const matchesSection =
        activeSection === "all" ||
        (activeSection === "service"
          ? p.product_type === "service"
          : categoryType === activeSection && p.product_type !== "service");

      return matchesSearch && matchesSection;
    });
  }, [modeFilteredProducts, searchQuery, activeSection]);

  const stats = useMemo(() => {
    const list = modeFilteredProducts || [];
    const lowStockCount = list.filter((p: any) => {
      if (p.product_type === "service") return false;
      if (p.product_type === "menu_item") return (p.portions_available ?? 0) < 5;
      return (p.stock_quantity ?? 0) <= 5;
    }).length;

    const zeroPortionCount = list.filter(
      (p: any) => p.product_type === "menu_item" && (p.portions_available ?? 0) <= 0
    ).length;

    return {
      total: list.length,
      valuation: list.reduce((acc, p) => {
        const price = Number(p.selling_price) || 0;
        const qty = Number(p.stock_quantity) || 0;
        return acc + price * qty;
      }, 0),
      lowStock: lowStockCount,
      zeroPortions: zeroPortionCount,
      menuItems: list.filter(
        (p: any) => p.category_type === "restaurant" || p.product_type === "menu_item"
      ).length,
    };
  }, [modeFilteredProducts]);

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 bg-[#f1f5f9] min-h-screen font-sans">
      {/* Executive Header */}
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Product Catalog & Inventory
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live Stock Sync
            </span>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1">
            Maintain master SKU catalog, ingredient portions, and warehouse valuation across all channels.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition-all flex items-center gap-2 text-xs font-bold shadow-2xs cursor-pointer">
                <FileSpreadsheet className="size-3.5 text-slate-500" />
                <span>Bulk Actions</span>
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52 bg-white border border-slate-200 text-slate-800 rounded-xl shadow-lg p-1">
              <DropdownMenuItem
                onClick={() => setIsBulkUploadOpen(true)}
                className="gap-2 text-xs font-semibold py-2 px-3 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <Upload className="size-3.5 text-slate-500" />
                Bulk Import Excel
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => exportExcel.mutate()}
                disabled={exportExcel.isPending}
                className="gap-2 text-xs font-semibold py-2 px-3 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                {exportExcel.isPending ? (
                  <Loader2 className="size-3.5 animate-spin text-slate-500" />
                ) : (
                  <Download className="size-3.5 text-slate-500" />
                )}
                Export Catalog CSV
              </DropdownMenuItem>
              {isSuperuser && (
                <>
                  <div className="my-1 h-px bg-slate-100" />
                  <DropdownMenuItem
                    onClick={() => {
                      syncStock.mutate(company?.id, {
                        onSuccess: (res) => toast.success(`Stock synced: ${res.updated} products updated.`),
                        onError: () => toast.error("Stock sync failed."),
                      });
                    }}
                    disabled={syncStock.isPending}
                    className="gap-2 text-xs font-semibold py-2 px-3 rounded-lg text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                  >
                    <RefreshCw className="size-3.5" />
                    Sync Stock Quantities
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setIsBranchDialogOpen(true)}
                    className="gap-2 text-xs font-semibold py-2 px-3 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <GitBranch className="size-3.5" />
                    Branch Operations
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          <button
            onClick={() => {
              setEditingProduct(null);
              setIsFormOpen(true);
            }}
            className="h-10 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white transition-all flex items-center gap-2 text-xs font-bold shadow-2xs cursor-pointer"
          >
            <Plus className="size-3.5" />
            <span>New Product SKU</span>
          </button>
        </div>
      </div>

      {/* Modern Operations KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Catalog Total
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-xl font-black text-slate-900">{stats.total}</span>
            <span className="text-xs font-semibold text-slate-400">SKUs</span>
          </div>
          <span className="text-[11px] font-medium text-slate-500 mt-1.5 flex items-center gap-1">
            <Boxes className="size-3 text-slate-400" /> Across all branches
          </span>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Catalog Valuation
          </span>
          <div className="mt-1">
            <span className="text-xl font-black text-slate-900 tabular-nums">
              KES {stats.valuation.toLocaleString()}
            </span>
          </div>
          <span className="text-[11px] font-medium text-emerald-600 mt-1.5 flex items-center gap-1">
            <TrendingUp className="size-3" /> Retail valuation value
          </span>
        </div>

        <div
          className={cn(
            "bg-white border rounded-2xl p-4 shadow-2xs",
            stats.lowStock > 0 ? "border-amber-300 bg-amber-50/20" : "border-slate-200/90"
          )}
        >
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Low Stock Alerts
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span
              className={cn(
                "text-xl font-black",
                stats.lowStock > 0 ? "text-amber-600" : "text-slate-900"
              )}
            >
              {stats.lowStock}
            </span>
            <span className="text-xs font-semibold text-slate-400">Items ≤ 5</span>
          </div>
          <span
            className={cn(
              "text-[11px] font-medium mt-1.5 flex items-center gap-1",
              stats.lowStock > 0 ? "text-amber-700 font-bold" : "text-slate-400"
            )}
          >
            <AlertTriangle className="size-3 text-amber-500" /> Needs reorder attention
          </span>
        </div>

        <div
          className={cn(
            "bg-white border rounded-2xl p-4 shadow-2xs",
            stats.zeroPortions > 0 ? "border-rose-300 bg-rose-50/20" : "border-slate-200/90"
          )}
        >
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Kitchen Menu Items
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-xl font-black text-slate-900">{stats.menuItems}</span>
            {stats.zeroPortions > 0 && (
              <span className="text-xs font-bold text-rose-600 bg-rose-100 px-1.5 py-0.2 rounded">
                {stats.zeroPortions} Depleted
              </span>
            )}
          </div>
          <span className="text-[11px] font-medium text-slate-500 mt-1.5 flex items-center gap-1">
            <Utensils className="size-3 text-slate-400" /> Restaurant recipes
          </span>
        </div>
      </div>

      {/* Channel Filters, Search & View Switcher */}
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Channel Ribbon */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
          {sections.map((s) => {
            const isActive = activeSection === s.value;
            return (
              <button
                key={s.value}
                onClick={() => setActiveSection(s.value)}
                className={cn(
                  "px-4 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer shadow-2xs",
                  isActive
                    ? "bg-slate-900 text-white shadow-sm"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                )}
              >
                {s.label}
              </button>
            );
          })}
        </div>

        {/* Search & Layout Toggles */}
        <div className="flex items-center gap-2.5">
          <div className="relative group flex-1 sm:w-72">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400 group-focus-within:text-indigo-600 transition-colors" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search SKU, barcode, name..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 outline-none focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 transition-all shadow-2xs"
            />
          </div>

          <div className="flex bg-slate-100 border border-slate-200 rounded-xl p-0.5 shadow-2xs shrink-0">
            <button
              onClick={() => setViewType("grid")}
              className={cn(
                "p-1.5 rounded-lg transition-all cursor-pointer",
                viewType === "grid" ? "bg-white text-slate-900 shadow-2xs font-bold" : "text-slate-400 hover:text-slate-700"
              )}
              title="Grid View"
            >
              <LayoutGrid className="size-4" />
            </button>
            <button
              onClick={() => setViewType("list")}
              className={cn(
                "p-1.5 rounded-lg transition-all cursor-pointer",
                viewType === "list" ? "bg-white text-slate-900 shadow-2xs font-bold" : "text-slate-400 hover:text-slate-700"
              )}
              title="Table View"
            >
              <List className="size-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Catalog Render: Grid or Table */}
      {viewType === "grid" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {isLoading ? (
            Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="animate-pulse rounded-3xl border border-slate-200 bg-white h-[310px]"
              />
            ))
          ) : filteredProducts.length === 0 ? (
            <div className="col-span-full py-20 text-center border-2 border-dashed border-slate-200 bg-white rounded-3xl">
              <Package className="size-12 mx-auto mb-3 text-slate-300" />
              <p className="text-sm font-bold text-slate-700">No products found</p>
              <p className="text-xs text-slate-400 mt-1">
                Try adjusting your search query or channel filter.
              </p>
            </div>
          ) : (
            filteredProducts.map((product: any) => {
              const isService = product.product_type === "service";
              const isMenuItem = product.product_type === "menu_item";
              const portionCount = product.portions_available ?? 0;
              const stockCount = product.stock_quantity ?? 0;

              return (
                <div
                  key={product.id}
                  onClick={() => {
                    setSelectedProductId(product.id);
                    setIsDetailsOpen(true);
                  }}
                  className="group relative rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white overflow-hidden hover:border-indigo-400 hover:shadow-lg transition-all cursor-pointer shadow-2xs flex flex-col justify-between"
                >
                  <div className="aspect-[4/3] bg-slate-50 relative overflow-hidden border-b border-slate-100">
                    <ProductCardImage
                      src={product.image_url || product.image}
                      alt={product.name}
                      categoryType={product.category_type}
                    />

                    {/* Channel Chip */}
                    <div className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-[10px] font-bold backdrop-blur-md shadow-xs flex items-center gap-1 bg-slate-900/80 text-white">
                      {isService ? (
                        <>
                          <Zap className="size-2.5 text-sky-400" />
                          <span>Service</span>
                        </>
                      ) : product.category_type === "restaurant" || isMenuItem ? (
                        <>
                          <Utensils className="size-2.5 text-amber-400" />
                          <span>Kitchen</span>
                        </>
                      ) : product.category_type === "bar" ? (
                        <>
                          <Wine className="size-2.5 text-purple-400" />
                          <span>Bar</span>
                        </>
                      ) : (
                        <span>Retail</span>
                      )}
                    </div>

                    {/* Stock Pill */}
                    <div className="absolute top-3 right-3">
                      {isService ? (
                        <span className="px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 text-[10px] font-bold">
                          Unlimited
                        </span>
                      ) : isMenuItem ? (
                        portionCount <= 0 ? (
                          <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black shadow-xs">
                            0 portions
                          </span>
                        ) : portionCount < 5 ? (
                          <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold shadow-xs">
                            {portionCount} portions left
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                            {portionCount} portions
                          </span>
                        )
                      ) : stockCount <= 0 ? (
                        <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black shadow-xs">
                          Out of stock
                        </span>
                      ) : stockCount <= 5 ? (
                        <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-300 text-[10px] font-bold">
                          {stockCount} left (Low)
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                          {stockCount} in stock
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm truncate group-hover:text-indigo-600 transition-colors">
                        {product.name}
                      </h3>
                      <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-400 font-medium">
                        <span className="font-mono text-slate-500">{product.sku || "NO-SKU"}</span>
                        <span>•</span>
                        <span className="truncate">{product.category_name || "General"}</span>
                      </div>
                    </div>

                    <div className="flex items-end justify-between mt-4 pt-3 border-t border-slate-100">
                      <div>
                        <span className="text-[9px] uppercase tracking-wider text-slate-400 font-bold block">
                          Selling Price
                        </span>
                        <span className="text-base font-black text-slate-900 tabular-nums">
                          KES {Number(product.selling_price || 0).toLocaleString()}
                        </span>
                      </div>
                      <span className="text-xs font-bold text-indigo-600 group-hover:translate-x-0.5 transition-transform flex items-center gap-1">
                        <span>Details</span>
                        <ArrowRight className="size-3" />
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        /* List / Table View */
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-4 sm:px-6">Product & SKU</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Channel</th>
                  <th className="py-3.5 px-4 text-right">Selling Price</th>
                  <th className="py-3.5 px-4 text-right">Cost Price</th>
                  <th className="py-3.5 px-4">Stock / Portions</th>
                  <th className="py-3.5 px-4 sm:px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto" />
                    </td>
                  </tr>
                ) : filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      No products found matching criteria.
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((product: any) => {
                    const isService = product.product_type === "service";
                    const isMenuItem = product.product_type === "menu_item";
                    const portionCount = product.portions_available ?? 0;
                    const stockCount = product.stock_quantity ?? 0;

                    return (
                      <tr
                        key={product.id}
                        onClick={() => {
                          setSelectedProductId(product.id);
                          setIsDetailsOpen(true);
                        }}
                        className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                      >
                        <td className="py-3.5 px-4 sm:px-6 font-bold text-slate-900">
                          <div className="flex items-center gap-3">
                            <div className="size-10 rounded-xl overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                              <ProductCardImage
                                src={product.image_url || product.image}
                                alt={product.name}
                                categoryType={product.category_type}
                              />
                            </div>
                            <div className="min-w-0">
                              <span className="block truncate group-hover:text-indigo-600 transition-colors">
                                {product.name}
                              </span>
                              <span className="block text-[10px] font-mono text-slate-400">
                                {product.sku || "NO-SKU"}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-500 font-medium">
                          {product.category_name || "General"}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={cn(
                              "inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold",
                              product.category_type === "restaurant" || isMenuItem
                                ? "bg-amber-50 text-amber-800 border border-amber-200"
                                : product.category_type === "bar"
                                ? "bg-purple-50 text-purple-800 border border-purple-200"
                                : isService
                                ? "bg-sky-50 text-sky-800 border border-sky-200"
                                : "bg-slate-100 text-slate-700 border border-slate-200"
                            )}
                          >
                            {isService
                              ? "Service"
                              : product.category_type === "restaurant" || isMenuItem
                              ? "Kitchen"
                              : product.category_type === "bar"
                              ? "Bar"
                              : "Retail"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-black tabular-nums text-slate-900">
                          KES {Number(product.selling_price || 0).toLocaleString()}
                        </td>
                        <td className="py-3.5 px-4 text-right tabular-nums text-slate-500">
                          KES {Number(product.cost_price || 0).toLocaleString()}
                        </td>
                        <td className="py-3.5 px-4">
                          {isService ? (
                            <span className="text-sky-600 font-bold text-[11px]">Unlimited</span>
                          ) : isMenuItem ? (
                            <span
                              className={cn(
                                "inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border",
                                portionCount <= 0
                                  ? "bg-rose-50 text-rose-700 border-rose-200"
                                  : portionCount < 5
                                  ? "bg-amber-50 text-amber-700 border-amber-200"
                                  : "bg-emerald-50 text-emerald-700 border-emerald-200"
                              )}
                            >
                              {portionCount} portions
                            </span>
                          ) : (
                            <span
                              className={cn(
                                "inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border",
                                stockCount <= 0
                                  ? "bg-rose-50 text-rose-700 border-rose-200"
                                  : stockCount <= 5
                                  ? "bg-amber-50 text-amber-700 border-amber-200"
                                  : "bg-emerald-50 text-emerald-700 border-emerald-200"
                              )}
                            >
                              {stockCount} in stock
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 sm:px-6 text-right">
                          <button className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 group-hover:text-indigo-800 bg-indigo-50 group-hover:bg-indigo-100 px-3 py-1 rounded-xl transition-all">
                            <span>Details</span>
                            <ArrowRight className="size-3" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Slide-over Drawers and Modals */}
      <ProductDetailsSheet
        productId={selectedProductId}
        isOpen={isDetailsOpen}
        onOpenChange={setIsDetailsOpen}
        setEditingProduct={setEditingProduct}
        setIsFormOpen={setIsFormOpen}
        onOpenJournal={openJournal}
      />

      <ProductFormSheet isOpen={isFormOpen} onOpenChange={setIsFormOpen} product={editingProduct} />

      <BulkUploadDialog isOpen={isBulkUploadOpen} onOpenChange={setIsBulkUploadOpen} />

      <StockJournalDialog
        productId={journalProduct?.id ?? null}
        productName={journalProduct?.name}
        productSku={journalProduct?.sku}
        isOpen={isJournalOpen}
        onOpenChange={setIsJournalOpen}
      />

      <CreateMainBranchDialog
        isOpen={isBranchDialogOpen}
        onOpenChange={setIsBranchDialogOpen}
      />
    </div>
  );
}
