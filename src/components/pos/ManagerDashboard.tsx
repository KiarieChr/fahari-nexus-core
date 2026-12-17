import React, { useMemo, useState, useEffect } from "react";
import { Link } from "@tanstack/react-router";
import {
  UtensilsCrossed,
  ChefHat,
  Beer,
  Clock,
  Receipt,
  CheckCircle2,
  Flame,
  RefreshCw,
  ArrowUpRight,
  Users,
  Smartphone,
  Banknote,
  CreditCard,
} from "lucide-react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { cn } from "@/lib/utils";
import { useTables, useKDSTickets, useSales } from "@/lib/api-hooks";

const CHART_COLORS = ["#4f46e5", "#10b981", "#f59e0b", "#8b5cf6"];

export const ManagerDashboard: React.FC = () => {
  const { data: tablesData, isLoading: loadingTables, refetch: refetchTables } = useTables();
  const { data: ticketsData, isLoading: loadingTickets, refetch: refetchTickets } = useKDSTickets();
  const { data: salesData, isLoading: loadingSales, refetch: refetchSales } = useSales();
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const isLoading = loadingTables || loadingTickets || loadingSales;

  const tables = useMemo(() => {
    if (!tablesData) return [];
    return Array.isArray(tablesData) ? tablesData : tablesData.results || [];
  }, [tablesData]);

  const tickets = useMemo(() => {
    if (!ticketsData) return [];
    return Array.isArray(ticketsData) ? ticketsData : ticketsData.results || [];
  }, [ticketsData]);

  const restaurantSales = useMemo(() => {
    const raw = Array.isArray(salesData) ? salesData : salesData?.results || [];
    return raw.filter((s: any) => s.order_type === "dine_in" || !!s.table_number);
  }, [salesData]);

  // Floor & Session Metrics
  const floorMetrics = useMemo(() => {
    const inSessionTables = tables.filter(
      (t: any) => t.active_session || t.status === "occupied" || t.status === "billed"
    );
    const openTabTotal = inSessionTables.reduce(
      (sum: number, t: any) =>
        sum + Number(t.current_total ?? t.active_session?.total_amount ?? 0),
      0
    );
    const occupancyPct =
      tables.length > 0 ? Math.round((inSessionTables.length / tables.length) * 100) : 0;

    return {
      totalTables: tables.length,
      occupiedCount: inSessionTables.length,
      availableCount: Math.max(0, tables.length - inSessionTables.length),
      occupancyPct,
      openTabTotal,
      inSessionTables,
    };
  }, [tables]);

  // Kitchen & Bar Ticket Pipeline
  const kdsMetrics = useMemo(() => {
    const pending = tickets.filter((t: any) => t.status === "pending").length;
    const preparing = tickets.filter((t: any) => t.status === "preparing").length;
    const ready = tickets.filter((t: any) => t.status === "ready").length;
    const served = tickets.filter((t: any) => t.status === "served").length;
    const kitchenCount = tickets.filter((t: any) => t.station === "kitchen").length;
    const barCount = tickets.filter((t: any) => t.station === "bar").length;

    // Top ordered dishes from tickets
    const dishMap = new Map<string, { name: string; qty: number; station: string }>();
    tickets.forEach((t: any) => {
      if (t.status === "cancelled") return;
      (t.items || []).forEach((item: any) => {
        const name = item.product_name || item.name || "Dish";
        const prev = dishMap.get(name) || { name, qty: 0, station: t.station || "kitchen" };
        prev.qty += Number(item.quantity || 1);
        dishMap.set(name, prev);
      });
    });

    const topDishes = Array.from(dishMap.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);

    return {
      total: tickets.length,
      activeQueue: pending + preparing + ready,
      pending,
      preparing,
      ready,
      served,
      kitchenCount,
      barCount,
      topDishes,
    };
  }, [tickets]);

  // Settled Dine-In Sales Metrics
  const salesMetrics = useMemo(() => {
    const totalSettled = restaurantSales.reduce(
      (sum: number, s: any) => sum + Number(s.total || s.amount_paid || 0),
      0
    );
    const avgCheck =
      restaurantSales.length > 0 ? totalSettled / restaurantSales.length : 0;

    const methodMap = new Map<string, number>();
    restaurantSales.forEach((s: any) => {
      const m = (s.payment_method || "cash").toUpperCase();
      methodMap.set(m, (methodMap.get(m) || 0) + Number(s.total || s.amount_paid || 0));
    });

    const paymentMix = Array.from(methodMap.entries()).map(([name, value]) => ({
      name,
      value,
    }));

    return {
      count: restaurantSales.length,
      totalSettled,
      avgCheck,
      paymentMix,
    };
  }, [restaurantSales]);

  const formatSeatedTime = (openedAt?: string | null) => {
    if (!openedAt) return "In session";
    const diffMins = Math.max(0, Math.floor((nowMs - new Date(openedAt).getTime()) / 60000));
    if (diffMins < 1) return "< 1m";
    if (diffMins < 60) return `${diffMins}m`;
    return `${Math.floor(diffMins / 60)}h ${diffMins % 60}m`;
  };

  const handleRefreshAll = () => {
    refetchTables();
    refetchTickets();
    refetchSales();
  };

  if (isLoading) {
    return (
      <div className="h-screen bg-[#f1f5f9] flex flex-col items-center justify-center space-y-3 font-sans">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600" />
        <p className="text-xs text-slate-500 font-semibold">
          Loading restaurant service telemetry...
        </p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 bg-[#f1f5f9] min-h-screen overflow-y-auto font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Executive Restaurant Header */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-black uppercase tracking-widest text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-md border border-amber-200">
                Restaurant Operations
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Service Progress
              </span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-1">
              Floor &amp; Kitchen Performance
            </h1>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Real-time table turnover, open tabs, kitchen ticket throughput, and dine-in settlements.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={handleRefreshAll}
              className="h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-2 shadow-2xs cursor-pointer"
            >
              <RefreshCw className="size-3.5 text-slate-500" />
              <span>Refresh</span>
            </button>
            <Link
              to="/reports"
              className="h-10 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-2 shadow-2xs transition-colors"
            >
              <span>Full Food Cost Reports</span>
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        </div>

        {/* 4 Restaurant KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                Dine-In Settled
              </span>
              <div className="size-9 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center">
                <Receipt className="size-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-slate-900 tabular-nums">
              KES {salesMetrics.totalSettled.toLocaleString()}
            </div>
            <p className="text-[11px] text-slate-500 font-medium mt-1">
              {salesMetrics.count} closed checks • Avg KES {Math.round(salesMetrics.avgCheck).toLocaleString()}
            </p>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                Active Open Tabs
              </span>
              <div className="size-9 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center">
                <UtensilsCrossed className="size-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-indigo-700 tabular-nums">
              KES {floorMetrics.openTabTotal.toLocaleString()}
            </div>
            <p className="text-[11px] text-slate-500 font-medium mt-1">
              Unbilled &amp; billed balances across {floorMetrics.occupiedCount} tables
            </p>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                Floor Occupancy
              </span>
              <div className="size-9 rounded-xl bg-amber-50 text-amber-600 border border-amber-100 flex items-center justify-center">
                <Users className="size-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-slate-900 tabular-nums">
                {floorMetrics.occupiedCount}
              </span>
              <span className="text-xs font-bold text-slate-400">
                / {floorMetrics.totalTables} tables ({floorMetrics.occupancyPct}%)
              </span>
            </div>
            <div className="w-full bg-slate-100 h-1.5 rounded-full mt-2 overflow-hidden">
              <div
                className="bg-amber-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${floorMetrics.occupancyPct}%` }}
              />
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                Kitchen &amp; Bar Queue
              </span>
              <div className="size-9 rounded-xl bg-purple-50 text-purple-600 border border-purple-100 flex items-center justify-center">
                <ChefHat className="size-4" />
              </div>
            </div>
            <div className="text-2xl font-black text-slate-900 tabular-nums">
              {kdsMetrics.activeQueue} Active
            </div>
            <p className="text-[11px] text-slate-500 font-medium mt-1">
              {kdsMetrics.served} served • {kdsMetrics.kitchenCount} Kitchen / {kdsMetrics.barCount} Bar
            </p>
          </div>
        </div>

        {/* Middle Row: KDS Pipeline & Dine-In Payment Mix */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Kitchen & Bar Ticket Pipeline */}
          <div className="lg:col-span-2 bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Flame className="size-4 text-amber-500" />
                  Kitchen &amp; Bar Order Pipeline
                </h3>
                <p className="text-xs text-slate-400 font-medium mt-0.5">
                  Ticket progression from order placement to table service
                </p>
              </div>
              <span className="text-xs font-bold text-slate-500 bg-slate-100 px-3 py-1 rounded-xl">
                {kdsMetrics.total} Total Tickets
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: "Pending", count: kdsMetrics.pending, bg: "bg-amber-50 border-amber-200 text-amber-800" },
                { label: "Preparing", count: kdsMetrics.preparing, bg: "bg-indigo-50 border-indigo-200 text-indigo-800" },
                { label: "Ready", count: kdsMetrics.ready, bg: "bg-emerald-50 border-emerald-200 text-emerald-800" },
                { label: "Served", count: kdsMetrics.served, bg: "bg-slate-100 border-slate-200 text-slate-700" },
              ].map((stage) => (
                <div key={stage.label} className={cn("p-4 rounded-2xl border", stage.bg)}>
                  <div className="text-[10px] font-black uppercase tracking-wider opacity-75">
                    {stage.label}
                  </div>
                  <div className="text-2xl font-black tabular-nums mt-1">{stage.count}</div>
                </div>
              ))}
            </div>

            {/* Top Ordered Dishes Bar Chart */}
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3">
                Most Ordered Dishes &amp; Drinks
              </h4>
              {kdsMetrics.topDishes.length === 0 ? (
                <div className="py-10 text-center bg-slate-50 rounded-2xl border border-slate-200/70 text-xs text-slate-400">
                  No kitchen or bar orders recorded yet.
                </div>
              ) : (
                <div className="h-[200px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={kdsMetrics.topDishes}
                      layout="vertical"
                      margin={{ top: 0, right: 20, left: 10, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                      <XAxis type="number" hide />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={130}
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 11, fill: "#334155", fontWeight: 700 }}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#0f172a",
                          border: "none",
                          borderRadius: "12px",
                          color: "#fff",
                          fontSize: "12px",
                        }}
                        formatter={(val: any) => [`${val} portions`, "Ordered"]}
                      />
                      <Bar dataKey="qty" fill="#4f46e5" radius={[0, 8, 8, 0]} barSize={20} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Dine-In Settlement Mix */}
          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs flex flex-col justify-between">
            <div>
              <h3 className="text-base font-black text-slate-900">Dine-In Payment Mix</h3>
              <p className="text-xs text-slate-400 font-medium mt-0.5">
                How guests are settling restaurant checks
              </p>
            </div>

            {salesMetrics.paymentMix.length === 0 ? (
              <div className="py-14 text-center text-xs text-slate-400">
                No settled dine-in payments yet.
              </div>
            ) : (
              <>
                <div className="h-[200px] w-full my-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={salesMetrics.paymentMix}
                        innerRadius={55}
                        outerRadius={80}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {salesMetrics.paymentMix.map((_, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={CHART_COLORS[index % CHART_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val: any) => [`KES ${Number(val).toLocaleString()}`, "Settled"]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="space-y-2.5">
                  {salesMetrics.paymentMix.map((m, i) => (
                    <div
                      key={m.name}
                      className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-50 border border-slate-100"
                    >
                      <div className="flex items-center gap-2 font-bold text-slate-700">
                        <span
                          className="size-2.5 rounded-full"
                          style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }}
                        />
                        {m.name === "MPESA" ? (
                          <Smartphone className="size-3.5 text-emerald-600" />
                        ) : m.name === "CARD" ? (
                          <CreditCard className="size-3.5 text-indigo-600" />
                        ) : (
                          <Banknote className="size-3.5 text-slate-600" />
                        )}
                        <span>{m.name}</span>
                      </div>
                      <span className="font-black text-slate-900 tabular-nums">
                        KES {m.value.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Bottom Row: Live Occupied Tables & Active Dining Sessions */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xs">
          <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="size-2 rounded-full bg-amber-500 animate-pulse" />
              <h3 className="font-bold text-sm text-slate-900">
                Active Tables &amp; Dining Sessions ({floorMetrics.occupiedCount})
              </h3>
            </div>
            <span className="text-[11px] font-semibold text-slate-400">
              Live seated duration &amp; open tabs
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-100 text-[10px] font-black uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="py-3 px-6">Table</th>
                  <th className="py-3 px-4">Waiter / Staff</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Seated Duration</th>
                  <th className="py-3 px-6 text-right">Current Tab</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {floorMetrics.inSessionTables.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-400 font-medium">
                      <CheckCircle2 className="size-7 text-emerald-500/40 mx-auto mb-2" />
                      All tables are currently available.
                    </td>
                  </tr>
                ) : (
                  floorMetrics.inSessionTables.map((table: any) => {
                    const tabAmount = Number(
                      table.current_total ?? table.active_session?.total_amount ?? 0
                    );
                    const isBilled =
                      table.status === "billed" || table.active_session?.status === "billed";
                    return (
                      <tr key={table.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3.5 px-6 font-bold text-slate-900">
                          Table {table.table_number}
                          {table.name ? ` — ${table.name}` : ""}
                        </td>
                        <td className="py-3.5 px-4 text-slate-700 font-semibold">
                          {table.active_session?.waiter_name || "Floor Staff"}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={cn(
                              "inline-flex items-center px-2.5 py-0.5 rounded-lg text-[10px] font-bold border",
                              isBilled
                                ? "bg-purple-50 text-purple-700 border-purple-200"
                                : "bg-amber-50 text-amber-700 border-amber-200"
                            )}
                          >
                            {isBilled ? "Billed" : "Occupied"}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700">
                            <Clock className="size-3.5" />
                            {formatSeatedTime(table.active_session?.opened_at)}
                          </span>
                        </td>
                        <td className="py-3.5 px-6 text-right font-black text-slate-900 tabular-nums">
                          KES {tabAmount.toLocaleString()}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
