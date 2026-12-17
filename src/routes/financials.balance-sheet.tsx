import React, { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useBalanceSheet, downloadFinancialPdf } from "@/lib/api-financials";
import { useCompany } from "@/lib/api-hooks";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Landmark,
  ShieldCheck,
  Coins,
  ChevronLeft,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Building,
  CreditCard,
  Wallet,
  Building2,
  Printer,
  RefreshCcw,
  Download,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/financials/balance-sheet")({
  head: () => ({
    meta: [
      { title: "Balance Sheet — Fahari Nexus" },
      { name: "description", content: "Statement of financial position: assets, liabilities, and owner equity." },
    ],
  }),
  component: BalanceSheetReport,
});

function BalanceSheetReport() {
  const { data, isLoading, refetch } = useBalanceSheet();
  const { data: companyProfile } = useCompany();
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      await downloadFinancialPdf("/api/v1/accounting/reports/balance-sheet/", "balance_sheet.pdf");
    } catch {
      toast.error("Failed to download Balance Sheet PDF");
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

  const report = data?.report || { assets: [], liabilities: [], equity: [], total_assets: 0, total_liabilities: 0, total_equity: 0 };
  const company = report.company || companyProfile || { name: "Landmark Stores", tax_id: "P051234567Z", currency: "KES" };
  const totalAssets = Number(report.total_assets) || 0;
  const totalLiab = Number(report.total_liabilities) || 0;
  const totalEquity = Number(report.total_equity) || 0;
  const isBalanced = Math.abs(totalAssets - (totalLiab + totalEquity)) < 1;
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
                <span className="text-xs text-slate-400 font-semibold">• eTIMS & Double-Entry Ledger</span>
                {company.tax_id && (
                  <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                    KRA PIN: {company.tax_id}
                  </span>
                )}
              </div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight mt-0.5">
                Balance Sheet
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={cn(
                "text-xs font-bold px-3 py-1.5 rounded-xl border flex items-center gap-1.5",
                isBalanced
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-amber-50 text-amber-700 border-amber-200"
              )}
            >
              {isBalanced ? (
                <>
                  <CheckCircle2 className="size-3.5 text-emerald-600" />
                  Assets = Liabilities + Equity
                </>
              ) : (
                <>
                  <AlertCircle className="size-3.5 text-amber-600" />
                  Audit Verification Pending
                </>
              )}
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
          {/* Total Assets Card */}
          <div className="relative overflow-hidden bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs flex flex-col justify-between">
            <div className="absolute -top-10 -right-10 w-28 h-28 bg-blue-500/20 rounded-full blur-2xl pointer-events-none" />
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                Total Economic Resources
              </span>
              <div className="size-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100 shadow-2xs">
                <Landmark className="size-5" />
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black text-slate-900 tabular-nums">
                {currencyCode} {totalAssets.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
              <div className="flex items-center gap-1.5 mt-2">
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                  Total Assets
                </span>
                <span className="text-xs text-slate-400 font-medium">Cash, inventory & bank</span>
              </div>
            </div>
          </div>

          {/* Total Liabilities Card */}
          <div className="relative overflow-hidden bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs flex flex-col justify-between">
            <div className="absolute -top-10 -right-10 w-28 h-28 bg-rose-500/20 rounded-full blur-2xl pointer-events-none" />
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                Total Obligations
              </span>
              <div className="size-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-100 shadow-2xs">
                <Coins className="size-5" />
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black text-slate-900 tabular-nums">
                {currencyCode} {totalLiab.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
              <div className="flex items-center gap-1.5 mt-2">
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200">
                  Total Liabilities
                </span>
                <span className="text-xs text-slate-400 font-medium">Payables & short-term debt</span>
              </div>
            </div>
          </div>

          {/* Owner's Equity Card */}
          <div className="relative overflow-hidden bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs flex flex-col justify-between">
            <div className="absolute -top-10 -right-10 w-28 h-28 bg-emerald-500/20 rounded-full blur-2xl pointer-events-none" />
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                Net Worth & Capital
              </span>
              <div className="size-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100 shadow-2xs">
                <ShieldCheck className="size-5" />
              </div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-black text-slate-900 tabular-nums">
                {currencyCode} {totalEquity.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </div>
              <div className="flex items-center gap-1.5 mt-2">
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Owner's Equity
                </span>
                <span className="text-xs text-slate-400 font-medium">Retained earnings & capital</span>
              </div>
            </div>
          </div>
        </div>

        {/* Balance Sheet Breakdown Columns */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Assets Side */}
          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xs flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="size-2 rounded-full bg-blue-500" />
                <h3 className="font-bold text-sm text-slate-900">Assets Statement</h3>
              </div>
              <span className="text-xs font-bold text-blue-600 tabular-nums">
                {currencyCode} {totalAssets.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>

            <div className="p-0 flex-1 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-slate-400 font-black uppercase tracking-wider text-[10px]">
                    <th className="py-3 px-6">Asset Account</th>
                    <th className="py-3 px-6 text-right">Carrying Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {report.assets.length === 0 ? (
                    <tr>
                      <td colSpan={2} className="py-8 text-center text-slate-400 font-medium">
                        No asset accounts recorded.
                      </td>
                    </tr>
                  ) : (
                    report.assets.map((item: any, idx: number) => (
                      <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-6 font-bold text-slate-800 flex items-center gap-2">
                          <Building className="size-3.5 text-slate-400 shrink-0" />
                          {item.account}
                        </td>
                        <td className="py-3 px-6 text-right font-black tabular-nums text-slate-900">
                          {currencyCode} {parseFloat(item.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Liabilities & Equity Side */}
          <div className="space-y-6">
            {/* Liabilities Table */}
            <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xs flex flex-col">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="size-2 rounded-full bg-rose-500" />
                  <h3 className="font-bold text-sm text-slate-900">Liabilities</h3>
                </div>
                <span className="text-xs font-bold text-rose-600 tabular-nums">
                  {currencyCode} {totalLiab.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="p-0 flex-1 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 font-black uppercase tracking-wider text-[10px]">
                      <th className="py-3 px-6">Liability Account</th>
                      <th className="py-3 px-6 text-right">Balance Due</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.liabilities.length === 0 ? (
                      <tr>
                        <td colSpan={2} className="py-6 text-center text-slate-400 font-medium">
                          No liability entries recorded.
                        </td>
                      </tr>
                    ) : (
                      report.liabilities.map((item: any, idx: number) => (
                        <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-3 px-6 font-bold text-slate-800 flex items-center gap-2">
                            <CreditCard className="size-3.5 text-slate-400 shrink-0" />
                            {item.account}
                          </td>
                          <td className="py-3 px-6 text-right font-black tabular-nums text-slate-900">
                            {currencyCode} {parseFloat(item.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Equity Table */}
            <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xs flex flex-col">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="size-2 rounded-full bg-emerald-500" />
                  <h3 className="font-bold text-sm text-slate-900">Owner's Equity</h3>
                </div>
                <span className="text-xs font-bold text-emerald-600 tabular-nums">
                  {currencyCode} {totalEquity.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="p-0 flex-1 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 font-black uppercase tracking-wider text-[10px]">
                      <th className="py-3 px-6">Equity Account</th>
                      <th className="py-3 px-6 text-right">Capital Balance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {report.equity.length === 0 ? (
                      <tr>
                        <td colSpan={2} className="py-6 text-center text-slate-400 font-medium">
                          No equity entries recorded.
                        </td>
                      </tr>
                    ) : (
                      report.equity.map((item: any, idx: number) => (
                        <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-3 px-6 font-bold text-slate-800 flex items-center gap-2">
                            <Wallet className="size-3.5 text-slate-400 shrink-0" />
                            {item.account}
                          </td>
                          <td className="py-3 px-6 text-right font-black tabular-nums text-slate-900">
                            {currencyCode} {parseFloat(item.balance || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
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
    </div>
  );
}