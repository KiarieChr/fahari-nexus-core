import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useFinancials, useAutopostTransactions, useVerifyTransaction, useSyncSalesLedger } from "@/lib/api-financials";
import { FinancialsTable } from "@/components/financials/FinancialsTable";
import { FinancialsSummary } from "@/components/financials/FinancialsSummary";
import { Button } from "@/components/ui/button";
import { RefreshCcw, CheckCircle, Database, FileSpreadsheet, Plus, TrendingUp, Sliders } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/financials/")({
  component: FinancialsDashboard,
});

function FinancialsDashboard() {
  const [filter, setFilter] = useState("all");
  const { data, isLoading, refetch } = useFinancials({ status: filter !== "all" ? filter : undefined });
  const autopost = useAutopostTransactions();
  const verify = useVerifyTransaction();
  const syncSales = useSyncSalesLedger();

  const handleAutopost = () => {
    autopost.mutate(undefined, {
      onSuccess: () => toast.success("Transactions auto-posted successfully!"),
      onError: () => toast.error("Failed to auto-post transactions"),
    });
  };

  const handleSyncSales = () => {
    syncSales.mutate(undefined, {
      onSuccess: (res) => toast.success(`Synced ${res.synced_count || 0} sales transactions to the ledger.`),
      onError: () => toast.error("Failed to sync sales"),
    });
  };

  const handleVerify = (id: string | number) => {
    verify.mutate(id, {
      onSuccess: () => toast.success("Transaction verified and posted!"),
      onError: () => toast.error("Verification failed"),
    });
  };

  const transactions = Array.isArray(data) ? data : data?.results || [];

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 bg-[#f1f5f9] min-h-screen font-sans">
      {/* Executive Header */}
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              General Financial Ledger &amp; Cashflow
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Double-Entry Audit Sync
            </span>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1">
            Aggregate revenue, operational expenses, and reconcile ledger journal postings.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => refetch()}
            className="h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-2 shadow-2xs transition-colors cursor-pointer"
          >
            <RefreshCcw className="size-3.5 text-slate-500" />
            <span>Refresh</span>
          </button>
          <Link
            to="/financials/settings"
            className="h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-2 shadow-2xs transition-colors cursor-pointer"
          >
            <Sliders className="size-3.5 text-indigo-600" />
            <span>GL Configuration</span>
          </Link>
          <button
            onClick={handleSyncSales}
            disabled={syncSales.isPending}
            className="h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-2 shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
          >
            <Database className="size-3.5 text-indigo-600" />
            <span>Sync Sales Entries</span>
          </button>
          <button
            onClick={handleAutopost}
            disabled={autopost.isPending}
            className="h-10 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-2 shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
          >
            <CheckCircle className="size-3.5" />
            <span>Auto-Post Pending</span>
          </button>
        </div>
      </div>

      {/* Financials Summary Aurora Cards */}
      <FinancialsSummary data={transactions} />

      {/* Transactions Ledger */}
      <div className="space-y-4">
        <FinancialsTable
          data={transactions}
          isLoading={isLoading}
          onVerify={handleVerify}
          filter={filter}
          setFilter={setFilter}
        />
      </div>
    </div>
  );
}
