import React, { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import {
  useCashFlowStatement,
  useCashAnalysis,
  downloadFinancialPdf,
} from "@/lib/api-financials";
import {
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  Download,
  Loader2,
  ChevronLeft,
  Landmark,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/financials/cash-flow")({
  head: () => ({
    meta: [{ title: "Cash Flow & Cash Accounts Analysis — Fahari Nexus" }],
  }),
  component: CashFlowAndAnalysisPage,
});

function formatKes(val: number | string | undefined) {
  return Number(val || 0).toLocaleString("en-KE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function CashFlowAndAnalysisPage() {
  const { data: cfData, isLoading: loadingCf } = useCashFlowStatement();
  const { data: caData, isLoading: loadingCa } = useCashAnalysis();
  const [downloading, setDownloading] = useState<string | null>(null);
  const [cashbookDays, setCashbookDays] = useState<number>(30);

  const { data: cashbookData } = useQuery({
    queryKey: ["accounting", "daily-cashbook", cashbookDays],
    queryFn: async () => {
      const { data } = await api.get(`/api/v1/accounting/reports/daily-cashbook/?days=${cashbookDays}`);
      return data;
    },
  });
  const cashbookRows: any[] = cashbookData?.report?.rows || [];

  const handleExportCashbookCsv = () => {
    const header = ["Date", "Opening Cash", "Supplier Purchases", "Expenses & Casuals", "Sales & Receipts", "Expected Closing Cash"];
    const lines = [
      header.join(","),
      ...cashbookRows.map((r) =>
        [r.date, r.opening_cash, r.purchases_out, r.expenses_out, r.sales_inflows, r.expected_closing].join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `daily_cash_reconciliation_${cashbookDays}d.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const cf = cfData?.report || {};
  const ca = caData?.report || {};
  const currency = cf.company?.currency || ca.company?.currency || "KES";
  const accounts = ca.accounts || [];

  const handleDownload = async (type: "cash-flow" | "cash-analysis") => {
    setDownloading(type);
    try {
      await downloadFinancialPdf(
        `/api/v1/accounting/reports/${type}/`,
        type === "cash-flow" ? "cash_flow_statement.pdf" : "cash_accounts_analysis.pdf"
      );
    } catch {
      toast.error("Failed to download PDF");
    } finally {
      setDownloading(null);
    }
  };

  if (loadingCf || loadingCa) {
    return (
      <div className="min-h-screen bg-[#f1f5f9] flex flex-col items-center justify-center font-sans">
        <Loader2 className="size-8 animate-spin text-indigo-600 mb-2" />
        <p className="text-xs font-bold text-slate-500">Loading Cash Flow &amp; Treasury Analysis...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f1f5f9] p-4 sm:p-6 lg:p-8 font-sans text-slate-800">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              to="/financials"
              className="size-10 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center"
            >
              <ChevronLeft className="size-5" />
            </Link>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                Treasury &amp; IAS 7 Statements
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-1">
                Cash Flow Statement &amp; Cash Accounts Analysis
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              disabled={downloading === "cash-flow"}
              onClick={() => handleDownload("cash-flow")}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {downloading === "cash-flow" ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}
              <span>Cash Flow PDF</span>
            </button>
            <button
              type="button"
              disabled={downloading === "cash-analysis"}
              onClick={() => handleDownload("cash-analysis")}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {downloading === "cash-analysis" ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}
              <span>Cash Analysis PDF</span>
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs">
            <p className="text-[10px] font-bold uppercase text-slate-400">Operating Cash Flow</p>
            <p className="text-xl font-black font-mono text-slate-900 mt-1">
              {currency} {formatKes(cf.operating?.net_operating_cash_flow)}
            </p>
          </div>
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs">
            <p className="text-[10px] font-bold uppercase text-slate-400">Total Cash Inflows</p>
            <p className="text-xl font-black font-mono text-emerald-600 mt-1 flex items-center gap-1">
              <ArrowUpRight className="size-4" /> {currency} {formatKes(ca.total_inflows)}
            </p>
          </div>
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs">
            <p className="text-[10px] font-bold uppercase text-slate-400">Total Cash Outflows</p>
            <p className="text-xl font-black font-mono text-rose-600 mt-1 flex items-center gap-1">
              <ArrowDownRight className="size-4" /> {currency} {formatKes(ca.total_outflows)}
            </p>
          </div>
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs">
            <p className="text-[10px] font-bold uppercase text-slate-400">Closing Cash &amp; Equivalents</p>
            <p className="text-xl font-black font-mono text-indigo-600 mt-1">
              {currency} {formatKes(ca.total_closing_cash)}
            </p>
          </div>
        </div>

        {/* Statement of Cash Flows Card */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-2xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center gap-2">
            <TrendingUp className="size-4 text-indigo-600" />
            <h2 className="text-sm font-black text-slate-900">Statement of Cash Flows (Indirect Method)</h2>
          </div>
          <div className="divide-y divide-slate-100 text-xs">
            <div className="px-6 py-3.5 flex justify-between">
              <span className="font-semibold text-slate-600">Net Profit / (Loss) for Period</span>
              <span className="font-mono font-bold text-slate-900">{currency} {formatKes(cf.operating?.net_profit)}</span>
            </div>
            <div className="px-6 py-3.5 flex justify-between">
              <span className="font-semibold text-slate-600">Working Capital Adjustments (AR, Inventory, AP, VAT)</span>
              <span className="font-mono font-bold text-slate-900">{currency} {formatKes(cf.operating?.working_capital_changes)}</span>
            </div>
            <div className="px-6 py-3.5 flex justify-between bg-slate-50/80">
              <span className="font-black text-slate-900">Net Cash from Operating Activities</span>
              <span className="font-mono font-black text-indigo-700">{currency} {formatKes(cf.operating?.net_operating_cash_flow)}</span>
            </div>
            <div className="px-6 py-3.5 flex justify-between">
              <span className="font-semibold text-slate-600">Net Cash from Investing Activities (Non-Current Assets)</span>
              <span className="font-mono font-bold text-slate-900">{currency} {formatKes(cf.investing?.net_investing_cash_flow)}</span>
            </div>
            <div className="px-6 py-3.5 flex justify-between">
              <span className="font-semibold text-slate-600">Net Cash from Financing Activities (Equity &amp; Long-Term Debt)</span>
              <span className="font-mono font-bold text-slate-900">{currency} {formatKes(cf.financing?.net_financing_cash_flow)}</span>
            </div>
            <div className="px-6 py-4 flex justify-between bg-slate-900 text-white">
              <span className="font-black uppercase tracking-wider text-[11px]">Closing Cash &amp; Cash Equivalents</span>
              <span className="font-mono font-black text-sm">{currency} {formatKes(cf.closing_cash)}</span>
            </div>
          </div>
        </div>

        {/* Cash & Cash Accounts Analysis Table */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-2xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Landmark className="size-4 text-emerald-600" />
              <h2 className="text-sm font-black text-slate-900">Cash &amp; Cash Accounts Analysis (Cash, Bank &amp; M-Pesa)</h2>
            </div>
            <span className="text-xs font-bold text-slate-400">{accounts.length} Accounts</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-400">
                <tr>
                  <th className="py-3 px-6">Code</th>
                  <th className="py-3 px-4">Account Name</th>
                  <th className="py-3 px-4 text-right">Opening</th>
                  <th className="py-3 px-4 text-right">Inflows (Dr)</th>
                  <th className="py-3 px-4 text-right">Outflows (Cr)</th>
                  <th className="py-3 px-4 text-right">Closing Balance</th>
                  <th className="py-3 px-6 text-right">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {accounts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400">
                      <Wallet className="size-6 mx-auto mb-1 opacity-40" /> No cash accounts found.
                    </td>
                  </tr>
                ) : (
                  accounts.map((a: any) => (
                    <tr key={a.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-6 font-mono font-bold text-slate-600">{a.code || "—"}</td>
                      <td className="py-3 px-4 font-bold text-slate-900">{a.name}</td>
                      <td className="py-3 px-4 text-right font-mono">{formatKes(a.opening_balance)}</td>
                      <td className="py-3 px-4 text-right font-mono text-emerald-600">{formatKes(a.inflows)}</td>
                      <td className="py-3 px-4 text-right font-mono text-rose-600">{formatKes(a.outflows)}</td>
                      <td className="py-3 px-4 text-right font-mono font-black text-slate-900">{formatKes(a.closing_balance)}</td>
                      <td className="py-3 px-6 text-right font-mono text-indigo-600 font-bold">{a.share_pct}%</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Daily Cashbook Reconciliation (Opening -> Outflows -> Sales -> Expected Closing) */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-2xs overflow-hidden">
          <div className="p-5 sm:px-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-black text-slate-900">
                Daily Cashbook Reconciliation (Opening → Outflows → Sales → Expected Closing)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Day-by-day operational cash control generated automatically from sales, invoice receipts, supplier vouchers, expenses, and casual payouts.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-bold">
                {[7, 30, 90].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setCashbookDays(d)}
                    className={
                      cashbookDays === d
                        ? "px-3 py-1 rounded-lg bg-white text-slate-900 shadow-2xs cursor-pointer"
                        : "px-3 py-1 rounded-lg text-slate-500 cursor-pointer"
                    }
                  >
                    {d}D
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleExportCashbookCsv}
                className="h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="size-3.5 text-indigo-600" /> Export CSV
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-400">
                <tr>
                  <th className="py-3 px-6">Date</th>
                  <th className="py-3 px-4 text-right">Opening Cash</th>
                  <th className="py-3 px-4 text-right">Purchases</th>
                  <th className="py-3 px-4 text-right">Expenses &amp; Casuals</th>
                  <th className="py-3 px-4 text-right">Sales &amp; Receipts</th>
                  <th className="py-3 px-6 text-right">Expected Closing</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium">
                {cashbookRows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      No cashbook activity found for this period.
                    </td>
                  </tr>
                ) : (
                  cashbookRows.map((r: any) => (
                    <tr key={r.date} className="hover:bg-slate-50/70">
                      <td className="py-3 px-6 font-bold text-slate-900">{r.date}</td>
                      <td className="py-3 px-4 text-right font-mono">{formatKes(r.opening_cash)}</td>
                      <td className="py-3 px-4 text-right font-mono text-rose-600">{formatKes(r.purchases_out)}</td>
                      <td className="py-3 px-4 text-right font-mono text-amber-700">{formatKes(r.expenses_out)}</td>
                      <td className="py-3 px-4 text-right font-mono text-emerald-600">{formatKes(r.sales_inflows)}</td>
                      <td className="py-3 px-6 text-right font-mono font-black text-slate-900">{formatKes(r.expected_closing)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
