import React, { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useProfitAndLoss, downloadFinancialPdf } from "@/lib/api-financials";
import { useCompany } from "@/lib/api-hooks";
import { Skeleton } from "@/components/ui/skeleton";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  FileSpreadsheet,
  ArrowUpRight,
  ArrowDownRight,
  PieChart as PieIcon,
  Receipt,
  Scale,
  Calendar,
  ChevronLeft,
  Building2,
  Printer,
  RefreshCcw,
  ShieldCheck,
  Download,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/financials/profit-and-loss")({
  head: () => ({
    meta: [
      { title: "Profit & Loss Statement — Fahari Nexus" },
      { name: "description", content: "Comprehensive income and expenditure statement with real-time audit ledger sync." },
    ],
  }),
  component: ProfitAndLossReport,
});

function ProfitAndLossReport() {
  const { data, isLoading, refetch } = useProfitAndLoss();
  const { data: companyProfile } = useCompany();
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      await downloadFinancialPdf("/api/v1/accounting/reports/profit-and-loss/", "profit_and_loss.pdf");
    } catch {
      toast.error("Failed to download Profit & Loss PDF");
    } finally {
      setDownloadingPdf(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-full bg-[#f1f5f9] p-6 max-w-7xl mx-auto space-y-6">
        <Skeleton className="h-14 w-1/3 rounded-2xl" />
        <div className="grid gap-4 md:grid-cols-3">
          <Skeleton className="h-36 rounded-3xl" />
          <Skeleton className="h-36 rounded-3xl" />
          <Skeleton className="h-36 rounded-3xl" />
        </div>
        <Skeleton className="h-96 rounded-3xl" />
      </div>
    );
  }

  const report = data?.report || { revenue: [], expenses: [], total_revenue: 0, total_expenses: 0, net_profit: 0 };
  const company = report.company || companyProfile || { name: "Landmark Stores", tax_id: "P051234567Z", currency: "KES" };
  const netProfit = Number(report.net_profit) || 0;
  const isProfitable = netProfit >= 0;
  const profitMargin = report.total_revenue > 0 ? ((netProfit / report.total_revenue) * 100).toFixed(1) : "0.0";
  const currencyCode = company.currency || "KES";

  return (
    <div className="min-h-full bg-[#f1f5f9] p-4 sm:p-6 md:p-8 space-y-6 animate-in fade-in duration-300 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Navigation & Title Header */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/financials"
              className="size-10 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors shadow-2xs"
              title="Back to Financials Hub"
            >
              <ChevronLeft className="size-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100 flex items-center gap-1">
                  <Building2 className="size-3" />
                  {company.name || "Landmark Stores"}
                </span>
                <span className="text-xs text-slate-400 font-semibold">• Live Fiscal Ledger</span>
                {company.tax_id && (
                  <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                    KRA PIN: {company.tax_id}
                  </span>
                )}
              </div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-0.5">
                Profit & Loss Statement
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-500 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200/80 flex items-center gap-1.5">
              <Calendar className="size-3.5 text-slate-400" />
              Year to Date (YTD)
            </span>
            <button
              onClick={() => refetch()}
              className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
              title="Refresh ledger totals"
            >
              <RefreshCcw className="size-3 text-slate-500" />
              <span>Refresh</span>
            </button>
            <button
              onClick={handleDownloadPdf}
              disabled={downloadingPdf}
              className="h-9 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer disabled:opacity-60"
            >
              {downloadingPdf ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}
              <span>Download PDF</span>
            </button>
            <button
              onClick={() => window.print()}
              className="h-9 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
            >
              <Printer className="size-3.5" />
              <span>Print Statement</span>
            </button>
          </div>
        </div>

        {/* 3 Aurora KPI Metric Cards */}
        <div className="grid gap-4 md:grid-cols-3">
          {/* Revenue Card */}
          <div className="relative overflow-hidden bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs flex flex-col justify-between">
            <div className="absolute -top-10 -right-10 w-28 h-28 bg-emerald-500/20 rounded-full blur-2xl pointer-events-none" />
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                Operating Inflow
              </span>
              <div className="size-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100 shadow-2xs">
                <TrendingUp className="size-5" />
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black text-slate-900 tabular-nums">
                {currencyCode} {Number(report.total_revenue).toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
              <div className="flex items-center gap-1.5 mt-2">
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                  <ArrowUpRight className="size-3" />
                  Total Revenue
                </span>
                <span className="text-xs text-slate-400 font-medium">from sales & fees</span>
              </div>
            </div>
          </div>

          {/* Expenses Card */}
          <div className="relative overflow-hidden bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs flex flex-col justify-between">
            <div className="absolute -top-10 -right-10 w-28 h-28 bg-rose-500/20 rounded-full blur-2xl pointer-events-none" />
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                Operating Outflow
              </span>
              <div className="size-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-100 shadow-2xs">
                <TrendingDown className="size-5" />
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black text-slate-900 tabular-nums">
                {currencyCode} {Number(report.total_expenses).toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
              <div className="flex items-center gap-1.5 mt-2">
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 flex items-center gap-1">
                  <ArrowDownRight className="size-3" />
                  Total Expenses
                </span>
                <span className="text-xs text-slate-400 font-medium">utilities, COGS, ops</span>
              </div>
            </div>
          </div>

          {/* Net Profit Card */}
          <div className="relative overflow-hidden bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs flex flex-col justify-between">
            <div
              className={cn(
                "absolute -top-10 -right-10 w-28 h-28 rounded-full blur-2xl pointer-events-none",
                isProfitable ? "bg-indigo-500/20" : "bg-rose-500/20"
              )}
            />
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                Net Operating Balance
              </span>
              <div
                className={cn(
                  "size-10 rounded-2xl flex items-center justify-center border shadow-2xs",
                  isProfitable ? "bg-indigo-50 text-indigo-600 border-indigo-100" : "bg-rose-50 text-rose-600 border-rose-100"
                )}
              >
                <Scale className="size-5" />
              </div>
            </div>
            <div>
              <div
                className={cn(
                  "text-2xl sm:text-3xl font-black tabular-nums",
                  isProfitable ? "text-indigo-600" : "text-rose-600"
                )}
              >
                {currencyCode} {netProfit.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
              <div className="flex items-center gap-1.5 mt-2">
                <span
                  className={cn(
                    "text-[10px] font-extrabold px-2 py-0.5 rounded-md border",
                    isProfitable
                      ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                      : "bg-rose-50 text-rose-700 border-rose-200"
                  )}
                >
                  {profitMargin}% Net Margin
                </span>
                <span className="text-xs text-slate-400 font-medium">
                  {isProfitable ? "Profitable fiscal performance" : "Net deficit"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Detailed Statement Breakdown Grids */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Revenue Ledger */}
          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xs flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="size-2 rounded-full bg-emerald-500" />
                <h3 className="font-bold text-sm text-slate-900">Revenue Breakdown</h3>
              </div>
              <span className="text-xs font-bold text-emerald-600 tabular-nums">
                {currencyCode} {Number(report.total_revenue).toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>

            <div className="p-0 flex-1 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 font-black uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-6">Income Account / Category</th>
                    <th className="py-3 px-6 text-right">Recognized Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.revenue.length === 0 ? (
                    <tr>
                      <td colSpan={2} className="py-8 text-center text-slate-400 font-medium">
                        No revenue entries recorded for this period.
                      </td>
                    </tr>
                  ) : (
                    report.revenue.map((item: any, idx: number) => (
                      <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-6 font-bold text-slate-800 flex items-center gap-2">
                          <Receipt className="size-3.5 text-slate-400 shrink-0" />
                          {item.category}
                        </td>
                        <td className="py-3 px-6 text-right font-black tabular-nums text-slate-900">
                          {currencyCode} {parseFloat(item.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Expense Ledger */}
          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xs flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="size-2 rounded-full bg-rose-500" />
                <h3 className="font-bold text-sm text-slate-900">Expense Breakdown</h3>
              </div>
              <span className="text-xs font-bold text-rose-600 tabular-nums">
                {currencyCode} {Number(report.total_expenses).toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>

            <div className="p-0 flex-1 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 font-black uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-6">Expense Account / Category</th>
                    <th className="py-3 px-6 text-right">Recognized Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.expenses.length === 0 ? (
                    <tr>
                      <td colSpan={2} className="py-8 text-center text-slate-400 font-medium">
                        No expense entries recorded for this period.
                      </td>
                    </tr>
                  ) : (
                    report.expenses.map((item: any, idx: number) => (
                      <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-6 font-bold text-slate-800 flex items-center gap-2">
                          <FileSpreadsheet className="size-3.5 text-slate-400 shrink-0" />
                          {item.category}
                        </td>
                        <td className="py-3 px-6 text-right font-black tabular-nums text-slate-900">
                          {currencyCode} {parseFloat(item.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}