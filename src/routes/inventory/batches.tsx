import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Package,
  Search,
  Filter,
  Calendar,
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
  TrendingDown,
  ChevronRight,
  ArrowRight,
  MoreVertical,
  History,
  ShieldCheck,
  Zap,
  Bell,
  Trash2,
  Clock,
  Layers,
  Sparkles,
} from "lucide-react";
import {
  useBatches,
  useBatchAnalytics,
  useApproveBatch,
  useRejectBatch,
  useDisposeBatch,
  useProductStocks,
} from "@/lib/api-hooks";
import { useLedgers } from "@/lib/api-financials";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export const Route = createFileRoute("/inventory/batches")({
  component: BatchControlCenter,
});

function BatchControlCenter() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [disposingBatch, setDisposingBatch] = useState<any>(null);
  const [disposalQuantities, setDisposalQuantities] = useState<Record<number, string>>({});
  const [expenseAccount, setExpenseAccount] = useState<string>("");
  const disposeBatch = useDisposeBatch();
  const { data: ledgersData } = useLedgers();
  const ledgers = Array.isArray(ledgersData) ? ledgersData : ledgersData?.results || [];

  const { data: stocksData } = useProductStocks({ batch: disposingBatch?.id, is_active: true });
  const stocks = Array.isArray(stocksData) ? stocksData : stocksData?.results || [];
  const { data: batchesData, isLoading: batchesLoading } = useBatches({
    page,
    quality_status: statusFilter !== "ALL" ? statusFilter : undefined,
    search: search || undefined,
  });
  const { data: analyticsData, isLoading: analyticsLoading } = useBatchAnalytics();
  const approveBatch = useApproveBatch();
  const rejectBatch = useRejectBatch();

  const batches = useMemo(() => {
    if (!batchesData) return [];
    if (Array.isArray(batchesData)) return batchesData;
    return batchesData.results || [];
  }, [batchesData]);

  const totalPages = batchesData?.count ? Math.ceil(batchesData.count / 10) : 1;
  const analytics = analyticsData || { summary: {}, alerts: [] };
  const filteredBatches = batches;

  const getStatusColor = (status: string) => {
    switch (status?.toUpperCase()) {
      case "APPROVED":
        return "text-emerald-700 bg-emerald-50 border-emerald-200";
      case "PENDING":
        return "text-amber-800 bg-amber-50 border-amber-200";
      case "REJECTED":
        return "text-rose-700 bg-rose-50 border-rose-200";
      default:
        return "text-slate-700 bg-slate-100 border-slate-200";
    }
  };

  const getExpiryLabel = (batch: any) => {
    const dateStr = batch.expiry_date;
    if (!dateStr)
      return {
        label: "No Expiry",
        color: "text-slate-500 bg-slate-100",
        barColor: "bg-slate-300",
        progress: 0,
      };

    const expiryDate = new Date(dateStr);
    const today = new Date();
    const diffDays = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    const shelfLife = batch.shelf_life_days || 0;
    const warningDays = shelfLife > 0 ? Math.max(1, Math.floor(shelfLife * 0.2)) : 30;
    const criticalDays = shelfLife > 0 ? Math.max(1, Math.floor(shelfLife * 0.05)) : 7;

    let progress = 0;
    if (shelfLife > 0) {
      progress = Math.max(0, Math.min(100, (diffDays / shelfLife) * 100));
    } else {
      if (diffDays > warningDays) progress = 100;
      else if (diffDays > 0) progress = Math.max(10, (diffDays / warningDays) * 50);
      else progress = 0;
    }

    if (diffDays < 0)
      return {
        label: "Expired",
        color: "text-rose-700 bg-rose-100 font-black",
        barColor: "bg-rose-500",
        progress,
      };
    if (diffDays <= criticalDays)
      return {
        label: `${diffDays} Days Left`,
        color: "text-rose-700 bg-rose-50 font-bold border border-rose-200",
        barColor: "bg-rose-500",
        progress,
      };
    if (diffDays <= warningDays)
      return {
        label: `${diffDays} Days Left`,
        color: "text-amber-800 bg-amber-50 font-bold border border-amber-200",
        barColor: "bg-amber-500",
        progress,
      };

    return {
      label: `${diffDays} Days`,
      color: "text-emerald-700 bg-emerald-50 border border-emerald-200",
      barColor: "bg-emerald-500",
      progress,
    };
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 bg-[#f1f5f9] min-h-screen font-sans">
      {/* Header Area */}
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Batch Control & FEFO Quality Engine
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live Expiry Sync
            </span>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1">
            First-Expired First-Out (FEFO) shelf-life monitoring, quality approvals, and batch disposal.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            className="h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-2 shadow-2xs cursor-pointer"
          >
            <History className="size-3.5 text-slate-500" />
            <span>Movement Logs</span>
          </Button>
        </div>
      </div>

      {/* Analytics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Total Active Batches
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-xl font-black text-slate-900">
              {analyticsLoading ? "..." : (analytics.summary?.total_alerts || 0) + batches.length}
            </span>
            <span className="text-xs font-semibold text-slate-400">Lots</span>
          </div>
          <span className="text-[11px] font-medium text-slate-500 mt-1.5 flex items-center gap-1">
            <Package className="size-3 text-slate-400" /> Active across branches
          </span>
        </div>

        <div
          className={cn(
            "bg-white border rounded-2xl p-4 shadow-2xs",
            (analytics.summary?.expired_count || 0) > 0 ? "border-rose-300 bg-rose-50/20" : "border-slate-200/90"
          )}
        >
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Expired Lots
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span
              className={cn(
                "text-xl font-black",
                (analytics.summary?.expired_count || 0) > 0 ? "text-rose-600" : "text-slate-900"
              )}
            >
              {analyticsLoading ? "..." : analytics.summary?.expired_count || 0}
            </span>
            <span className="text-xs font-semibold text-slate-400">Action Required</span>
          </div>
          <span
            className={cn(
              "text-[11px] font-medium mt-1.5 flex items-center gap-1",
              (analytics.summary?.expired_count || 0) > 0 ? "text-rose-700 font-bold" : "text-slate-400"
            )}
          >
            <ShieldAlert className="size-3 text-rose-500" /> Immediate disposal needed
          </span>
        </div>

        <div
          className={cn(
            "bg-white border rounded-2xl p-4 shadow-2xs",
            (analytics.summary?.near_expiry_count || 0) > 0 ? "border-amber-300 bg-amber-50/20" : "border-slate-200/90"
          )}
        >
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Near Expiry (&lt; 30D)
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span
              className={cn(
                "text-xl font-black",
                (analytics.summary?.near_expiry_count || 0) > 0 ? "text-amber-600" : "text-slate-900"
              )}
            >
              {analyticsLoading ? "..." : analytics.summary?.near_expiry_count || 0}
            </span>
            <span className="text-xs font-semibold text-slate-400">Batches</span>
          </div>
          <span
            className={cn(
              "text-[11px] font-medium mt-1.5 flex items-center gap-1",
              (analytics.summary?.near_expiry_count || 0) > 0 ? "text-amber-700 font-bold" : "text-slate-400"
            )}
          >
            <AlertTriangle className="size-3 text-amber-500" /> Clearance priority
          </span>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Low Stock Depletion
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-xl font-black text-slate-900">
              {analyticsLoading ? "..." : analytics.summary?.low_stock_count || 0}
            </span>
            <span className="text-xs font-semibold text-slate-400">Batches</span>
          </div>
          <span className="text-[11px] font-medium text-slate-500 mt-1.5 flex items-center gap-1">
            <TrendingDown className="size-3 text-slate-400" /> Critically low quantities
          </span>
        </div>
      </div>

      {/* Main Content Layout: Table + Live Alerts Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Batch Table */}
        <div className="lg:col-span-2 space-y-4">
          {/* Filter Bar */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-3 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative flex-1 w-full sm:max-w-xs">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
              <input
                placeholder="Search Batch ID, Product, or SKU..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 outline-none focus:bg-white focus:border-indigo-500 transition-all"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200/80">
                {(["ALL", "APPROVED", "PENDING", "REJECTED"] as const).map((s) => (
                  <button
                    key={s}
                    onClick={() => {
                      setStatusFilter(s);
                      setPage(1);
                    }}
                    className={cn(
                      "px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer",
                      statusFilter === s ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-800"
                    )}
                  >
                    {s === "ALL" ? "All" : s}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Table Container */}
          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3.5 px-4 sm:px-6">Batch Reference</th>
                    <th className="py-3.5 px-4">Product SKU</th>
                    <th className="py-3.5 px-4">Expiry Health (FEFO)</th>
                    <th className="py-3.5 px-4">QC Status</th>
                    <th className="py-3.5 px-4 sm:px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {batchesLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <tr key={i}>
                        <td colSpan={5} className="py-6 px-6">
                          <div className="animate-pulse h-6 bg-slate-100 rounded-lg w-full" />
                        </td>
                      </tr>
                    ))
                  ) : filteredBatches.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-16 text-center text-slate-400">
                        <Package className="size-8 mx-auto mb-2 opacity-30" />
                        <span>No batch records matching criteria</span>
                      </td>
                    </tr>
                  ) : (
                    filteredBatches.map((batch: any) => {
                      const expiry = getExpiryLabel(batch);
                      return (
                        <tr key={batch.id} className="hover:bg-slate-50/80 transition-colors group">
                          <td className="py-3.5 px-4 sm:px-6">
                            <div>
                              <span className="font-mono text-indigo-600 font-bold text-xs block">
                                {batch.batch_number}
                              </span>
                              <span className="text-[10px] text-slate-400">
                                MFG: {batch.manufacturing_date || "N/A"}
                              </span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div>
                              <span className="font-bold text-slate-800 text-xs block truncate max-w-[180px]">
                                {batch.product_name}
                              </span>
                              <span className="text-[10px] font-mono text-slate-400">{batch.sku}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="space-y-1">
                              <span
                                className={cn(
                                  "inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold",
                                  expiry.color
                                )}
                              >
                                {expiry.label}
                              </span>
                              <div className="w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                <div
                                  className={cn("h-full transition-all duration-700", expiry.barColor)}
                                  style={{ width: `${expiry.progress}%` }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className={cn(
                                "inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-bold border",
                                getStatusColor(batch.quality_status)
                              )}
                            >
                              {batch.quality_status || "PENDING"}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 sm:px-6 text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <button className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition-colors cursor-pointer">
                                  <MoreVertical className="size-4" />
                                </button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="bg-white border border-slate-200 text-slate-800 rounded-xl shadow-lg p-1 w-44">
                                <DropdownMenuItem
                                  onClick={() =>
                                    approveBatch.mutate(batch.id, {
                                      onSuccess: () => toast.success("Batch approved successfully!"),
                                    })
                                  }
                                  className="text-xs font-semibold py-2 px-3 rounded-lg hover:bg-slate-100 text-emerald-600 gap-2 cursor-pointer"
                                >
                                  <ShieldCheck className="size-3.5" /> Approve Batch
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() =>
                                    rejectBatch.mutate(batch.id, {
                                      onSuccess: () => toast.success("Batch flagged successfully!"),
                                    })
                                  }
                                  className="text-xs font-semibold py-2 px-3 rounded-lg hover:bg-slate-100 text-amber-600 gap-2 cursor-pointer"
                                >
                                  <ShieldAlert className="size-3.5" /> Flag Issue
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => setDisposingBatch(batch)}
                                  className="text-xs font-semibold py-2 px-3 rounded-lg hover:bg-rose-50 text-rose-600 gap-2 cursor-pointer"
                                >
                                  <Trash2 className="size-3.5" /> Dispose Expired
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-500">
                  Page <span className="text-slate-900 font-bold">{page}</span> of{" "}
                  <span className="text-slate-900 font-bold">{totalPages}</span>
                </span>
                <div className="flex gap-2">
                  <button
                    disabled={page === 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs"
                  >
                    Previous
                  </button>
                  <button
                    disabled={page === totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed shadow-2xs"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Live Alerts Sidebar */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-900 flex items-center gap-2">
                <Bell className="size-3.5 text-indigo-600 animate-pulse" />
                Live Expiry Engine
              </h3>
              <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                Telemetry
              </span>
            </div>

            <ScrollArea className="h-[460px] pr-2 pt-2">
              <div className="divide-y divide-slate-100">
                {analytics.alerts.length === 0 ? (
                  <div className="py-16 text-center space-y-2">
                    <CheckCircle2 className="size-8 text-emerald-500 mx-auto" />
                    <p className="text-xs font-bold text-slate-700">No Critical Threats</p>
                    <p className="text-[11px] text-slate-400">All inventory batches are within healthy shelf-life.</p>
                  </div>
                ) : (
                  analytics.alerts.map((alert: any, i: number) => (
                    <div key={i} className="py-3 hover:bg-slate-50 transition-colors group cursor-pointer">
                      <div className="flex items-start gap-2.5">
                        <div
                          className={cn(
                            "size-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5",
                            alert.type === "expired"
                              ? "bg-rose-50 text-rose-600"
                              : alert.type === "near_expiry"
                              ? "bg-amber-50 text-amber-600"
                              : "bg-slate-100 text-slate-600"
                          )}
                        >
                          {alert.type === "expired" ? (
                            <ShieldAlert className="size-3.5" />
                          ) : alert.type === "near_expiry" ? (
                            <AlertTriangle className="size-3.5" />
                          ) : (
                            <TrendingDown className="size-3.5" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-800 leading-snug group-hover:text-indigo-600 transition-colors">
                            {alert.message}
                          </p>
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 mt-0.5">
                            <span className="font-semibold text-slate-600 truncate">{alert.product}</span>
                            <span>•</span>
                            <span className="font-mono">{alert.batch || alert.branch}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>
          </div>
        </div>
      </div>

      {/* Disposal Dialog */}
      <Dialog open={!!disposingBatch} onOpenChange={(open) => !open && setDisposingBatch(null)}>
        <DialogContent className="sm:max-w-md bg-white text-slate-900 border border-slate-200 rounded-3xl p-6 font-sans">
          <DialogHeader>
            <DialogTitle className="text-lg font-black text-slate-900 flex items-center gap-2">
              <Trash2 className="size-5 text-rose-500" />
              Batch Disposal &amp; GL Write-Off
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Record disposal of spoiled or expired stock for Batch {disposingBatch?.batch_number}.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div>
              <Label className="text-xs font-bold text-slate-700">Expense / Shrinkage Account</Label>
              <Select value={expenseAccount} onValueChange={setExpenseAccount}>
                <SelectTrigger className="w-full mt-1.5 bg-slate-50 border-slate-200 text-xs rounded-xl">
                  <SelectValue placeholder="Select GL ledger account..." />
                </SelectTrigger>
                <SelectContent className="bg-white border-slate-200 text-slate-800">
                  {ledgers.map((l: any) => (
                    <SelectItem key={l.id} value={l.id.toString()} className="text-xs">
                      {l.name} ({l.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-xs font-bold text-slate-700">Branch Stock Breakdown</Label>
              <div className="mt-1.5 border border-slate-200 rounded-2xl p-3 bg-slate-50 space-y-2 max-h-48 overflow-y-auto">
                {stocks.map((stock: any) => (
                  <div key={stock.id} className="flex items-center justify-between gap-3 text-xs">
                    <span className="font-semibold text-slate-700 truncate">{stock.branch_name}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[10px] text-slate-400 font-mono">Avail: {stock.quantity}</span>
                      <input
                        type="number"
                        placeholder="0"
                        value={disposalQuantities[stock.id] || ""}
                        onChange={(e) =>
                          setDisposalQuantities((prev) => ({ ...prev, [stock.id]: e.target.value }))
                        }
                        className="w-16 px-2 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold text-right"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => setDisposingBatch(null)}
              className="rounded-xl border-slate-200 text-xs font-bold"
            >
              Cancel
            </Button>
            <Button
              disabled={disposeBatch.isPending || !expenseAccount}
              onClick={() => {
                disposeBatch.mutate(
                  {
                    id: disposingBatch.id,
                    expense_account_id: expenseAccount ? Number(expenseAccount) : undefined,
                    disposals: Object.entries(disposalQuantities).map(([stock_id, quantity]) => ({
                      stock_id: Number(stock_id),
                      quantity: Number(quantity),
                    })),
                  },
                  {
                    onSuccess: () => {
                      toast.success("Batch written off and disposed successfully!");
                      setDisposingBatch(null);
                    },
                    onError: () => toast.error("Failed to dispose batch."),
                  }
                );
              }}
              className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
            >
              {disposeBatch.isPending ? "Writing Off..." : "Confirm Disposal"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
