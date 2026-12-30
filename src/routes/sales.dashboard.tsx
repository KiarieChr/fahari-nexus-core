import { useState, useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  TrendingUp,
  ShoppingCart,
  DollarSign,
  Activity,
  PieChart as PieIcon,
  Clock,
  CreditCard,
  Zap,
  ArrowLeft,
  Smartphone,
  Banknote,
  Receipt,
  RefreshCw,
  ArrowUpRight,
  Users,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from "recharts";
import { useDashboardStats, useSales, useCompany } from "@/lib/api-hooks";
import {
  useSalesLeads,
  useSalesQuotations,
  useCustomerPOs,
  useCustomerInvoices,
} from "@/lib/api-sales-docs";
import { PipelineReportModal } from "@/components/reports/PipelineReportModal";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/sales/dashboard")({
  head: () => ({
    meta: [
      { title: "Sales Dashboard — Fahari Nexus" },
      { name: "description", content: "Executive sales analytics and performance trends." },
    ],
  }),
  component: SalesDashboardPage,
});

const MODERN_COLORS = ["#4f46e5", "#10b981", "#f59e0b", "#0284c7", "#8b5cf6", "#ec4899"];

export function SalesDashboardPage() {
  const [timeRange, setTimeRange] = useState<"today" | "week" | "month">("month");
  const [showPipelineReport, setShowPipelineReport] = useState(false);
  const { data: stats, isLoading: statsLoading, refetch: refetchStats } = useDashboardStats();
  const { data: salesData, isLoading: salesLoading, refetch: refetchSales } = useSales();
  const { data: company } = useCompany();

  const isB2BOnly = Boolean(
    company &&
      !company.enable_retail_mode &&
      !company.enable_wholesale_mode &&
      !company.enable_restaurant_mode &&
      !company.enable_bar_mode
  );

  const { data: leadsData = [] } = useSalesLeads();
  const { data: quotesData = [] } = useSalesQuotations();
  const { data: posData = [] } = useCustomerPOs();
  const { data: invoicesData = [] } = useCustomerInvoices();

  const b2bStats = useMemo(() => {
    const leads: any[] = Array.isArray(leadsData) ? leadsData : [];
    const quotes: any[] = Array.isArray(quotesData) ? quotesData : [];
    const lpos: any[] = Array.isArray(posData) ? posData : [];
    const invs: any[] = (Array.isArray(invoicesData) ? invoicesData : []).filter(
      (i: any) => i.status !== "Void"
    );

    const activeLeads = leads.filter((l) => !["won", "lost"].includes(l.stage));
    const leadsValue = activeLeads.reduce((s, l) => s + Number(l.estimated_value || 0), 0);
    const quotedValue = quotes.reduce((s, q) => s + Number(q.total || 0), 0);
    const lpoValue = lpos.reduce((s, p) => s + Number(p.total || 0), 0);
    const totalInvoiced = invs.reduce((s, i) => s + Number(i.total || 0), 0);
    const totalCollected = invs.reduce((s, i) => s + Number(i.amount_paid || 0), 0);
    const totalOutstanding = Math.max(0, totalInvoiced - totalCollected);

    const funnelData = [
      { stage: "Leads", count: leads.length, value: leadsValue },
      { stage: "Quotations", count: quotes.length, value: quotedValue },
      { stage: "Cust. LPOs", count: lpos.length, value: lpoValue },
      { stage: "Invoices", count: invs.length, value: totalInvoiced },
    ];

    const statusMap = new Map<string, number>();
    invs.forEach((i) => {
      statusMap.set(i.status || "Draft", (statusMap.get(i.status || "Draft") || 0) + Number(i.total || 0));
    });
    const statusData = Array.from(statusMap.entries()).map(([name, value]) => ({ name, value }));

    return {
      leadsCount: activeLeads.length,
      leadsValue,
      quotesCount: quotes.length,
      quotedValue,
      lposCount: lpos.length,
      lpoValue,
      invsCount: invs.length,
      totalInvoiced,
      totalCollected,
      totalOutstanding,
      funnelData,
      statusData,
      recentInvoices: invs.slice(0, 6),
    };
  }, [leadsData, quotesData, posData, invoicesData]);

  const allSales = useMemo(() => {
    if (!salesData) return [];
    const raw = Array.isArray(salesData) ? salesData : salesData.results || [];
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
  }, [salesData, company]);

  // Filter sales by selected timeRange
  const filteredSales = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const weekAgo = startOfToday - 6 * 86400000;
    const monthAgo = startOfToday - 29 * 86400000;

    return allSales.filter((s: any) => {
      const dt = new Date(s.sale_date || s.created_on || s.created_at).getTime();
      if (isNaN(dt)) return true;
      if (timeRange === "today") return dt >= startOfToday;
      if (timeRange === "week") return dt >= weekAgo;
      return dt >= monthAgo;
    });
  }, [allSales, timeRange]);

  // Compute live metrics from filteredSales
  const metrics = useMemo(() => {
    const count = filteredSales.length;
    const totalRevenue = filteredSales.reduce(
      (sum: number, s: any) => sum + Number(s.total || s.amount_paid || 0),
      0
    );
    const avgTicket = count > 0 ? totalRevenue / count : 0;

    let mpesaTotal = 0;
    let cashTotal = 0;
    let creditTotal = 0;
    let cardTotal = 0;

    const hourCounts = new Map<number, { count: number; total: number }>();
    const cashierMap = new Map<string, { name: string; count: number; total: number }>();

    filteredSales.forEach((s: any) => {
      const amt = Number(s.total || s.amount_paid || 0);
      const pm = (s.payment_method || "cash").toLowerCase();
      if (pm.includes("mpesa") || pm.includes("m-pesa")) mpesaTotal += amt;
      else if (pm.includes("credit") || pm.includes("debt")) creditTotal += amt;
      else if (pm.includes("card")) cardTotal += amt;
      else cashTotal += amt;

      const dt = new Date(s.sale_date || s.created_on || s.created_at);
      if (!isNaN(dt.getTime())) {
        const hr = dt.getHours();
        const prev = hourCounts.get(hr) || { count: 0, total: 0 };
        prev.count += 1;
        prev.total += amt;
        hourCounts.set(hr, prev);
      }

      const cashierName = s.cashier_name || s.staff_name || "Terminal Staff";
      const prevCashier = cashierMap.get(cashierName) || { name: cashierName, count: 0, total: 0 };
      prevCashier.count += 1;
      prevCashier.total += amt;
      cashierMap.set(cashierName, prevCashier);
    });

    const mpesaPct = totalRevenue > 0 ? Math.round((mpesaTotal / totalRevenue) * 100) : 0;
    const cashPct = totalRevenue > 0 ? Math.round((cashTotal / totalRevenue) * 100) : 0;
    const creditPct = totalRevenue > 0 ? Math.round((creditTotal / totalRevenue) * 100) : 0;
    const cardPct = totalRevenue > 0 ? Math.max(0, 100 - mpesaPct - cashPct - creditPct) : 0;

    const hourlySeries = Array.from({ length: 15 }, (_, idx) => idx + 7).map((hr) => {
      const entry = hourCounts.get(hr) || { count: 0, total: 0 };
      return {
        hour: `${String(hr).padStart(2, "0")}:00`,
        volume: entry.count,
        revenue: entry.total,
      };
    });

    const topCashiers = Array.from(cashierMap.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 4);

    return {
      count,
      totalRevenue: totalRevenue || (timeRange === "month" ? Number(stats?.kpis.total_sales || 0) : 0),
      avgTicket: avgTicket || (timeRange === "month" ? Number(stats?.kpis.avg_sale_value || 0) : 0),
      mpesaTotal,
      cashTotal,
      creditTotal,
      cardTotal,
      mpesaPct,
      cashPct,
      creditPct,
      cardPct,
      hourlySeries,
      topCashiers,
    };
  }, [filteredSales, stats, timeRange]);

  const kpis = [
    {
      label: "Revenue",
      value: `KES ${Math.round(metrics.totalRevenue).toLocaleString()}`,
      badge: `${stats?.kpis.sales_growth_pct || 0}%`,
      icon: DollarSign,
      iconBg: "bg-indigo-50 text-indigo-600 border-indigo-100",
      badgeBg: "bg-indigo-50 text-indigo-700 border-indigo-200",
    },
    {
      label: "Transactions",
      value: `${metrics.count}`,
      badge: timeRange,
      icon: Zap,
      iconBg: "bg-emerald-50 text-emerald-600 border-emerald-100",
      badgeBg: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    {
      label: "Avg. Basket",
      value: `KES ${Math.round(metrics.avgTicket).toLocaleString()}`,
      badge: "Per receipt",
      icon: ShoppingCart,
      iconBg: "bg-sky-50 text-sky-600 border-sky-100",
      badgeBg: "bg-sky-50 text-sky-700 border-sky-200",
    },
    {
      label: "M-Pesa",
      value: `KES ${Math.round(metrics.mpesaTotal).toLocaleString()}`,
      badge: `${metrics.mpesaPct}%`,
      icon: Smartphone,
      iconBg: "bg-emerald-50 text-emerald-600 border-emerald-100",
      badgeBg: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    {
      label: "Cash Drawer",
      value: `KES ${Math.round(metrics.cashTotal).toLocaleString()}`,
      badge: `${metrics.cashPct}%`,
      icon: Banknote,
      iconBg: "bg-amber-50 text-amber-600 border-amber-100",
      badgeBg: "bg-amber-50 text-amber-700 border-amber-200",
    },
    {
      label: "Credit / Growth",
      value: `KES ${Math.round(metrics.creditTotal).toLocaleString()}`,
      badge: `${metrics.creditPct}% share`,
      icon: TrendingUp,
      iconBg: "bg-rose-50 text-rose-600 border-rose-100",
      badgeBg: "bg-rose-50 text-rose-700 border-rose-200",
    },
  ];

  const trendData =
    stats?.trends.daily_sales.map((d) => ({
      name: d.label,
      revenue: Number(d.total) || 0,
    })) || [];

  const categoryData = stats?.trends.category_sales || [];

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-5 bg-[#f1f5f9] min-h-screen font-sans">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Header */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                Sales Intelligence &amp; Performance
              </h1>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live Telemetry
              </span>
            </div>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Real-time revenue curves, payment channels, peak hours, and cashier performance.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Link
              to="/sales"
              className="h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1.5 shadow-2xs transition-colors"
            >
              <ArrowLeft className="size-3.5" />
              <span>Sales Ledger</span>
            </Link>
            <button
              onClick={() => {
                refetchStats();
                refetchSales();
              }}
              className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 font-bold text-xs flex items-center gap-1.5 shadow-2xs cursor-pointer"
              title="Refresh telemetry"
            >
              <RefreshCw className="size-3.5" />
            </button>
            <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200/80">
              {(["today", "week", "month"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTimeRange(t)}
                  className={cn(
                    "px-3 py-1 rounded-lg text-xs font-bold capitalize transition-all cursor-pointer",
                    timeRange === t
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 6 Compact KPI Cards */}
        {isB2BOnly ? (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
              {[
                { label: "Active Leads", val: String(b2bStats.leadsCount), sub: `KES ${b2bStats.leadsValue.toLocaleString()}`, tone: "text-sky-700 bg-sky-50 border-sky-200" },
                { label: "Quoted Pipeline", val: `KES ${b2bStats.quotedValue.toLocaleString()}`, sub: `${b2bStats.quotesCount} Quotes`, tone: "text-purple-700 bg-purple-50 border-purple-200" },
                { label: "Customer LPOs", val: `KES ${b2bStats.lpoValue.toLocaleString()}`, sub: `${b2bStats.lposCount} Orders`, tone: "text-amber-700 bg-amber-50 border-amber-200" },
                { label: "Total Invoiced", val: `KES ${b2bStats.totalInvoiced.toLocaleString()}`, sub: `${b2bStats.invsCount} Invoices`, tone: "text-indigo-700 bg-indigo-50 border-indigo-200" },
                { label: "Collected Cash", val: `KES ${b2bStats.totalCollected.toLocaleString()}`, sub: "Payments Settled", tone: "text-emerald-700 bg-emerald-50 border-emerald-200" },
                { label: "Outstanding A/R", val: `KES ${b2bStats.totalOutstanding.toLocaleString()}`, sub: "Balance Due", tone: "text-rose-700 bg-rose-50 border-rose-200" },
              ].map((card) => (
                <div key={card.label} className={cn("rounded-2xl border p-3.5 shadow-2xs bg-white")}>
                  <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">{card.label}</div>
                  <div className="text-lg font-black text-slate-900 mt-1 tabular-nums">{card.val}</div>
                  <div className={cn("inline-block mt-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold border", card.tone)}>{card.sub}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="lg:col-span-2 bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-black text-slate-900">B2B Sales Pipeline Funnel (KES)</h3>
                    <p className="text-xs text-slate-500">Leads → Quotations → Customer LPOs → Invoices</p>
                  </div>
                  <button
                    onClick={() => setShowPipelineReport(true)}
                    className="px-3 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold cursor-pointer"
                  >
                    A/R Aging PDF
                  </button>
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={b2bStats.funnelData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="stage" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(v: any) => `KES ${Number(v || 0).toLocaleString()}`} />
                      <Bar dataKey="value" fill="#4f46e5" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs">
                <h3 className="text-sm font-black text-slate-900 mb-1">Invoice Status Mix</h3>
                <p className="text-xs text-slate-500 mb-3">Revenue split by billing status</p>
                <div className="h-56">
                  {b2bStats.statusData.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-xs text-slate-400">
                      No invoices recorded yet.
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={b2bStats.statusData} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75} paddingAngle={3}>
                          {b2bStats.statusData.map((_, idx) => (
                            <Cell key={idx} fill={MODERN_COLORS[idx % MODERN_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(v: any) => `KES ${Number(v || 0).toLocaleString()}`} />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-black text-slate-900">Recent Customer Invoices</h3>
                <Link to="/sales/invoices" className="text-xs font-bold text-indigo-600 hover:underline">
                  View All Invoices →
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-[10px] font-black uppercase text-slate-400">
                      <th className="py-2.5 px-3">Invoice #</th>
                      <th className="py-2.5 px-3">Client</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Total (KES)</th>
                      <th className="py-2.5 px-3 text-right">Paid (KES)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {b2bStats.recentInvoices.map((inv: any) => (
                      <tr key={inv.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-bold text-slate-900">{inv.invoice_number}</td>
                        <td className="py-2.5 px-3 text-slate-600">{inv.client_name || "Valued Client"}</td>
                        <td className="py-2.5 px-3 font-semibold">{inv.status}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold">{Number(inv.total || 0).toLocaleString()}</td>
                        <td className="py-2.5 px-3 text-right font-mono text-emerald-700 font-bold">{Number(inv.amount_paid || 0).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <PipelineReportModal
              open={showPipelineReport}
              onClose={() => setShowPipelineReport(false)}
              reportType="invoice_collections_aging"
              title="Invoicing, Collections & A/R Aging Report"
            />
          </>
        ) : (
        <>
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          {kpis.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div
                key={kpi.label}
                className="bg-white border border-slate-200/90 rounded-2xl p-3.5 shadow-2xs hover:shadow-sm transition-all flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <div className={cn("size-7 rounded-xl border flex items-center justify-center shrink-0", kpi.iconBg)}>
                    <Icon className="size-3.5" />
                  </div>
                  <span
                    className={cn(
                      "px-1.5 py-0.5 rounded-md text-[9px] font-extrabold uppercase tracking-wider border truncate",
                      kpi.badgeBg
                    )}
                  >
                    {kpi.badge}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    {kpi.label}
                  </span>
                  <div className="text-base font-black text-slate-900 tabular-nums tracking-tight truncate mt-0.5">
                    {kpi.value}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Charts Row 1: Revenue Curve & Category Breakdown */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Main Revenue Trajectory */}
          <div className="lg:col-span-2 bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Activity className="size-4 text-indigo-600" />
                  Revenue Performance Curve
                </h3>
                <p className="text-xs text-slate-400 font-medium mt-0.5">
                  Gross sales volume and revenue trajectory over the last 30 days
                </p>
              </div>
              <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-xl">
                Daily Aggregates
              </span>
            </div>

            <div className="h-[290px] w-full">
              {statsLoading ? (
                <div className="w-full h-full flex items-center justify-center animate-pulse bg-slate-50 rounded-2xl">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
                </div>
              ) : trendData.length === 0 ? (
                <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 text-xs">
                  <Activity className="size-8 opacity-20 mb-2" />
                  <span>No daily trajectory data yet</span>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: "#64748b", fontWeight: 600 }}
                      dy={8}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: "#64748b", fontWeight: 600 }}
                      tickFormatter={(val) => (val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val)}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        border: "none",
                        borderRadius: "14px",
                        color: "#fff",
                        fontSize: "12px",
                        boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.3)",
                      }}
                      formatter={(val: any) => [`KES ${Number(val).toLocaleString()}`, "Revenue"]}
                    />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#4f46e5"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#salesGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Category Share Donut */}
          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs flex flex-col justify-between">
            <div>
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <PieIcon className="size-4 text-emerald-600" />
                Category Mix
              </h3>
              <p className="text-xs text-slate-400 font-medium mt-0.5">
                Product category revenue contribution
              </p>
            </div>

            <div className="h-[260px] w-full my-auto">
              {statsLoading ? (
                <div className="w-full h-full flex items-center justify-center animate-pulse bg-slate-50 rounded-2xl" />
              ) : categoryData.length === 0 ? (
                <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 text-xs">
                  <PieIcon className="size-8 opacity-20 mb-2" />
                  <span>No category distribution data</span>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      innerRadius={65}
                      outerRadius={88}
                      paddingAngle={5}
                      dataKey="value"
                      nameKey="name"
                    >
                      {categoryData.map((_, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={MODERN_COLORS[index % MODERN_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        border: "none",
                        borderRadius: "12px",
                        color: "#fff",
                        fontSize: "12px",
                      }}
                      formatter={(val: any) => [`KES ${Number(val).toLocaleString()}`, "Share"]}
                    />
                    <Legend
                      verticalAlign="bottom"
                      iconType="circle"
                      formatter={(val) => <span className="text-xs font-semibold text-slate-600">{val}</span>}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>

        {/* Charts Row 2: Live Payment Channels & Peak Trading Hours */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Live Payment Channels Horizontal Bars */}
          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <CreditCard className="size-4 text-indigo-600" />
                  Payment Channels Distribution
                </h3>
                <p className="text-xs text-slate-400 font-medium mt-0.5">
                  Live split across M-Pesa, Cash Drawer, Card, and Credit
                </p>
              </div>
              <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-xl capitalize">
                {timeRange}
              </span>
            </div>

            <div className="space-y-4">
              {[
                {
                  label: "M-Pesa Mobile Money (C2B / STK)",
                  icon: Smartphone,
                  iconColor: "text-emerald-600",
                  barColor: "bg-emerald-500",
                  pct: metrics.mpesaPct,
                  amount: metrics.mpesaTotal,
                },
                {
                  label: "Physical Cash Drawer",
                  icon: Banknote,
                  iconColor: "text-slate-600",
                  barColor: "bg-slate-800",
                  pct: metrics.cashPct,
                  amount: metrics.cashTotal,
                },
                {
                  label: "Card / POS Terminal",
                  icon: CreditCard,
                  iconColor: "text-indigo-600",
                  barColor: "bg-indigo-500",
                  pct: metrics.cardPct,
                  amount: metrics.cardTotal,
                },
                {
                  label: "Customer Debt / Credit Ledger",
                  icon: CreditCard,
                  iconColor: "text-rose-600",
                  barColor: "bg-rose-500",
                  pct: metrics.creditPct,
                  amount: metrics.creditTotal,
                },
              ].map((ch) => {
                const ChIcon = ch.icon;
                return (
                  <div key={ch.label}>
                    <div className="flex justify-between items-center text-xs font-bold text-slate-700 mb-1.5">
                      <span className="flex items-center gap-1.5">
                        <ChIcon className={cn("size-3.5", ch.iconColor)} />
                        {ch.label}
                      </span>
                      <span className="tabular-nums text-slate-900">
                        KES {Math.round(ch.amount).toLocaleString()}{" "}
                        <span className="text-slate-400 font-semibold">({ch.pct}%)</span>
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div
                        className={cn("h-full rounded-full transition-all duration-700", ch.barColor)}
                        style={{ width: `${ch.pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live Peak Hours Trading */}
          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Clock className="size-4 text-amber-600" />
                  Peak Trading Hours
                </h3>
                <p className="text-xs text-slate-400 font-medium mt-0.5">
                  Actual transaction volume by hour of day
                </p>
              </div>
              <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-xl">
                {metrics.count} receipts
              </span>
            </div>

            <div className="h-[220px] w-full">
              {salesLoading ? (
                <div className="w-full h-full flex items-center justify-center animate-pulse bg-slate-50 rounded-2xl" />
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={metrics.hourlySeries}
                    margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis
                      dataKey="hour"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 10, fill: "#64748b", fontWeight: 600 }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      allowDecimals={false}
                      tick={{ fontSize: 10, fill: "#64748b", fontWeight: 600 }}
                    />
                    <Tooltip
                      cursor={{ fill: "rgba(79, 70, 229, 0.05)" }}
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        border: "none",
                        borderRadius: "12px",
                        color: "#fff",
                        fontSize: "12px",
                      }}
                      formatter={(val: any) => [`${val} transactions`, "Volume"]}
                    />
                    <Bar dataKey="volume" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>

        {/* Row 3: Recent Receipts & Top Staff */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Recent Sales Stream */}
          <div className="lg:col-span-2 bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xs">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Receipt className="size-4 text-indigo-600" />
                <h3 className="font-bold text-sm text-slate-900">Recent Receipts ({timeRange})</h3>
              </div>
              <Link
                to="/sales"
                className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
              >
                <span>Full Sales Ledger</span>
                <ArrowUpRight className="size-3.5" />
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 border-b border-slate-100 text-[10px] font-black uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="py-2.5 px-6">Receipt #</th>
                    <th className="py-2.5 px-4">Method</th>
                    <th className="py-2.5 px-4">Time</th>
                    <th className="py-2.5 px-6 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSales.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-10 text-center text-slate-400">
                        No sales recorded for this period.
                      </td>
                    </tr>
                  ) : (
                    filteredSales.slice(0, 5).map((sale: any) => (
                      <tr key={sale.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-6 font-bold text-slate-900 font-mono">
                          {sale.sale_number || `S-${sale.id}`}
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase bg-slate-100 text-slate-700 border border-slate-200">
                            {sale.payment_method || "cash"}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-500">
                          {new Date(sale.sale_date || sale.created_on).toLocaleString("en-GB", {
                            dateStyle: "short",
                            timeStyle: "short",
                          })}
                        </td>
                        <td className="py-3 px-6 text-right font-black text-slate-900 tabular-nums">
                          KES {Number(sale.total || sale.amount_paid || 0).toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Top Performing Cashiers */}
          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <Users className="size-4 text-indigo-600" />
                  Cashier Performance
                </h3>
                <p className="text-[11px] text-slate-400 font-medium">
                  Volume by terminal operator
                </p>
              </div>
            </div>

            {metrics.topCashiers.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                No cashier activity in this period.
              </div>
            ) : (
              <div className="space-y-2.5">
                {metrics.topCashiers.map((c, idx) => (
                  <div
                    key={c.name}
                    className="p-3 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="size-7 rounded-xl bg-indigo-100 text-indigo-700 text-[11px] font-black flex items-center justify-center shrink-0">
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{c.name}</p>
                        <p className="text-[10px] text-slate-400 font-semibold">
                          {c.count} transactions
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-black text-slate-900 tabular-nums shrink-0">
                      KES {Math.round(c.total).toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </>
      )}
      </div>
    </div>
  );
}
