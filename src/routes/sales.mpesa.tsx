import { useState, useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Smartphone,
  Search,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCcw,
  ShieldAlert,
  Calendar,
  DollarSign,
  TrendingUp,
  Receipt,
  ArrowLeft,
  ChevronRight,
} from "lucide-react";
import { useMpesaTransactions, useUserProfile } from "@/lib/api-hooks";
import { cn } from "@/lib/utils";
import { format } from "date-fns";

export const Route = createFileRoute("/sales/mpesa")({
  head: () => ({
    meta: [
      { title: "M-Pesa Transactions — Fahari Nexus" },
      { name: "description", content: "Historical M-Pesa STK push transactions." },
    ],
  }),
  component: MpesaTransactionsPage,
});

function StatusBadge({ status }: { status: string }) {
  const s = (status || "").toLowerCase();
  if (s === "success") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <span className="size-1.5 rounded-full bg-emerald-500" />
        Success
      </span>
    );
  }
  if (s === "pending") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
        <span className="size-1.5 rounded-full bg-amber-500 animate-pulse" />
        Pending
      </span>
    );
  }
  if (s === "failed") {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
        <span className="size-1.5 rounded-full bg-rose-500" />
        Failed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
      <span className="size-1.5 rounded-full bg-slate-400" />
      {status || "Cancelled"}
    </span>
  );
}

function MpesaTransactionsPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [showLimit, setShowLimit] = useState(50);

  const { data: profile } = useUserProfile();
  const { data, isLoading, refetch, isFetching } = useMpesaTransactions();

  const allTransactions = useMemo(() => {
    if (!data) return [];
    return Array.isArray(data) ? data : (data as any).results || [];
  }, [data]);

  const transactions = useMemo(() => {
    let results = allTransactions;

    // Status Filter
    if (statusFilter !== "all") {
      results = results.filter((tx: any) => tx.status?.toLowerCase() === statusFilter);
    }

    // Date Filter
    if (dateFilter !== "all") {
      const now = new Date();
      results = results.filter((tx: any) => {
        const txDate = new Date(tx.created_on || tx.transaction_date);
        if (dateFilter === "today") {
          return txDate.toDateString() === now.toDateString();
        }
        if (dateFilter === "week") {
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          return txDate >= weekAgo;
        }
        if (dateFilter === "month") {
          const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          return txDate >= monthAgo;
        }
        return true;
      });
    }

    // Search Filter
    if (search) {
      const s = search.toLowerCase();
      results = results.filter(
        (tx: any) =>
          tx.phone_number?.toLowerCase().includes(s) ||
          tx.mpesa_receipt_number?.toLowerCase().includes(s) ||
          tx.checkout_request_id?.toLowerCase().includes(s)
      );
    }

    return results.slice(0, showLimit);
  }, [allTransactions, search, statusFilter, dateFilter, showLimit]);

  // Telemetry Calculations
  const stats = useMemo(() => {
    const list = allTransactions || [];
    const successList = list.filter((t: any) => t.status?.toLowerCase() === "success");
    const totalCollected = successList.reduce((sum: number, t: any) => sum + (Number(t.amount) || 0), 0);
    const failedCount = list.filter(
      (t: any) => t.status?.toLowerCase() === "failed" || t.status?.toLowerCase() === "cancelled"
    ).length;
    const avgTicket = successList.length > 0 ? Math.round(totalCollected / successList.length) : 0;

    return {
      totalCollected,
      successCount: successList.length,
      failedCount,
      avgTicket,
      totalCount: list.length,
    };
  }, [allTransactions]);

  const hasPermission = useMemo(() => {
    if (!profile) return false;
    if (profile.is_owner || profile.is_superuser) return true;
    if (profile.role?.permissions?.some((p: any) => p.codename === "view_mpesatransaction"))
      return true;
    return false;
  }, [profile]);

  if (!hasPermission && profile) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center min-h-screen bg-[#f1f5f9]">
        <div className="size-16 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mb-4 border border-rose-200">
          <ShieldAlert className="size-8" />
        </div>
        <h2 className="text-xl font-black text-slate-900 mb-2">Access Denied</h2>
        <p className="text-xs text-slate-500 max-w-md font-medium">
          You do not have the required permissions to view M-Pesa transactions. Please contact your system administrator.
        </p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 bg-[#f1f5f9] min-h-screen font-sans">
      {/* Header */}
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              M-Pesa STK Push &amp; Reconciliations
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Safaricom Daraja API
            </span>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1">
            Real-time callback telemetry, checkout request IDs, and payment verification logs.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/sales"
            className="h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-2 shadow-2xs transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            <span>Sales Ledger</span>
          </Link>
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="h-10 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-2 shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCcw className={cn("size-3.5", isFetching && "animate-spin")} />
            <span>Refresh Feed</span>
          </button>
        </div>
      </div>

      {/* Telemetry Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Total M-Pesa Settled
          </span>
          <div className="mt-1">
            <span className="text-xl font-black text-emerald-600 tabular-nums">
              KES {stats.totalCollected.toLocaleString()}
            </span>
          </div>
          <span className="text-[11px] font-medium text-emerald-700 mt-1.5 flex items-center gap-1">
            <CheckCircle2 className="size-3" /> {stats.successCount} successful receipts
          </span>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            STK Success Rate
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-xl font-black text-slate-900">
              {stats.totalCount > 0 ? Math.round((stats.successCount / stats.totalCount) * 100) : 0}%
            </span>
            <span className="text-xs font-semibold text-slate-400">
              {stats.successCount} / {stats.totalCount}
            </span>
          </div>
          <span className="text-[11px] font-medium text-slate-500 mt-1.5 flex items-center gap-1">
            <Smartphone className="size-3 text-indigo-500" /> Direct Daraja push
          </span>
        </div>

        <div
          className={cn(
            "bg-white border rounded-2xl p-4 shadow-2xs",
            stats.failedCount > 0 ? "border-rose-300 bg-rose-50/20" : "border-slate-200/90"
          )}
        >
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Failed / Cancelled
          </span>
          <div className="flex items-baseline gap-2 mt-1">
            <span
              className={cn(
                "text-xl font-black",
                stats.failedCount > 0 ? "text-rose-600" : "text-slate-900"
              )}
            >
              {stats.failedCount}
            </span>
            <span className="text-xs font-semibold text-slate-400">Timeouts / Rejections</span>
          </div>
          <span
            className={cn(
              "text-[11px] font-medium mt-1.5 flex items-center gap-1",
              stats.failedCount > 0 ? "text-rose-700 font-bold" : "text-slate-400"
            )}
          >
            <XCircle className="size-3 text-rose-500" /> Cancelled or invalid PIN
          </span>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
            Average M-Pesa Spend
          </span>
          <div className="mt-1">
            <span className="text-xl font-black text-indigo-600 tabular-nums">
              KES {stats.avgTicket.toLocaleString()}
            </span>
          </div>
          <span className="text-[11px] font-medium text-slate-500 mt-1.5 flex items-center gap-1">
            <TrendingUp className="size-3 text-indigo-500" /> Per customer receipt
          </span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-4 sm:p-5 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Status Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
          {(["all", "success", "pending", "failed", "cancelled"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={cn(
                "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all capitalize cursor-pointer shadow-2xs",
                statusFilter === s ? "bg-slate-900 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              )}
            >
              {s === "all" ? "All Requests" : s}
            </button>
          ))}
        </div>

        {/* Date Filter & Search */}
        <div className="flex items-center gap-2.5">
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 outline-none cursor-pointer"
          >
            <option value="all">All Dates</option>
            <option value="today">Today</option>
            <option value="week">Past 7 Days</option>
            <option value="month">Past 30 Days</option>
          </select>

          <div className="relative group sm:w-64">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400 group-focus-within:text-indigo-600 transition-colors" />
            <input
              type="text"
              placeholder="Search phone or receipt..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 outline-none focus:bg-white focus:border-indigo-500 transition-all shadow-2xs"
            />
          </div>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3.5 px-4 sm:px-6">Timestamp</th>
                <th className="py-3.5 px-4">Phone Number</th>
                <th className="py-3.5 px-4">M-Pesa Receipt</th>
                <th className="py-3.5 px-4 text-right">Amount</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 sm:px-6">Callback Response</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto" />
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-slate-400">
                    <Smartphone className="size-8 mx-auto mb-2 opacity-30" />
                    <span>No M-Pesa transactions matching filter criteria</span>
                  </td>
                </tr>
              ) : (
                transactions.map((tx: any) => (
                  <tr key={tx.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 sm:px-6 whitespace-nowrap">
                      <div className="text-slate-800 font-semibold">
                        {format(new Date(tx.created_on || tx.transaction_date), "MMM d, yyyy")}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {format(new Date(tx.created_on || tx.transaction_date), "h:mm:ss a")}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-800">
                      {tx.phone_number}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-indigo-600 font-semibold">
                      {tx.mpesa_receipt_number || "PENDING"}
                    </td>
                    <td className="py-3.5 px-4 text-right font-black tabular-nums text-slate-900">
                      KES {Number(tx.amount).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={tx.status} />
                    </td>
                    <td className="py-3.5 px-4 sm:px-6 max-w-xs truncate text-[11px] text-slate-500" title={tx.result_desc || ""}>
                      {tx.result_desc || "Awaiting customer authorization PIN"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
