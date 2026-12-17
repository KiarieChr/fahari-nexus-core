import React, { useState } from "react";
import { X, CreditCard, Banknote, Smartphone, CheckCircle2, Printer } from "lucide-react";
import { cn } from "@/lib/utils";

interface CheckoutModalProps {
  total: number;
  tableNumber?: string;
  onClose: () => void;
  onConfirm: (method: string, amountPaid: number) => Promise<{ sale_number?: string } | void>;
  onPrintBill?: () => void;
}

const PAYMENT_METHODS = [
  { id: "cash", name: "Cash", icon: <Banknote className="w-5 h-5" /> },
  { id: "mpesa", name: "M-Pesa", icon: <Smartphone className="w-5 h-5" /> },
  { id: "card", name: "Card", icon: <CreditCard className="w-5 h-5" /> },
];

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  total,
  tableNumber,
  onClose,
  onConfirm,
  onPrintBill,
}) => {
  const [method, setMethod] = useState("cash");
  const [tendered, setTendered] = useState(total.toString());
  const [isSuccess, setIsSuccess] = useState(false);
  const [saleNumber, setSaleNumber] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const amountPaidNum = method === "cash" ? Math.max(total, parseFloat(tendered || "0")) : total;
  const change = method === "cash" ? Math.max(0, parseFloat(tendered || "0") - total) : 0;

  const handleFinish = async () => {
    try {
      setIsPending(true);
      setError(null);
      const res = await onConfirm(method, amountPaidNum);
      if (res && typeof res === "object" && "sale_number" in res && res.sale_number) {
        setSaleNumber(res.sale_number);
      }
      setIsSuccess(true);
    } catch (err: any) {
      setError(err.response?.data?.error || err.message || "Payment failed");
    } finally {
      setIsPending(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
        <div className="bg-white border border-slate-200 rounded-3xl p-8 flex flex-col items-center text-center space-y-5 shadow-2xl max-w-md w-full">
          <div className="w-20 h-20 bg-emerald-50 text-emerald-600 border border-emerald-200 rounded-full flex items-center justify-center">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div className="space-y-1.5">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-widest bg-emerald-600 text-white">
              PAID
            </span>
            <h2 className="text-2xl font-black text-slate-900 tracking-tight pt-1">
              Payment Confirmed
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              {tableNumber ? `Table ${tableNumber} session closed` : "Session closed"} and inventory updated.
              {saleNumber && (
                <span className="block font-mono font-bold text-slate-700 mt-1">
                  Receipt #{saleNumber}
                </span>
              )}
            </p>
          </div>

          <div className="w-full p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500 font-semibold">Amount Paid ({method.toUpperCase()})</span>
              <span className="font-black text-slate-900 tabular-nums">
                KES {amountPaidNum.toLocaleString()}
              </span>
            </div>
            {change > 0 && (
              <div className="flex justify-between">
                <span className="text-emerald-700 font-semibold">Change Returned</span>
                <span className="font-black text-emerald-700 tabular-nums">
                  KES {change.toLocaleString()}
                </span>
              </div>
            )}
          </div>

          <div className="w-full flex flex-col sm:flex-row gap-2.5 pt-1">
            {onPrintBill && (
              <button
                type="button"
                onClick={onPrintBill}
                className="flex-1 py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-bold text-xs flex items-center justify-center gap-2 shadow-sm cursor-pointer transition-colors"
              >
                <Printer className="w-4 h-4" />
                <span>Print Paid Bill</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold text-xs shadow-sm cursor-pointer transition-colors"
            >
              Done &amp; Return
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
      <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/70">
          <div>
            <h2 className="text-lg font-black text-slate-900 tracking-tight">
              {tableNumber ? `Checkout Table ${tableNumber}` : "Checkout Table"}
            </h2>
            <p className="text-[11px] text-slate-400 font-medium">
              Select payment method to mark bill as paid
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-200/70 text-slate-500 rounded-full transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {error && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold rounded-2xl">
              {error}
            </div>
          )}

          {/* Total Display */}
          <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl text-center space-y-1">
            <p className="text-slate-400 font-black uppercase tracking-widest text-[10px]">
              Total Amount Due
            </p>
            <h1 className="text-4xl font-black text-slate-900 tabular-nums">
              KES {total.toLocaleString()}
            </h1>
          </div>

          {/* Payment Methods */}
          <div className="grid grid-cols-3 gap-3">
            {PAYMENT_METHODS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMethod(m.id)}
                className={cn(
                  "flex flex-col items-center gap-2.5 p-4 rounded-2xl border-2 transition-all cursor-pointer",
                  method === m.id
                    ? "border-indigo-600 bg-indigo-50/60 text-indigo-700 shadow-2xs"
                    : "border-slate-200/80 bg-white hover:bg-slate-50 text-slate-600"
                )}
              >
                <div
                  className={cn(
                    "p-2.5 rounded-xl transition-colors",
                    method === m.id
                      ? "bg-indigo-600 text-white"
                      : "bg-slate-100 text-slate-500"
                  )}
                >
                  {m.icon}
                </div>
                <span className="font-bold text-xs uppercase">{m.name}</span>
              </button>
            ))}
          </div>

          {/* Amount Tendered */}
          {method === "cash" && (
            <div className="space-y-3 animate-in slide-in-from-top-2">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                  Amount Tendered
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-xs text-slate-400">
                    KES
                  </span>
                  <input
                    type="number"
                    value={tendered}
                    onChange={(e) => setTendered(e.target.value)}
                    className="w-full pl-12 pr-4 py-3 bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-500 rounded-2xl text-xl font-black text-slate-900 outline-none transition-all tabular-nums"
                  />
                </div>
              </div>
              <div className="flex justify-between items-center p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl">
                <span className="text-xs font-bold text-emerald-700">Change to Return</span>
                <span className="text-lg font-black text-emerald-700 tabular-nums">
                  KES {change.toLocaleString()}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="p-5 bg-slate-50/70 border-t border-slate-100 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-3.5 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50 font-bold text-xs text-slate-600 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleFinish}
            disabled={isPending || (method === "cash" && (parseFloat(tendered || "0") < total || isNaN(parseFloat(tendered))))}
            className="flex-1 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-black text-xs uppercase tracking-wider shadow-sm disabled:opacity-50 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            {isPending ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              "Mark as Paid & Finalize"
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
