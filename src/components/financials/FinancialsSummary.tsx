import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowDownRight, ArrowUpRight, DollarSign, Clock, TrendingUp, TrendingDown, Scale } from "lucide-react";
import { cn } from "@/lib/utils";

export function FinancialsSummary({ data }: { data: any[] }) {
  const totalIncome = data
    .filter((t) => t.transaction_type === "Income")
    .reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);

  const totalExpense = data
    .filter((t) => t.transaction_type === "Expense")
    .reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);

  const pendingAmount = data
    .filter((t) => t.status === "Pending")
    .reduce((sum, t) => sum + parseFloat(t.amount || 0), 0);

  const netBalance = totalIncome - totalExpense;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
      {/* Gross Revenue / Income */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs flex flex-col justify-between min-h-[140px]">
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-transparent pointer-events-none" />
        <div className="relative z-10 flex items-start justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Operating Revenue
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <ArrowUpRight className="size-3" />
            +Inflow
          </span>
        </div>
        <div className="relative z-10 mt-3">
          <div className="text-2xl font-black text-slate-900 tabular-nums tracking-tight">
            KES {totalIncome.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
          </div>
          <p className="text-[11px] text-slate-500 font-medium mt-0.5">Total captured business income</p>
        </div>
      </div>

      {/* Operating Expenses */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs flex flex-col justify-between min-h-[140px]">
        <div className="absolute inset-0 bg-gradient-to-br from-rose-500/10 via-rose-500/5 to-transparent pointer-events-none" />
        <div className="relative z-10 flex items-start justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Operating Expenses
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
            <ArrowDownRight className="size-3" />
            -Outflow
          </span>
        </div>
        <div className="relative z-10 mt-3">
          <div className="text-2xl font-black text-rose-600 tabular-nums tracking-tight">
            KES {totalExpense.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
          </div>
          <p className="text-[11px] text-slate-500 font-medium mt-0.5">Recorded vendor &amp; operating costs</p>
        </div>
      </div>

      {/* Net Balance / Operating Profit */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs flex flex-col justify-between min-h-[140px]">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/10 via-indigo-500/5 to-transparent pointer-events-none" />
        <div className="relative z-10 flex items-start justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Net Margin / Balance
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border",
              netBalance >= 0
                ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                : "bg-rose-50 text-rose-700 border-rose-200"
            )}
          >
            <Scale className="size-3" />
            {netBalance >= 0 ? "Surplus" : "Deficit"}
          </span>
        </div>
        <div className="relative z-10 mt-3">
          <div
            className={cn(
              "text-2xl font-black tabular-nums tracking-tight",
              netBalance >= 0 ? "text-indigo-950" : "text-rose-600"
            )}
          >
            KES {netBalance.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
          </div>
          <p className="text-[11px] text-slate-500 font-medium mt-0.5">Net operating cashflow</p>
        </div>
      </div>

      {/* Pending Transactions */}
      <div
        className={cn(
          "relative overflow-hidden rounded-2xl sm:rounded-3xl border bg-white p-5 shadow-2xs flex flex-col justify-between min-h-[140px]",
          pendingAmount > 0 ? "border-amber-300" : "border-slate-200/90"
        )}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent pointer-events-none" />
        <div className="relative z-10 flex items-start justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Pending Audit Ledger
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
            <Clock className="size-3" />
            Pending Signoff
          </span>
        </div>
        <div className="relative z-10 mt-3">
          <div className="text-2xl font-black text-amber-700 tabular-nums tracking-tight">
            KES {pendingAmount.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
          </div>
          <p className="text-[11px] text-slate-500 font-medium mt-0.5">Awaiting accountant verification</p>
        </div>
      </div>
    </div>
  );
}
