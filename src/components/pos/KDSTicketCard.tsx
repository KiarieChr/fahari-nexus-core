import React, { useEffect, useState } from "react";
import { Clock, CheckCircle2, AlertCircle, Flame, Utensils, Beer } from "lucide-react";
import { cn } from "@/lib/utils";

export interface KDSTicketItem {
  id: string;
  name: string;
  quantity: number;
  notes?: string;
  isReady: boolean;
}

export interface KDSTicket {
  id: string;
  ticketNumber: string;
  tableNumber: string;
  station: "kitchen" | "bar";
  items: KDSTicketItem[];
  createdAt: Date;
  status: "pending" | "preparing" | "ready";
}

interface KDSTicketCardProps {
  ticket: KDSTicket;
  onStatusChange: (id: string, newStatus: KDSTicket["status"] | "served") => void;
  onItemToggle: (ticketId: string, itemId: string) => void;
}

export const KDSTicketCard: React.FC<KDSTicketCardProps> = ({
  ticket,
  onStatusChange,
  onItemToggle,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const interval = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(interval);
  }, []);

  const elapsedMinutes = Math.max(0, Math.floor((nowMs - ticket.createdAt.getTime()) / 60000));

  const getUrgencyColor = () => {
    if (elapsedMinutes >= 20) return "text-rose-700 border-rose-200 bg-rose-50";
    if (elapsedMinutes >= 10) return "text-amber-700 border-amber-200 bg-amber-50";
    return "text-emerald-700 border-emerald-200 bg-emerald-50";
  };

  const getStatusStrip = () => {
    if (ticket.status === "ready") return "bg-emerald-500";
    if (ticket.status === "preparing") return "bg-indigo-600";
    return "bg-amber-500";
  };

  const getStatusAction = () => {
    if (ticket.status === "pending")
      return { label: "Start Cooking", status: "preparing" as const, style: "bg-slate-900 hover:bg-slate-800 text-white" };
    if (ticket.status === "preparing")
      return { label: "Mark Ready", status: "ready" as const, style: "bg-indigo-600 hover:bg-indigo-700 text-white" };
    return { label: "Mark Served", status: "served" as const, style: "bg-emerald-600 hover:bg-emerald-700 text-white" };
  };

  const action = getStatusAction();

  return (
    <div
      className={cn(
        "flex flex-col h-full bg-white border rounded-3xl overflow-hidden transition-all duration-200 shadow-2xs",
        ticket.status === "preparing"
          ? "border-indigo-300 ring-2 ring-indigo-500/10"
          : ticket.status === "ready"
            ? "border-emerald-300 ring-2 ring-emerald-500/10"
            : "border-slate-200/90"
      )}
    >
      {/* Top Status Strip */}
      <div className={cn("h-1.5 w-full shrink-0", getStatusStrip())} />

      {/* Header */}
      <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/60 flex justify-between items-start gap-2">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-black text-lg text-slate-900 font-mono">
              #{ticket.ticketNumber}
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-extrabold uppercase tracking-wider border",
                ticket.station === "kitchen"
                  ? "bg-amber-50 text-amber-700 border-amber-200"
                  : "bg-purple-50 text-purple-700 border-purple-200"
              )}
            >
              {ticket.station === "kitchen" ? (
                <Utensils className="size-2.5" />
              ) : (
                <Beer className="size-2.5" />
              )}
              {ticket.station}
            </span>
          </div>
          <p className="text-xs font-bold text-slate-500 mt-1">
            Table {ticket.tableNumber}
          </p>
        </div>

        <div
          className={cn(
            "flex items-center gap-1 px-2.5 py-1 rounded-xl border text-xs font-black tabular-nums shrink-0",
            getUrgencyColor()
          )}
        >
          <Clock className="w-3.5 h-3.5" />
          {elapsedMinutes}m
        </div>
      </div>

      {/* Items List */}
      <div className="flex-1 overflow-y-auto p-5 space-y-3.5">
        {ticket.items.map((item) => (
          <div
            key={item.id}
            onClick={() => onItemToggle(ticket.id, item.id)}
            className={cn(
              "group cursor-pointer p-3 rounded-2xl border transition-all",
              item.isReady
                ? "bg-slate-50/70 border-slate-100 opacity-60"
                : "bg-white border-slate-200/80 hover:border-indigo-300"
            )}
          >
            <div className="flex items-start gap-3">
              <div
                className={cn(
                  "mt-0.5 w-5 h-5 rounded-lg border-2 flex items-center justify-center transition-colors shrink-0",
                  item.isReady
                    ? "bg-emerald-600 border-emerald-600"
                    : "border-slate-300 group-hover:border-indigo-500"
                )}
              >
                {item.isReady && <CheckCircle2 className="w-3.5 h-3.5 text-white" />}
              </div>
              <div className="flex-1 min-w-0">
                <p
                  className={cn(
                    "font-bold text-sm text-slate-900 leading-snug transition-all",
                    item.isReady && "text-slate-400 line-through"
                  )}
                >
                  <span className="text-indigo-600 font-black mr-1">{item.quantity}×</span>
                  {item.name}
                </p>
                {item.notes && (
                  <div className="mt-1.5 flex items-start gap-1.5 text-[11px] text-rose-700 font-semibold bg-rose-50 p-2 rounded-xl border border-rose-200/80">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{item.notes}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Footer / Actions */}
      <div className="p-4 bg-slate-50/70 border-t border-slate-100 mt-auto">
        <button
          onClick={() => onStatusChange(ticket.id, action.status)}
          className={cn(
            "w-full py-3.5 rounded-2xl font-black text-xs uppercase tracking-wider transition-all shadow-2xs flex items-center justify-center gap-2 cursor-pointer",
            action.style
          )}
        >
          {ticket.status === "pending" && <Flame className="size-4" />}
          {ticket.status === "preparing" && <CheckCircle2 className="size-4" />}
          {ticket.status === "ready" && <CheckCircle2 className="size-4" />}
          {action.label}
        </button>
      </div>
    </div>
  );
};
