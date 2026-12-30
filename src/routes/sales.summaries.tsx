import { useState, useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  FileText,
  Download,
  Filter,
  Calendar,
  Printer,
  Search,
  RefreshCw,
  DollarSign,
  ShoppingCart,
  Percent,
  Layers,
  BarChart3,
} from "lucide-react";
import { useSales, useBranches, useCompany } from "@/lib/api-hooks";
import { useCustomerInvoices } from "@/lib/api-sales-docs";
import { cn } from "@/lib/utils";
import { PipelineReportModal, type PipelineReportType } from "@/components/reports/PipelineReportModal";

export const Route = createFileRoute("/sales/summaries")({
  head: () => ({
    meta: [
      { title: "Sales Summaries Report — Fahari Nexus" },
      {
        name: "description",
        content: "Formal sales summary reporting with mode restriction, grouping, and export.",
      },
    ],
  }),
  component: SalesSummariesReportPage,
});

function SalesSummariesReportPage() {
  const [groupBy, setGroupBy] = useState<"day" | "category" | "payment">("day");
  const [period, setPeriod] = useState<"today" | "week" | "month" | "all">("month");
  const [branchFilter, setBranchFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [pipelineModalType, setPipelineModalType] = useState<PipelineReportType | null>(null);

  const { data: salesData, isLoading, refetch, isFetching } = useSales();
  const { data: invoicesData = [] } = useCustomerInvoices();
  const { data: branchesData } = useBranches();
  const { data: company } = useCompany();

  const isB2BOnly = Boolean(
    company &&
      !company.enable_retail_mode &&
      !company.enable_wholesale_mode &&
      !company.enable_restaurant_mode &&
      !company.enable_bar_mode
  );

  const branches = useMemo(() => {
    if (!branchesData) return [];
    return Array.isArray(branchesData) ? branchesData : branchesData.results || [];
  }, [branchesData]);

  // 1. Apply strict active-mode restriction
  const modeFilteredSales = useMemo(() => {
    const raw = Array.isArray(salesData) ? salesData : salesData?.results || [];
    if (!company) return raw;

    const hasRetail = Boolean(company.enable_retail_mode || company.enable_wholesale_mode);
    const hasRestaurant = Boolean(company.enable_restaurant_mode);
    const hasBar = Boolean(company.enable_bar_mode);
    const hasFoodBev = hasRestaurant || hasBar;

    return raw.filter((s: any) => {
      const hasTable = Boolean(s.table_number);
      const isBar = s.order_type === "bar";
      const hasMenuItems = (s.items || []).some(
        (i: any) =>
          i.product_type === "menu_item" ||
          i.category_type === "restaurant" ||
          i.category_type === "bar"
      );
      const isFoodBevSale = hasTable || isBar || hasMenuItems;

      if (hasFoodBev && !hasRetail) return isFoodBevSale;
      if (hasRetail && !hasFoodBev) return !isFoodBevSale;
      if (!hasRestaurant && hasTable) return false;
      if (!hasBar && isBar) return false;
      return true;
    });
  }, [salesData, company]);

  // 2. Apply period and branch filters
  const scopedSales = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const weekAgo = startOfToday - 6 * 86400000;
    const monthAgo = startOfToday - 29 * 86400000;

    return modeFilteredSales.filter((s: any) => {
      if (branchFilter !== "all" && String(s.branch || "") !== branchFilter) return false;
      const dt = new Date(s.sale_date || s.created_on || s.created_at).getTime();
      if (!isNaN(dt)) {
        if (period === "today" && dt < startOfToday) return false;
        if (period === "week" && dt < weekAgo) return false;
        if (period === "month" && dt < monthAgo) return false;
      }
      return true;
    });
  }, [modeFilteredSales, branchFilter, period]);

  // 3. Group rows dynamically by Day, Category/Client, or Payment Method
  const groupedRows = useMemo(() => {
    const map = new Map<string, { dimension: string; count: number; revenue: number; tax: number }>();

    if (isB2BOnly) {
      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const weekAgo = startOfToday - 6 * 86400000;
      const monthAgo = startOfToday - 29 * 86400000;
      const invList: any[] = (Array.isArray(invoicesData) ? invoicesData : []).filter(
        (i: any) => i.status !== "Void"
      );

      invList.forEach((inv: any) => {
        const dtMs = new Date(inv.issue_date || inv.created_on).getTime();
        if (!isNaN(dtMs)) {
          if (period === "today" && dtMs < startOfToday) return;
          if (period === "week" && dtMs < weekAgo) return;
          if (period === "month" && dtMs < monthAgo) return;
        }
        const rev = Number(inv.total || 0);
        const taxAmt = Number(inv.tax_amount || 0);
        let key = "General";
        if (groupBy === "day") {
          const dt = new Date(inv.issue_date || inv.created_on);
          key = isNaN(dt.getTime())
            ? "Unknown Date"
            : dt.toLocaleDateString("en-KE", { dateStyle: "medium" });
        } else if (groupBy === "payment") {
          key = (inv.status || "Draft").toUpperCase();
        } else {
          key = inv.client_name || "Valued Client";
        }
        const prev = map.get(key) || { dimension: key, count: 0, revenue: 0, tax: 0 };
        prev.count += 1;
        prev.revenue += rev;
        prev.tax += taxAmt;
        map.set(key, prev);
      });

      const rows = Array.from(map.values());
      if (!searchQuery.trim()) return rows;
      const q = searchQuery.toLowerCase();
      return rows.filter((r) => r.dimension.toLowerCase().includes(q));
    }

    scopedSales.forEach((s: any) => {
      const rev = Number(s.total || s.amount_paid || 0);
      const taxAmt =
        Number(s.tax_amount) > 0
          ? Number(s.tax_amount)
          : company?.tax_inclusive_pricing
            ? (rev * 16) / 116
            : rev * 0.16;

      if (groupBy === "day") {
        const dt = new Date(s.sale_date || s.created_on || s.created_at);
        const key = isNaN(dt.getTime())
          ? "Unknown Date"
          : dt.toLocaleDateString("en-KE", { dateStyle: "medium" });
        const prev = map.get(key) || { dimension: key, count: 0, revenue: 0, tax: 0 };
        prev.count += 1;
        prev.revenue += rev;
        prev.tax += taxAmt;
        map.set(key, prev);
      } else if (groupBy === "payment") {
        const key = (s.payment_method || "cash").toUpperCase();
        const prev = map.get(key) || { dimension: key, count: 0, revenue: 0, tax: 0 };
        prev.count += 1;
        prev.revenue += rev;
        prev.tax += taxAmt;
        map.set(key, prev);
      } else {
        // Group by product / category
        const items = s.items || [];
        if (items.length === 0) {
          const key = s.table_number ? "Restaurant / Table Orders" : "General Sales";
          const prev = map.get(key) || { dimension: key, count: 0, revenue: 0, tax: 0 };
          prev.count += 1;
          prev.revenue += rev;
          prev.tax += taxAmt;
          map.set(key, prev);
        } else {
          items.forEach((item: any) => {
            const key = item.category_name || item.product_name || "General Goods";
            const itemRev = Number(item.subtotal || item.unit_price * item.quantity || 0);
            const itemTax = (itemRev * 16) / 116;
            const prev = map.get(key) || { dimension: key, count: 0, revenue: 0, tax: 0 };
            prev.count += Number(item.quantity || 1);
            prev.revenue += itemRev;
            prev.tax += itemTax;
            map.set(key, prev);
          });
        }
      }
    });

    const rows = Array.from(map.values());
    if (!searchQuery.trim()) return rows;
    const q = searchQuery.toLowerCase();
    return rows.filter((r) => r.dimension.toLowerCase().includes(q));
  }, [scopedSales, groupBy, searchQuery, company, isB2BOnly, invoicesData, period]);

  const totalRevenue = groupedRows.reduce((acc, r) => acc + r.revenue, 0);
  const totalTax = groupedRows.reduce((acc, r) => acc + r.tax, 0);
  const totalBase = Math.max(0, totalRevenue - totalTax);
  const totalTransactions = groupedRows.reduce((acc, r) => acc + r.count, 0);

  const activeModesLabel = useMemo(() => {
    if (!company) return "All Modes";
    const active: string[] = [];
    if (company.enable_retail_mode) active.push("Retail");
    if (company.enable_wholesale_mode) active.push("Wholesale");
    if (company.enable_restaurant_mode) active.push("Restaurant");
    if (company.enable_bar_mode) active.push("Bar");
    return active.length > 0 ? active.join(" + ") : "No Active Modes";
  }, [company]);

  const handleExportCsv = () => {
    const headers = ["Dimension", "Count", "Base Value (KES)", "Tax (KES)", "Net Revenue (KES)"];
    const csvRows = [
      headers.join(","),
      ...groupedRows.map((r) => {
        const base = Math.max(0, r.revenue - r.tax);
        return `"${r.dimension.replace(/"/g, '""')}",${r.count},${base.toFixed(2)},${r.tax.toFixed(2)},${r.revenue.toFixed(2)}`;
      }),
    ];
    const blob = new Blob([csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `sales_summary_${groupBy}_${period}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#f1f5f9] p-4 sm:p-6 md:p-8 font-sans animate-in fade-in duration-300">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Executive Header */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-md border border-indigo-100">
                Financial Control · Summaries
              </span>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                Modes: {activeModesLabel}
              </span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-1">
              Sales Summaries Report
            </h1>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Audit-ready financial summaries filtered strictly by active operational modes.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="flex rounded-xl border border-slate-200/80 p-1 bg-slate-100">
              {[
                { id: "day", label: "By Day" },
                { id: "category", label: "By Item / Cat" },
                { id: "payment", label: "By Payment" },
              ].map((g) => (
                <button
                  key={g.id}
                  onClick={() => setGroupBy(g.id as any)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer",
                    groupBy === g.id
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  )}
                >
                  {g.label}
                </button>
              ))}
            </div>

            <button
              onClick={handleExportCsv}
              className="h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <Download className="size-3.5 text-emerald-600" />
              <span>Export CSV</span>
            </button>
            <button
              onClick={() => setPipelineModalType("invoice_collections_aging")}
              className="h-10 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs flex items-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <BarChart3 className="size-3.5" />
              <span>B2B &amp; Branded PDF</span>
            </button>
            <button
              onClick={() => window.print()}
              className="h-10 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 shadow-2xs cursor-pointer"
            >
              <Printer className="size-3.5" />
              <span>Print</span>
            </button>
          </div>
        </div>

        {/* 4 KPI Summary Cards */}
        {activeModesLabel === "No Active Modes" && (
          <div className="bg-white border border-teal-200/80 rounded-2xl p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-slate-900">B2B &amp; Service Pipeline Reports (Document Studio PDF Ready)</p>
              <p className="text-[11px] text-slate-500">POS, Wholesale, and Restaurant modes are inactive. Launch any B2B pipeline report below:</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {([
                ["lead_pipeline", "Leads Funnel"],
                ["quotations_pipeline", "Quotations"],
                ["customer_lpo_report", "Customer LPOs"],
                ["invoice_collections_aging", "Invoices & Aging"],
                ["etims_tax_register", "eTIMS Register"],
                ["delivery_pod_audit", "Delivery POD"],
              ] as [PipelineReportType, string][]).map(([type, label]) => (
                <button
                  key={type}
                  onClick={() => setPipelineModalType(type)}
                  className="px-3 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200 text-xs font-bold cursor-pointer transition-colors"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center shrink-0">
              <DollarSign className="size-5" />
            </div>
            <div>
              <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                Net Revenue
              </div>
              <div className="text-lg font-black text-slate-900 tabular-nums">
                KES {totalRevenue.toLocaleString(undefined, { maximumFractionDigits: 2 })}
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0">
              <Layers className="size-5" />
            </div>
            <div>
              <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                Base Value
              </div>
              <div className="text-lg font-black text-slate-900 tabular-nums">
                KES {totalBase.toLocaleString(undefined, { maximumFractionDigits: 2 })}
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center shrink-0">
              <Percent className="size-5" />
            </div>
            <div>
              <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                VAT / Tax Component
              </div>
              <div className="text-lg font-black text-slate-900 tabular-nums">
                KES {totalTax.toLocaleString(undefined, { maximumFractionDigits: 2 })}
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center shrink-0">
              <ShoppingCart className="size-5" />
            </div>
            <div>
              <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                Volume Count
              </div>
              <div className="text-lg font-black text-slate-900 tabular-nums">
                {totalTransactions} {groupBy === "category" ? "Units" : "Sales"}
              </div>
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="space-y-1">
            <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Calendar className="size-3 text-indigo-600" />
              Reporting Period
            </label>
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value as any)}
              className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500 cursor-pointer"
            >
              <option value="today">Today</option>
              <option value="week">Last 7 Days</option>
              <option value="month">Last 30 Days</option>
              <option value="all">All Time</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Filter className="size-3 text-indigo-600" />
              Branch
            </label>
            <select
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500 cursor-pointer"
            >
              <option value="all">All Branches</option>
              {branches.map((b: any) => (
                <option key={b.id} value={String(b.id)}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Search className="size-3 text-indigo-600" />
              Quick Search
            </label>
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter summary rows..."
              className="w-full h-10 px-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 outline-none focus:bg-white focus:border-indigo-500"
            />
          </div>

          <div className="flex items-end">
            <button
              onClick={() => refetch()}
              disabled={isFetching}
              className="w-full h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RefreshCw className={cn("size-3.5", isFetching && "animate-spin")} />
              <span>Refresh Summary</span>
            </button>
          </div>
        </div>

        {/* Report Table Card */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xs">
          <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="size-9 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 grid place-items-center">
                <FileText className="size-4" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">Formal Summary Ledger</h3>
                <p className="text-[11px] text-slate-400 font-medium">
                  Grouped by {groupBy === "day" ? "Date" : groupBy === "payment" ? "Payment Method" : "Item / Category"}
                </p>
              </div>
            </div>
            <div className="text-xs font-bold text-slate-500">
              {groupedRows.length} summary groups
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="text-[10px] font-black uppercase tracking-wider text-slate-400 bg-slate-50/80 border-b border-slate-100">
                  <th className="px-6 py-3.5">Financial Dimension</th>
                  <th className="px-6 py-3.5">Order / Unit Count</th>
                  <th className="px-6 py-3.5 text-right">Base Value</th>
                  <th className="px-6 py-3.5 text-right">Tax Component</th>
                  <th className="px-6 py-3.5 text-right">Net Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <tr key={i} className="animate-pulse">
                      <td className="px-6 py-4"><div className="h-4 bg-slate-100 rounded w-40" /></td>
                      <td className="px-6 py-4"><div className="h-4 bg-slate-100 rounded w-20" /></td>
                      <td className="px-6 py-4"><div className="h-4 bg-slate-100 rounded w-24 ml-auto" /></td>
                      <td className="px-6 py-4"><div className="h-4 bg-slate-100 rounded w-24 ml-auto" /></td>
                      <td className="px-6 py-4"><div className="h-4 bg-slate-100 rounded w-24 ml-auto" /></td>
                    </tr>
                  ))
                ) : groupedRows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-14 text-center text-slate-400 font-medium">
                      No sales data matches the active operational modes and selected period.
                    </td>
                  </tr>
                ) : (
                  groupedRows.map((row, idx) => {
                    const base = Math.max(0, row.revenue - row.tax);
                    return (
                      <tr key={idx} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-6 py-4 font-bold text-slate-900">{row.dimension}</td>
                        <td className="px-6 py-4">
                          <span className="px-2.5 py-0.5 rounded-lg bg-slate-100 text-[11px] font-bold text-slate-700 border border-slate-200">
                            {row.count} {groupBy === "category" ? "Units" : "Orders"}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right text-slate-600 tabular-nums font-medium">
                          KES {base.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="px-6 py-4 text-right text-slate-500 tabular-nums">
                          KES {row.tax.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                        <td className="px-6 py-4 text-right font-black text-slate-900 tabular-nums">
                          KES {row.revenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              {!isLoading && groupedRows.length > 0 && (
                <tfoot className="bg-slate-50/90 border-t-2 border-slate-200">
                  <tr className="text-xs font-black text-slate-900">
                    <td className="px-6 py-4 uppercase tracking-wider text-[10px] text-slate-500">
                      Grand Audit Totals
                    </td>
                    <td className="px-6 py-4">{totalTransactions}</td>
                    <td className="px-6 py-4 text-right tabular-nums text-slate-700">
                      KES {totalBase.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-6 py-4 text-right tabular-nums text-slate-600">
                      KES {totalTax.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-6 py-4 text-right tabular-nums text-indigo-700 text-sm">
                      KES {totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      </div>
      <PipelineReportModal
        open={Boolean(pipelineModalType)}
        onClose={() => setPipelineModalType(null)}
        reportType={pipelineModalType || "invoice_collections_aging"}
      />
    </div>
  );
}
