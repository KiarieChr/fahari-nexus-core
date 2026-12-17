import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle2, Clock, ArrowUpRight, ArrowDownRight, Scale, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

interface FinancialsTableProps {
  data: any[];
  isLoading: boolean;
  onVerify: (id: string | number) => void;
  filter: string;
  setFilter: (val: string) => void;
}

export function FinancialsTable({ data, isLoading, onVerify, filter, setFilter }: FinancialsTableProps) {
  if (isLoading) {
    return (
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs">
        <Skeleton className="w-full h-80 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-2xs overflow-hidden font-sans">
      {/* Table Filter Header */}
      <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-black text-sm text-slate-900 tracking-tight">
            Transaction Ledger &amp; Journal Entries
          </h3>
          <p className="text-xs text-slate-400 font-medium mt-0.5">
            Audit double-entry financial journals and post pending records.
          </p>
        </div>

        <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200/80">
          {[
            { value: "all", label: "All Records" },
            { value: "Pending", label: "Pending Signoff" },
            { value: "Posted", label: "Posted (Verified)" },
          ].map((tab) => (
            <button
              key={tab.value}
              onClick={() => setFilter(tab.value)}
              className={cn(
                "px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer",
                filter === tab.value
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-500 hover:text-slate-800"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table Content */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
            <tr>
              <th className="py-3.5 px-4 sm:px-6">Date</th>
              <th className="py-3.5 px-4">Journal Reference</th>
              <th className="py-3.5 px-4">Ledger Category</th>
              <th className="py-3.5 px-4">Transaction Type</th>
              <th className="py-3.5 px-4 text-right">Amount (KES)</th>
              <th className="py-3.5 px-4 text-center">Status</th>
              <th className="py-3.5 px-4 sm:px-6 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
            {data.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-16 text-center text-slate-400">
                  <Scale className="size-8 mx-auto mb-2 opacity-30" />
                  <span>No ledger transactions found matching filter</span>
                </td>
              </tr>
            ) : (
              data.map((row) => {
                const isIncome = row.transaction_type === "Income";
                const isPending = row.status === "Pending";

                return (
                  <tr key={row.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 sm:px-6 whitespace-nowrap font-medium text-slate-600">
                      {row.date ? format(new Date(row.date), "dd MMM yyyy") : "—"}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      {row.transaction_number || row.ref_no || `TRX-${row.id}`}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700 font-semibold">
                      {row.category || "General Ledger"}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border",
                          isIncome
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-rose-50 text-rose-700 border-rose-200"
                        )}
                      >
                        {isIncome ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
                        {row.transaction_type}
                      </span>
                    </td>
                    <td
                      className={cn(
                        "py-3.5 px-4 text-right font-black tabular-nums text-sm",
                        isIncome ? "text-emerald-600" : "text-rose-600"
                      )}
                    >
                      {isIncome ? "+" : "-"}
                      {parseFloat(row.amount || 0).toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border",
                          isPending
                            ? "bg-amber-50 text-amber-800 border-amber-200"
                            : "bg-emerald-50 text-emerald-700 border-emerald-200"
                        )}
                      >
                        {isPending ? (
                          <>
                            <span className="size-1.5 rounded-full bg-amber-500 animate-pulse" />
                            Pending Signoff
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="size-3 text-emerald-600" />
                            Posted
                          </>
                        )}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 sm:px-6 text-right">
                      {isPending ? (
                        <button
                          onClick={() => onVerify(row.id)}
                          className="px-3 py-1 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-2xs transition-colors cursor-pointer"
                        >
                          Verify &amp; Post
                        </button>
                      ) : (
                        <span className="text-[11px] font-bold text-slate-400">Verified</span>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
