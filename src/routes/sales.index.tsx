import { useState, useMemo, useRef } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  FileText,
  Search,
  Filter,
  Download,
  Plus,
  ChevronRight,
  Calendar,
  User,
  CreditCard,
  Printer,
  CheckCircle2,
  XCircle,
  Clock,
  ExternalLink,
  DollarSign,
  TrendingUp,
  Banknote,
  Smartphone,
  Receipt,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import { useSales, useIncrementSalePrintCount, useCompany } from "@/lib/api-hooks";
import { cn } from "@/lib/utils";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { usePrint } from "@/hooks/usePrint";
import { toast } from "sonner";
import { BillTemplate } from "@/components/pos/BillTemplate";

export const Route = createFileRoute("/sales/")({
  head: () => ({
    meta: [
      { title: "Sales Ledger — Fahari Nexus" },
      { name: "description", content: "Historical transaction records and sales analytics." },
    ],
  }),
  component: SalesPage,
});

function StatusBadge({ status }: { status: string }) {
  const configs: Record<string, { label: string; color: string; dot: string }> = {
    completed: {
      label: "Completed",
      color: "bg-emerald-50 text-emerald-700 border-emerald-200",
      dot: "bg-emerald-500",
    },
    pending: {
      label: "Pending",
      color: "bg-amber-50 text-amber-800 border-amber-200",
      dot: "bg-amber-500",
    },
    cancelled: {
      label: "Cancelled",
      color: "bg-rose-50 text-rose-700 border-rose-200",
      dot: "bg-rose-500",
    },
    refunded: {
      label: "Refunded",
      color: "bg-sky-50 text-sky-700 border-sky-200",
      dot: "bg-sky-500",
    },
  };

  const config = configs[status?.toLowerCase()] || configs.pending;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border shadow-2xs",
        config.color
      )}
    >
      <span className={cn("size-1.5 rounded-full", config.dot)} />
      {config.label}
    </span>
  );
}

function PaymentBadge({ method }: { method: string }) {
  const m = (method || "").toLowerCase();
  if (m === "mpesa" || m === "m-pesa") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
        <Smartphone className="size-3 text-emerald-600" />
        <span>M-Pesa</span>
      </span>
    );
  }
  if (m === "credit" || m === "debt") {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-800 border border-rose-200">
        <CreditCard className="size-3 text-rose-600" />
        <span>Debt / Credit</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-800 border border-slate-200">
      <Banknote className="size-3 text-slate-600" />
      <span>Cash</span>
    </span>
  );
}

function SalesPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [selectedSale, setSelectedSale] = useState<any>(null);
  const [previewSale, setPreviewSale] = useState<any>(null);

  const incrementPrintCount = useIncrementSalePrintCount();
  const { printElement } = usePrint();
  const { data: company } = useCompany();

  const { data, isLoading } = useSales({
    search: search || undefined,
    status: statusFilter || undefined,
    page: page,
  });

  const sales = useMemo(() => {
    if (!data) return [];
    const raw = Array.isArray(data) ? data : (data as any).results || [];
    if (!company) return raw;

    const hasRetail = Boolean(company.enable_retail_mode || company.enable_wholesale_mode);
    const hasRestaurant = Boolean(company.enable_restaurant_mode);
    const hasBar = Boolean(company.enable_bar_mode);
    const hasFoodBev = hasRestaurant || hasBar;

    return raw.filter((s: any) => {
      const hasTable = Boolean(s.table_number);
      const isBar = s.order_type === "bar";
      const hasMenuItems = (s.items || []).some(
        (i: any) => i.product_type === "menu_item" || i.category_type === "restaurant" || i.category_type === "bar"
      );
      const isFoodBevSale = hasTable || isBar || hasMenuItems;

      if (hasFoodBev && !hasRetail) return isFoodBevSale;
      if (hasRetail && !hasFoodBev) return !isFoodBevSale;
      if (!hasRestaurant && hasTable) return false;
      if (!hasBar && isBar) return false;
      return true;
    });
  }, [data, company]);

  const filteredSales = useMemo(() => {
    if (paymentFilter === "all") return sales;
    return sales.filter((s: any) => {
      const pm = (s.payment_method || "").toLowerCase();
      if (paymentFilter === "mpesa") return pm === "mpesa" || pm === "m-pesa";
      if (paymentFilter === "cash") return pm === "cash";
      if (paymentFilter === "credit") return pm === "credit" || pm === "debt";
      return true;
    });
  }, [sales, paymentFilter]);

  const totalCount = useMemo(() => {
    if (!data) return 0;
    if (Array.isArray(data)) return data.length;
    const anyData = data as any;
    return anyData.count || anyData.results?.length || 0;
  }, [data]);

  const hasNext = useMemo(() => {
    if (!data || Array.isArray(data)) return false;
    return !!(data as any).next;
  }, [data]);

  const hasPrev = useMemo(() => {
    if (!data || Array.isArray(data)) return false;
    return !!(data as any).previous;
  }, [data]);

  // Executive Metric Ribbon calculations
  const stats = useMemo(() => {
    const list = sales || [];
    const totalRevenue = list.reduce((sum: number, s: any) => sum + (Number(s.total) || 0), 0);
    const mpesaRevenue = list
      .filter((s: any) => {
        const pm = (s.payment_method || "").toLowerCase();
        return pm === "mpesa" || pm === "m-pesa";
      })
      .reduce((sum: number, s: any) => sum + (Number(s.total) || 0), 0);
    const cashRevenue = list
      .filter((s: any) => (s.payment_method || "").toLowerCase() === "cash")
      .reduce((sum: number, s: any) => sum + (Number(s.total) || 0), 0);
    const completedCount = list.filter((s: any) => s.status?.toLowerCase() === "completed").length;
    const avgTicket = list.length > 0 ? Math.round(totalRevenue / list.length) : 0;

    return {
      totalRevenue,
      mpesaRevenue,
      cashRevenue,
      completedCount,
      avgTicket,
    };
  }, [sales]);

  const printReceiptRef = useRef<HTMLDivElement>(null);

  const handleConfirmPrint = async (saleToPrint: any) => {
    if (!saleToPrint || !printReceiptRef.current) return;
    try {
      await printElement(printReceiptRef.current);
      await incrementPrintCount.mutateAsync(saleToPrint.id);

      setSelectedSale((prev: any) =>
        prev && prev.id === saleToPrint.id
          ? { ...prev, receipt_printed: true, print_count: (prev.print_count || 0) + 1 }
          : prev
      );
      setPreviewSale((prev: any) =>
        prev && prev.id === saleToPrint.id
          ? { ...prev, receipt_printed: true, print_count: (prev.print_count || 0) + 1 }
          : prev
      );

      toast.success("Receipt printed successfully!");
    } catch (error) {
      console.error(error);
      toast.error("Failed to print receipt");
    }
  };

  const handlePrint = () => {
    if (!selectedSale) return;
    setPreviewSale(selectedSale);
  };

  const handleDirectPrint = (e: React.MouseEvent, sale: any) => {
    e.stopPropagation();
    setPreviewSale(sale);
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 bg-[#f1f5f9] min-h-screen font-sans">
      {/* Executive Header */}
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Sales Ledger & Transactions
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live Register Audit
            </span>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1">
            Real-time transaction ledger, payment method splits, and instant receipt reprinting.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/sales/dashboard"
            className="h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-2 shadow-2xs transition-colors"
          >
            <TrendingUp className="size-3.5 text-indigo-600" />
            <span>Sales Analytics</span>
          </Link>
          <Link
            to="/pos"
            className="h-10 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-2 shadow-2xs transition-colors"
          >
            <Plus className="size-3.5" />
            <span>Launch POS Terminal</span>
          </Link>
        </div>
      </div>

      {/* Executive Sales KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Page Collections
          </span>
          <div className="mt-1">
            <span className="text-xl font-black text-slate-900 tabular-nums">
              KES {stats.totalRevenue.toLocaleString()}
            </span>
          </div>
          <span className="text-[11px] font-medium text-emerald-600 mt-1.5 flex items-center gap-1">
            <CheckCircle2 className="size-3" /> {stats.completedCount} completed receipts
          </span>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            M-Pesa Settlements
          </span>
          <div className="mt-1">
            <span className="text-xl font-black text-emerald-600 tabular-nums">
              KES {stats.mpesaRevenue.toLocaleString()}
            </span>
          </div>
          <span className="text-[11px] font-medium text-slate-500 mt-1.5 flex items-center gap-1">
            <Smartphone className="size-3 text-emerald-500" /> Direct Daraja C2B / STK
          </span>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Cash In Drawer
          </span>
          <div className="mt-1">
            <span className="text-xl font-black text-slate-900 tabular-nums">
              KES {stats.cashRevenue.toLocaleString()}
            </span>
          </div>
          <span className="text-[11px] font-medium text-slate-500 mt-1.5 flex items-center gap-1">
            <Banknote className="size-3 text-slate-400" /> Physical register cash
          </span>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Avg. Basket Size
          </span>
          <div className="mt-1">
            <span className="text-xl font-black text-indigo-600 tabular-nums">
              KES {stats.avgTicket.toLocaleString()}
            </span>
          </div>
          <span className="text-[11px] font-medium text-slate-500 mt-1.5 flex items-center gap-1">
            <TrendingUp className="size-3 text-indigo-500" /> Average value per receipt
          </span>
        </div>
      </div>

      {/* Filters & Search Control Bar */}
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Status & Payment Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
          <button
            onClick={() => {
              setStatusFilter("");
              setPaymentFilter("all");
            }}
            className={cn(
              "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs",
              statusFilter === "" && paymentFilter === "all"
                ? "bg-slate-900 text-white shadow-sm"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            )}
          >
            All Sales ({totalCount})
          </button>
          <button
            onClick={() => setPaymentFilter("mpesa")}
            className={cn(
              "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5",
              paymentFilter === "mpesa"
                ? "bg-emerald-600 text-white shadow-sm"
                : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200"
            )}
          >
            <Smartphone className="size-3" /> M-Pesa
          </button>
          <button
            onClick={() => setPaymentFilter("cash")}
            className={cn(
              "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5",
              paymentFilter === "cash"
                ? "bg-slate-800 text-white shadow-sm"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            )}
          >
            <Banknote className="size-3" /> Cash
          </button>
          <button
            onClick={() => setPaymentFilter("credit")}
            className={cn(
              "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5",
              paymentFilter === "credit"
                ? "bg-rose-600 text-white shadow-sm"
                : "bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200"
            )}
          >
            <CreditCard className="size-3" /> Debt / Credit
          </button>
        </div>

        {/* Search */}
        <div className="relative group sm:w-72">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400 group-focus-within:text-indigo-600 transition-colors" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search receipt # or customer..."
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 outline-none focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 transition-all shadow-2xs"
          />
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3.5 px-4 sm:px-6">Receipt #</th>
                <th className="py-3.5 px-4">Date & Time</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Payment Channel</th>
                <th className="py-3.5 px-4 text-right">Grand Total</th>
                <th className="py-3.5 px-4 sm:px-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto" />
                  </td>
                </tr>
              ) : filteredSales.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center">
                    <Receipt className="size-10 mx-auto mb-2 text-slate-300" />
                    <p className="text-sm font-bold text-slate-700">No transactions found</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Adjust your search query or start a sale from the POS terminal.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredSales.map((sale: any) => (
                  <tr
                    key={sale.id}
                    onClick={() => setSelectedSale(sale)}
                    className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                  >
                    <td className="py-3.5 px-4 sm:px-6 font-bold text-slate-900">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-indigo-600 group-hover:underline">
                          {sale.sale_number}
                        </span>
                        {sale.receipt_printed && (
                          <span
                            className="text-[9px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded font-bold"
                            title={`Printed ${sale.print_count || 1} time(s)`}
                          >
                            P x{sale.print_count || 1}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-slate-800 font-semibold">
                        {new Date(sale.sale_date).toLocaleDateString("en-KE", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </div>
                      <div className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5">
                        <Clock className="size-2.5" />
                        {new Date(sale.sale_date).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        <span className="size-6 rounded-full bg-slate-100 text-slate-700 text-[9px] font-black flex items-center justify-center shrink-0">
                          {(sale.customer_name || "W")[0].toUpperCase()}
                        </span>
                        <span className="truncate max-w-[160px] text-slate-800 font-semibold">
                          {sale.customer_name || "Walk-in Customer"}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={sale.status} />
                    </td>
                    <td className="py-3.5 px-4">
                      <PaymentBadge method={sale.payment_method} />
                    </td>
                    <td className="py-3.5 px-4 text-right font-black tabular-nums text-slate-900">
                      KES {Number(sale.total).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 sm:px-6 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={(e) => handleDirectPrint(e, sale)}
                          className={cn(
                            "p-1.5 rounded-lg transition-colors cursor-pointer",
                            sale.receipt_printed
                              ? "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                              : "text-indigo-600 hover:bg-indigo-50"
                          )}
                          title="Print Thermal Receipt"
                        >
                          <Printer className="size-4" />
                        </button>
                        <span className="p-1.5 text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all">
                          <ChevronRight className="size-4" />
                        </span>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs">
          <p className="font-semibold text-slate-500">
            Showing <span className="text-slate-900 font-bold">{filteredSales.length}</span> of{" "}
            <span className="text-slate-900 font-bold">{totalCount}</span> Transactions
          </p>
          <div className="flex gap-2">
            <button
              disabled={!hasPrev || isLoading}
              onClick={() => setPage((p) => p - 1)}
              className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-2xs"
            >
              Previous
            </button>
            <button
              disabled={!hasNext || isLoading}
              onClick={() => setPage((p) => p + 1)}
              className="px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-2xs"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Slide-over Transaction Details Sheet */}
      <Sheet open={!!selectedSale} onOpenChange={(open) => !open && setSelectedSale(null)}>
        <SheetContent className="sm:max-w-xl w-full bg-white text-slate-900 border-l border-slate-200 p-0 overflow-hidden flex flex-col font-sans">
          {selectedSale && (
            <>
              {/* Header */}
              <div className="p-6 border-b border-slate-200 bg-slate-50">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Receipt Record
                  </span>
                  <StatusBadge status={selectedSale.status} />
                </div>
                <h2 className="text-xl font-black text-slate-900 mt-1">{selectedSale.sale_number}</h2>
                <div className="flex items-center gap-2 text-xs text-slate-500 font-medium mt-1">
                  <Clock className="size-3 text-slate-400" />
                  <span>
                    {new Date(selectedSale.sale_date).toLocaleString("en-KE", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              </div>

              {/* Scrollable Content */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* Metadata Grid */}
                <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase font-bold block">Customer</span>
                    <span className="font-bold text-slate-800">{selectedSale.customer_name || "Walk-in Customer"}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase font-bold block">Served By</span>
                    <span className="font-bold text-slate-800">{selectedSale.cashier_name || "Staff Cashier"}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase font-bold block">Payment Method</span>
                    <div className="mt-0.5">
                      <PaymentBadge method={selectedSale.payment_method} />
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] uppercase font-bold block">Table / Station</span>
                    <span className="font-bold text-slate-800">{selectedSale.table_number || "Counter POS"}</span>
                  </div>
                </div>

                {/* Print Banner & Thermal Print Button */}
                <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-between gap-3">
                  <div>
                    <h4 className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                      <Printer className="size-3.5 text-indigo-600" />
                      Thermal Receipt Dispatch
                    </h4>
                    <p className="text-[11px] text-indigo-700 mt-0.5">
                      {selectedSale.receipt_printed
                        ? `Printed ${selectedSale.print_count || 1} time(s).`
                        : "Ready for receipt generation."}
                    </p>
                  </div>
                  <button
                    onClick={handlePrint}
                    disabled={incrementPrintCount.isPending}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
                  >
                    <Printer className="size-3.5" />
                    <span>{selectedSale.receipt_printed ? "Reprint" : "Print"}</span>
                  </button>
                </div>

                {/* Items In Order */}
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                    Line Items
                  </h4>
                  <div className="rounded-2xl border border-slate-200 overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold text-[10px] uppercase">
                        <tr>
                          <th className="py-2.5 px-3">Item</th>
                          <th className="py-2.5 px-3 text-center">Qty</th>
                          <th className="py-2.5 px-3 text-right">Unit Price</th>
                          <th className="py-2.5 px-3 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(selectedSale.items || []).map((item: any, idx: number) => (
                          <tr key={idx}>
                            <td className="py-2.5 px-3 font-semibold text-slate-800">{item.product_name}</td>
                            <td className="py-2.5 px-3 text-center font-bold tabular-nums">{item.quantity}</td>
                            <td className="py-2.5 px-3 text-right tabular-nums text-slate-500">
                              KES {Number(item.unit_price).toLocaleString()}
                            </td>
                            <td className="py-2.5 px-3 text-right font-black tabular-nums text-slate-900">
                              KES {Number(item.subtotal || item.unit_price * item.quantity).toLocaleString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Financial Totals */}
                <div className="space-y-2 p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                  <div className="flex justify-between text-slate-500 font-medium">
                    <span>Subtotal</span>
                    <span className="tabular-nums font-bold text-slate-800">
                      KES {Number(selectedSale.subtotal).toLocaleString()}
                    </span>
                  </div>
                  {Number(selectedSale.tax_amount) > 0 && (
                    <div className="flex justify-between text-slate-500 font-medium">
                      <span>VAT ({selectedSale.tax_percentage || 16}%)</span>
                      <span className="tabular-nums font-bold text-slate-800">
                        KES {Number(selectedSale.tax_amount).toLocaleString()}
                      </span>
                    </div>
                  )}
                  {Number(selectedSale.discount_amount) > 0 && (
                    <div className="flex justify-between text-rose-600 font-semibold">
                      <span>Discount</span>
                      <span className="tabular-nums">- KES {Number(selectedSale.discount_amount).toLocaleString()}</span>
                    </div>
                  )}
                  {Number(selectedSale.loyalty_discount_amount) > 0 && (
                    <div className="flex justify-between text-emerald-600 font-semibold">
                      <span>Loyalty Reward</span>
                      <span className="tabular-nums">
                        - KES {Number(selectedSale.loyalty_discount_amount).toLocaleString()}
                      </span>
                    </div>
                  )}
                  <div className="border-t border-slate-200 pt-2.5 mt-2 flex justify-between items-baseline">
                    <span className="text-sm font-black text-slate-900">Grand Total Due</span>
                    <span className="text-xl font-black text-slate-900 tabular-nums">
                      KES {Number(selectedSale.total).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* Receipt Preview Modal before Printing */}
      {previewSale && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-md max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="size-8 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center">
                  <Receipt className="size-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">Receipt Preview</h3>
                  <p className="text-[11px] text-slate-400 font-mono">
                    {previewSale.sale_number}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setPreviewSale(null)}
                className="p-1.5 rounded-full hover:bg-slate-200/70 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <XCircle className="size-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 bg-slate-100 flex justify-center">
              <div className="bg-white shadow-md rounded-xl overflow-hidden border border-slate-200">
                <BillTemplate
                  ref={printReceiptRef}
                  businessName={company?.name || previewSale.company_name || ""}
                  address={company?.primary_address || previewSale.company_address || ""}
                  phone={company?.phone_number || previewSale.company_phone || ""}
                  logoUrl={company?.logo}
                  tableNumber={previewSale.table_number || "COUNTER"}
                  waiterName="Cashier"
                  staffName={previewSale.cashier_name || "Staff"}
                  billNumber={previewSale.sale_number}
                  paymentStatus={previewSale.status === "completed" ? "PAID" : "UNPAID"}
                  items={(previewSale.items || []).map((item: any) => ({
                    name: item.product_name,
                    quantity: item.quantity,
                    price: Number(item.unit_price),
                  }))}
                  subtotal={Number(previewSale.subtotal)}
                  tax={Number(previewSale.tax_amount)}
                  total={Number(previewSale.total)}
                  kraPin={previewSale.kra_pin || company?.tax_id || ""}
                  isEtimsEnabled={!!previewSale.serial_number}
                  serialNumber={previewSale.serial_number || ""}
                  paymentMethod={previewSale.payment_method}
                  amountPaid={Number(previewSale.amount_paid || previewSale.total)}
                  changeAmount={Number(previewSale.change_amount || 0)}
                  mpesaCode={previewSale.mpesa_receipt_number || previewSale.mpesa_code || ""}
                  branchCode={previewSale.branch_code || "05"}
                  qrUrl={previewSale.qr_code_url || previewSale.qr_url}
                  terminalId={previewSale.terminal_id || previewSale.terminal || "TMN-DEFAULT"}
                />
              </div>
            </div>

            <div className="px-5 py-4 border-t border-slate-100 bg-white flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPreviewSale(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => handleConfirmPrint(previewSale)}
                disabled={incrementPrintCount.isPending}
                className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-2 shadow-2xs cursor-pointer disabled:opacity-50"
              >
                <Printer className="size-3.5" />
                <span>{previewSale.receipt_printed ? "Print Copy" : "Print Receipt"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
