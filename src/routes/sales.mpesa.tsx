import { useState, useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Smartphone,
  Search,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCcw,
  ShieldAlert,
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
  const configs: Record<string, { label: string; color: string; icon: any }> = {
    success: {
      label: "Success",
      color: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
      icon: CheckCircle2,
    },
    pending: {
      label: "Pending",
      color: "bg-amber-500/10 text-amber-500 border-amber-500/20",
      icon: Clock,
    },
    failed: {
      label: "Failed",
      color: "bg-rose-500/10 text-rose-500 border-rose-500/20",
      icon: XCircle,
    },
    cancelled: {
      label: "Cancelled",
      color: "bg-zinc-500/10 text-zinc-500 border-zinc-500/20",
      icon: XCircle,
    },
  };

  const config = configs[status.toLowerCase()] || configs.pending;
  const Icon = config.icon;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-widest border",
        config.color,
      )}
    >
      <Icon className="size-3" />
      {config.label}
    </span>
  );
}

function MpesaTransactionsPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("all");
  const [showLimit, setShowLimit] = useState(50); // Added for "show X" functionality

  const { data: profile } = useUserProfile();

  const { data, isLoading, refetch, isFetching } = useMpesaTransactions();

  const transactions = useMemo(() => {
    if (!data) return [];
    let results = Array.isArray(data) ? data : (data as any).results || [];
    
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
      results = results.filter((tx: any) => 
        tx.phone_number?.toLowerCase().includes(s) ||
        tx.mpesa_receipt_number?.toLowerCase().includes(s) ||
        tx.checkout_request_id?.toLowerCase().includes(s)
      );
    }

    // Show Limit
    return results.slice(0, showLimit);
  }, [data, search, statusFilter, dateFilter, showLimit]);

  // Permission Check
  const hasPermission = useMemo(() => {
    if (!profile) return false;
    if (profile.is_owner || profile.is_superuser) return true;
    if (profile.role?.permissions?.some((p: any) => p.codename === 'view_mpesatransaction')) return true;
    return false;
  }, [profile]);

  if (!hasPermission && profile) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center h-full">
        <div className="size-16 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center mb-4">
          <ShieldAlert className="size-8" />
        </div>
        <h2 className="text-xl font-black tracking-tight text-foreground mb-2">Access Denied</h2>
        <p className="text-sm text-muted-foreground max-w-md">
          You do not have the required permissions to view M-Pesa transactions. Please contact your system administrator.
        </p>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden bg-background">
      {/* Header */}
      <div className="shrink-0 border-b border-border bg-card/30 backdrop-blur-md px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 sticky top-0 z-20">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-foreground flex items-center gap-3">
            <div className="p-2 bg-emerald-500/10 text-emerald-500 rounded-xl">
              <Smartphone className="size-6" />
            </div>
            M-Pesa Transactions
          </h1>
          <p className="text-xs font-medium text-muted-foreground mt-1 tracking-wide uppercase">
            STK Push and Callback Logs
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search phone or receipt..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-10 pl-9 pr-4 rounded-xl bg-background border border-border text-sm font-medium outline-none focus:border-emerald-500 transition-colors"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-10 px-3 rounded-xl bg-background border border-border text-sm font-medium outline-none focus:border-emerald-500"
          >
            <option value="all">All Statuses</option>
            <option value="success">Success</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="h-10 px-3 rounded-xl bg-background border border-border text-sm font-medium outline-none focus:border-emerald-500"
          >
            <option value="all">All Dates</option>
            <option value="today">Today</option>
            <option value="week">Past 7 Days</option>
            <option value="month">Past 30 Days</option>
          </select>
          <select
            value={showLimit}
            onChange={(e) => setShowLimit(Number(e.target.value))}
            className="h-10 px-3 rounded-xl bg-background border border-border text-sm font-medium outline-none focus:border-emerald-500"
          >
            <option value={10}>Show 10</option>
            <option value={50}>Show 50</option>
            <option value={100}>Show 100</option>
            <option value={500}>Show 500</option>
          </select>
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="h-10 px-4 rounded-xl bg-muted hover:bg-muted/80 text-foreground text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-colors disabled:opacity-50"
          >
            <RefreshCcw className={cn("size-4", isFetching && "animate-spin")} />
            Refresh
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto p-6">
        <div className="max-w-[1200px] mx-auto">
          {isLoading ? (
            <div className="py-24 flex justify-center">
              <div className="size-8 border-4 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
            </div>
          ) : transactions.length === 0 ? (
            <div className="py-24 text-center border-2 border-dashed border-border rounded-2xl bg-muted/20">
              <div className="size-16 rounded-2xl bg-muted/50 text-muted-foreground mx-auto flex items-center justify-center mb-4">
                <Smartphone className="size-8" />
              </div>
              <h3 className="text-lg font-bold text-foreground mb-1">No Transactions Found</h3>
              <p className="text-sm text-muted-foreground">
                There are no M-Pesa transactions matching your criteria.
              </p>
            </div>
          ) : (
            <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-muted/50 border-b border-border">
                      <th className="px-5 py-4 text-[10px] font-black uppercase tracking-widest text-muted-foreground whitespace-nowrap">
                        Date & Time
                      </th>
                      <th className="px-5 py-4 text-[10px] font-black uppercase tracking-widest text-muted-foreground whitespace-nowrap">
                        Phone Number
                      </th>
                      <th className="px-5 py-4 text-[10px] font-black uppercase tracking-widest text-muted-foreground whitespace-nowrap">
                        Amount
                      </th>
                      <th className="px-5 py-4 text-[10px] font-black uppercase tracking-widest text-muted-foreground whitespace-nowrap">
                        Receipt No
                      </th>
                      <th className="px-5 py-4 text-[10px] font-black uppercase tracking-widest text-muted-foreground whitespace-nowrap">
                        Status
                      </th>
                      <th className="px-5 py-4 text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                        Description
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {transactions.map((tx: any) => (
                      <tr key={tx.id} className="hover:bg-muted/20 transition-colors group">
                        <td className="px-5 py-4 whitespace-nowrap">
                          <div className="text-sm font-bold text-foreground">
                            {format(new Date(tx.created_on || tx.transaction_date), "MMM d, yyyy")}
                          </div>
                          <div className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                            {format(new Date(tx.created_on || tx.transaction_date), "h:mm:ss a")}
                          </div>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <div className="text-sm font-bold font-mono text-foreground">
                            {tx.phone_number}
                          </div>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <div className="text-sm font-black text-emerald-500">
                            KES {Number(tx.amount).toLocaleString()}
                          </div>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <div className="text-sm font-mono font-bold text-foreground">
                            {tx.mpesa_receipt_number || "-"}
                          </div>
                        </td>
                        <td className="px-5 py-4 whitespace-nowrap">
                          <StatusBadge status={tx.status} />
                        </td>
                        <td className="px-5 py-4 max-w-xs">
                          <div className="text-xs font-medium text-muted-foreground truncate" title={tx.result_desc || "No description"}>
                            {tx.result_desc || "-"}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
