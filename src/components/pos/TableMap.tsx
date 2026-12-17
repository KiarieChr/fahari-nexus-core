import React, { useState, useMemo, useEffect } from "react";
import {
  Search,
  LayoutGrid,
  List,
  Bell,
  Flame,
  Clock,
  Users,
  CheckCircle2,
  UtensilsCrossed,
  ArrowRight,
  TrendingUp,
} from "lucide-react";
import { TableCard, ActiveOrdersInfo } from "./TableCard";
import { useTables, useKDSTickets, Table } from "@/lib/api-hooks";
import { cn } from "@/lib/utils";

interface TableMapProps {
  onTableClick: (tableNumber: string, status: string, assignedPin: string) => void;
}

export const TableMap: React.FC<TableMapProps> = ({ onTableClick }) => {
  const { data: tableData, isLoading } = useTables();
  const tables = tableData?.results || [];

  const { data: ticketsData } = useKDSTickets();
  const allTickets = ticketsData?.results || [];

  const [viewType, setViewType] = useState<"grid" | "list">("grid");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchTable, setSearchTable] = useState<string>("");
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);

  const getEffectiveStatus = (t: any) => {
    if (t.active_session && t.status === "available") {
      return t.active_session.status === "billed" ? "billed" : "occupied";
    }
    return t.status;
  };

  const formatSeatedTime = (openedAt?: string | null) => {
    if (!openedAt) return "In session";
    const diffMins = Math.max(0, Math.floor((nowMs - new Date(openedAt).getTime()) / 60000));
    if (diffMins < 1) return "< 1m seated";
    if (diffMins < 60) return `${diffMins}m seated`;
    return `${Math.floor(diffMins / 60)}h ${diffMins % 60}m seated`;
  };

  // Map active tickets per table
  const tableOrdersMap = useMemo(() => {
    const map = new Map<string, ActiveOrdersInfo>();

    tables.forEach((t) => {
      const tableTickets = allTickets.filter(
        (ticket: any) =>
          String(ticket.table_number) === String(t.table_number) &&
          ticket.status !== "cancelled" &&
          ticket.status !== "served"
      );

      const ticketCount = tableTickets.length;
      const pendingItemCount = tableTickets.reduce(
        (sum: number, ticket: any) => sum + (ticket.items?.length || 0),
        0
      );
      const hasReady = tableTickets.some((ticket: any) => ticket.status === "ready");
      const hasPreparing = tableTickets.some((ticket: any) => ticket.status === "preparing");
      const hasPending = tableTickets.some((ticket: any) => ticket.status === "pending");
      const kitchen = tableTickets.filter((ticket: any) => ticket.station === "kitchen").length;
      const bar = tableTickets.filter((ticket: any) => ticket.station === "bar").length;
      const sampleItems = tableTickets
        .flatMap((ticket: any) =>
          (ticket.items || []).map((i: any) => `${i.quantity}x ${i.product_name || i.name || "Item"}`)
        )
        .slice(0, 2);

      map.set(t.table_number, {
        ticketCount,
        pendingItemCount,
        hasReady,
        hasPreparing,
        hasPending,
        stationBreakdown: { kitchen, bar },
        sampleItems,
      });
    });

    return map;
  }, [tables, allTickets]);

  // Aggregate floor metrics
  const stats = useMemo(() => {
    const total = tables.length;
    const available = tables.filter((t) => getEffectiveStatus(t) === "available").length;
    const occupied = tables.filter((t) => {
      const eff = getEffectiveStatus(t);
      return eff === "occupied" || eff === "billed";
    }).length;
    const billed = tables.filter((t) => getEffectiveStatus(t) === "billed").length;
    const readyOrders = Array.from(tableOrdersMap.values()).filter((o) => o.hasReady).length;
    const cookingOrders = Array.from(tableOrdersMap.values()).filter((o) => o.hasPreparing).length;

    const totalRevenue = tables.reduce((sum, t) => {
      const bill = t.current_total ?? (t.active_session as any)?.total_amount ?? 0;
      return sum + Number(bill);
    }, 0);

    return {
      total,
      available,
      occupied,
      billed,
      readyOrders,
      cookingOrders,
      totalRevenue,
      occupancyRate: total > 0 ? Math.round((occupied / total) * 100) : 0,
    };
  }, [tables, tableOrdersMap]);

  // Filtered tables list
  const filteredTables = useMemo(() => {
    return tables.filter((t) => {
      const orders = tableOrdersMap.get(t.table_number);
      const effStatus = getEffectiveStatus(t);
      let matchesFilter = true;

      if (statusFilter === "all") matchesFilter = true;
      else if (statusFilter === "ready") matchesFilter = !!orders?.hasReady;
      else if (statusFilter === "cooking") matchesFilter = !!orders?.hasPreparing;
      else if (statusFilter === "occupied") matchesFilter = effStatus === "occupied" || effStatus === "billed";
      else matchesFilter = effStatus === statusFilter;

      const matchesSearch =
        t.table_number.toLowerCase().includes(searchTable.toLowerCase()) ||
        (t.name && t.name.toLowerCase().includes(searchTable.toLowerCase()));

      return matchesFilter && matchesSearch;
    });
  }, [tables, statusFilter, searchTable, tableOrdersMap]);

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 bg-[#f1f5f9] min-h-screen font-sans">
      {/* Live Floor Executive Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Occupancy
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-xl font-black text-slate-900">{stats.occupied}</span>
            <span className="text-xs font-semibold text-slate-400">/ {stats.total} Tables</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-2 overflow-hidden">
            <div
              className="bg-amber-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${stats.occupancyRate}%` }}
            />
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Available Tables
          </span>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-xl font-black text-emerald-600">{stats.available}</span>
            <span className="text-xs font-semibold text-slate-400">Ready to seat</span>
          </div>
          <span className="text-[11px] font-medium text-emerald-600 mt-1.5 flex items-center gap-1">
            <CheckCircle2 className="size-3" /> Ready for walk-ins
          </span>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Kitchen Cooking
          </span>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-xl font-black text-amber-600">{stats.cookingOrders}</span>
            <span className="text-xs font-semibold text-slate-400">Active Tables</span>
          </div>
          <span className="text-[11px] font-medium text-amber-700 mt-1.5 flex items-center gap-1">
            <Flame className="size-3 text-amber-500 animate-pulse" /> Orders in preparation
          </span>
        </div>

        <div
          className={cn(
            "bg-white border rounded-2xl p-4 shadow-2xs transition-all",
            stats.readyOrders > 0
              ? "border-emerald-400 ring-2 ring-emerald-400/20 bg-emerald-50/20"
              : "border-slate-200/90"
          )}
        >
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Orders Ready to Serve
          </span>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span
              className={cn(
                "text-xl font-black",
                stats.readyOrders > 0 ? "text-emerald-600 animate-pulse" : "text-slate-400"
              )}
            >
              {stats.readyOrders}
            </span>
            <span className="text-xs font-semibold text-slate-400">On Kitchen Pass</span>
          </div>
          <span
            className={cn(
              "text-[11px] font-medium mt-1.5 flex items-center gap-1",
              stats.readyOrders > 0 ? "text-emerald-700 font-bold" : "text-slate-400"
            )}
          >
            <Bell className={cn("size-3", stats.readyOrders > 0 && "animate-bounce text-emerald-600")} />
            {stats.readyOrders > 0 ? "Prompt server pickup!" : "No pending pickups"}
          </span>
        </div>

        <div className="col-span-2 lg:col-span-1 bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Live Floor Tab Total
          </span>
          <div className="mt-1">
            <span className="text-xl font-black text-slate-900 tabular-nums">
              KES {stats.totalRevenue.toLocaleString()}
            </span>
          </div>
          <span className="text-[11px] font-medium text-slate-500 mt-1.5 flex items-center gap-1">
            <TrendingUp className="size-3 text-indigo-500" /> Active unbilled / billed
          </span>
        </div>
      </div>

      {/* Header & Controls */}
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Restaurant Table Layout
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live Floor & KDS Sync
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 mt-3.5">
            <button
              onClick={() => setStatusFilter("all")}
              className={cn(
                "px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer",
                statusFilter === "all"
                  ? "bg-slate-900 text-white shadow-2xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              )}
            >
              All ({stats.total})
            </button>
            <button
              onClick={() => setStatusFilter("available")}
              className={cn(
                "px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5",
                statusFilter === "available"
                  ? "bg-emerald-600 text-white shadow-2xs"
                  : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200"
              )}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Available ({stats.available})
            </button>
            <button
              onClick={() => setStatusFilter("occupied")}
              className={cn(
                "px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5",
                statusFilter === "occupied"
                  ? "bg-amber-600 text-white shadow-2xs"
                  : "bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200"
              )}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> Occupied ({stats.occupied})
            </button>
            <button
              onClick={() => setStatusFilter("billed")}
              className={cn(
                "px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5",
                statusFilter === "billed"
                  ? "bg-purple-600 text-white shadow-2xs"
                  : "bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200"
              )}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-purple-500" /> Billed ({stats.billed})
            </button>
            {stats.readyOrders > 0 && (
              <button
                onClick={() => setStatusFilter("ready")}
                className={cn(
                  "px-3 py-1 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 animate-pulse",
                  statusFilter === "ready"
                    ? "bg-emerald-500 text-white shadow-sm"
                    : "bg-emerald-100 text-emerald-900 border border-emerald-300"
                )}
              >
                <Bell className="size-3" /> Ready to Serve ({stats.readyOrders})
              </button>
            )}
            {stats.cookingOrders > 0 && (
              <button
                onClick={() => setStatusFilter("cooking")}
                className={cn(
                  "px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5",
                  statusFilter === "cooking"
                    ? "bg-amber-700 text-white shadow-2xs"
                    : "bg-amber-100/70 text-amber-800 hover:bg-amber-100 border border-amber-300"
                )}
              >
                <Flame className="size-3 text-amber-600" /> Kitchen Prep ({stats.cookingOrders})
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative group flex-1 sm:w-64">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-indigo-600 transition-colors" />
            <input
              type="text"
              value={searchTable}
              onChange={(e) => setSearchTable(e.target.value)}
              placeholder="Search table # or name..."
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
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewType("list")}
              className={cn(
                "p-1.5 rounded-lg transition-all cursor-pointer",
                viewType === "list" ? "bg-white text-slate-900 shadow-2xs font-bold" : "text-slate-400 hover:text-slate-700"
              )}
              title="List View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Table Grid or List View */}
      {viewType === "grid" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {isLoading ? (
            <div className="col-span-full h-64 flex items-center justify-center">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600" />
            </div>
          ) : filteredTables.length === 0 ? (
            <div className="col-span-full h-48 bg-white rounded-3xl border border-slate-200/90 flex flex-col items-center justify-center text-slate-400 text-xs">
              <UtensilsCrossed className="size-8 opacity-25 mb-2" />
              <span>No tables match the selected filter</span>
            </div>
          ) : (
            filteredTables.map((table) => {
              const orders = tableOrdersMap.get(table.table_number);
              const sessionTotal = table.current_total ?? (table.active_session as any)?.total_amount ?? 0;
              const effStatus = getEffectiveStatus(table);

              return (
                <TableCard
                  key={table.id}
                  id={table.id.toString()}
                  tableNumber={table.table_number}
                  tableName={table.name}
                  status={effStatus as any}
                  capacity={table.capacity}
                  activeOrders={orders}
                  activeSession={
                    table.active_session
                      ? {
                          id: table.active_session.id,
                          sessionNumber: table.active_session.session_number,
                          startTime: table.active_session.opened_at || table.active_session.created_at,
                          totalAmount: Number(sessionTotal),
                          waiterName: table.active_session.waiter_name || table.active_session.server_name || "Floor Staff",
                          status: table.active_session.status,
                        }
                      : undefined
                  }
                  onClick={() =>
                    onTableClick(
                      table.table_number,
                      effStatus,
                      table.current_pin || table.assigned_pin || "1234"
                    )
                  }
                />
              );
            })
          )}
        </div>
      ) : (
        /* List View */
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-4 sm:px-6">Table</th>
                  <th className="py-3.5 px-4">Capacity</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Dining Session</th>
                  <th className="py-3.5 px-4">Active Orders / Kitchen</th>
                  <th className="py-3.5 px-4 text-right">Current Tab</th>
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
                ) : filteredTables.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      No tables found matching criteria.
                    </td>
                  </tr>
                ) : (
                  filteredTables.map((table) => {
                    const orders = tableOrdersMap.get(table.table_number);
                    const sessionTotal = table.current_total ?? (table.active_session as any)?.total_amount ?? 0;
                    const effStatus = getEffectiveStatus(table);
                    const isOccupied = effStatus === "occupied" || effStatus === "billed";

                    return (
                      <tr
                        key={table.id}
                        onClick={() =>
                          onTableClick(
                            table.table_number,
                            effStatus,
                            table.current_pin || table.assigned_pin || "1234"
                          )
                        }
                        className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                      >
                        <td className="py-3.5 px-4 sm:px-6 font-bold text-slate-900">
                          <div className="flex items-center gap-3">
                            <span className="size-9 rounded-xl bg-slate-900 text-white font-black flex items-center justify-center text-xs shadow-xs">
                              {table.table_number}
                            </span>
                            <div>
                              <span>{table.name || `Table ${table.table_number}`}</span>
                              {table.active_session?.session_number && (
                                <span className="block text-[10px] font-mono text-slate-400">
                                  #{table.active_session.session_number.slice(-4)}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-500">
                          <span className="flex items-center gap-1 text-[11px]">
                            <Users className="size-3 text-slate-400" />
                            {table.capacity} Seats
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border",
                              effStatus === "available"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : effStatus === "occupied"
                                ? "bg-amber-50 text-amber-800 border-amber-200"
                                : effStatus === "billed"
                                ? "bg-purple-50 text-purple-800 border-purple-200"
                                : "bg-slate-100 text-slate-700 border-slate-200"
                            )}
                          >
                            <span
                              className={cn(
                                "size-1.5 rounded-full",
                                effStatus === "available"
                                  ? "bg-emerald-500"
                                  : effStatus === "occupied"
                                  ? "bg-amber-500"
                                  : effStatus === "billed"
                                  ? "bg-purple-500"
                                  : "bg-slate-400"
                              )}
                            />
                            {effStatus === "occupied"
                              ? "Occupied"
                              : effStatus === "billed"
                              ? "Billed"
                              : effStatus === "available"
                              ? "Available"
                              : effStatus}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          {isOccupied && table.active_session ? (
                            <div className="text-[11px]">
                              <span className="font-bold text-slate-800 block">
                                {table.active_session.waiter_name || "Floor Staff"}
                              </span>
                              <span className="text-[10px] text-amber-700 font-semibold flex items-center gap-1">
                                <Clock className="size-2.5" />
                                {formatSeatedTime(table.active_session.opened_at)}
                              </span>
                            </div>
                          ) : (
                            <span className="text-slate-400 text-[11px]">—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          {orders && orders.ticketCount > 0 ? (
                            orders.hasReady ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500 text-white font-bold text-[10px] shadow-xs animate-pulse">
                                <Bell className="size-3 animate-bounce" />
                                Ready to Serve
                              </span>
                            ) : orders.hasPreparing ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 font-bold text-[10px]">
                                <Flame className="size-3 text-amber-500" />
                                Kitchen Cooking ({orders.pendingItemCount} items)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-sky-50 border border-sky-200 text-sky-800 font-semibold text-[10px]">
                                <Clock className="size-3 text-sky-500" />
                                {orders.ticketCount} KOT Queued
                              </span>
                            )
                          ) : isOccupied ? (
                            <span className="text-slate-400 text-[11px] flex items-center gap-1">
                              <UtensilsCrossed className="size-3" /> All served
                            </span>
                          ) : (
                            <span className="text-slate-400 text-[11px]">Idle</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right font-black tabular-nums text-slate-900">
                          {sessionTotal > 0 ? `KES ${Number(sessionTotal).toLocaleString()}` : "—"}
                        </td>
                        <td className="py-3.5 px-4 sm:px-6 text-right">
                          <button className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 group-hover:text-indigo-800 bg-indigo-50 group-hover:bg-indigo-100 px-3 py-1 rounded-xl transition-all">
                            <span>{isOccupied ? "Manage" : "Seat"}</span>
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

      {/* Floating Bottom Legend */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-white/95 backdrop-blur-md border border-slate-200/90 px-6 py-2.5 rounded-full shadow-lg flex items-center gap-6 text-[11px] font-bold text-slate-600 z-20">
        <div className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-emerald-500" />
          <span>Available</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-amber-500" />
          <span>Occupied</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-purple-500" />
          <span>Billed</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-emerald-700">Orders Ready 🔔</span>
        </div>
      </div>
    </div>
  );
};
