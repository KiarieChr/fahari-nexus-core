import React, { useEffect, useState } from "react";
import {
  Users,
  Clock,
  Receipt,
  CheckCircle2,
  AlertCircle,
  Bell,
  Flame,
  ChefHat,
  UtensilsCrossed,
  ArrowRight,
  User,
  Coffee,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type TableStatus = "available" | "occupied" | "billed" | "reserved" | "cleaning";

export interface ActiveSessionInfo {
  id?: number | string;
  sessionNumber?: string;
  startTime?: Date | string | null;
  totalAmount?: number;
  waiterName?: string;
  status?: string;
}

export interface ActiveOrdersInfo {
  ticketCount: number;
  pendingItemCount: number;
  hasReady: boolean;
  hasPreparing: boolean;
  hasPending: boolean;
  stationBreakdown?: {
    kitchen: number;
    bar: number;
  };
  sampleItems?: string[];
}

interface TableCardProps {
  id: string;
  tableNumber: string;
  tableName?: string;
  status: TableStatus;
  capacity?: number;
  activeSession?: ActiveSessionInfo;
  activeOrders?: ActiveOrdersInfo;
  onClick: () => void;
}

// Format dining duration cleanly
function formatDiningDuration(
  startTime?: Date | string | null,
  nowMs: number = Date.now()
): { text: string; isLongStay: boolean } {
  if (!startTime) return { text: "Just seated", isLongStay: false };
  const start = new Date(startTime).getTime();
  if (isNaN(start)) return { text: "Seated", isLongStay: false };
  const diffMinutes = Math.max(0, Math.floor((nowMs - start) / 60000));

  if (diffMinutes < 1) return { text: "< 1m", isLongStay: false };
  if (diffMinutes < 60) return { text: `${diffMinutes}m`, isLongStay: diffMinutes >= 45 };
  const hours = Math.floor(diffMinutes / 60);
  const mins = diffMinutes % 60;
  return { text: `${hours}h ${mins}m`, isLongStay: true };
}

export const TableCard: React.FC<TableCardProps> = ({
  tableNumber,
  tableName,
  status,
  capacity = 4,
  activeSession,
  activeOrders,
  onClick,
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const isOccupied = status === "occupied";
  const isBilled = status === "billed";
  const isAvailable = status === "available";

  useEffect(() => {
    if (!isOccupied && !isBilled) return;
    const interval = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(interval);
  }, [isOccupied, isBilled]);

  const { text: durationText, isLongStay } = formatDiningDuration(activeSession?.startTime, nowMs);

  const getStatusConfig = () => {
    switch (status) {
      case "occupied":
        return {
          label: "Occupied",
          border: activeOrders?.hasReady 
            ? "border-emerald-400 ring-2 ring-emerald-400/20 shadow-emerald-500/10" 
            : "border-amber-300 hover:border-amber-500",
          bg: activeOrders?.hasReady ? "bg-emerald-50/30" : "bg-amber-50/30",
          pill: "bg-amber-100/80 text-amber-900 border-amber-300",
          dot: "bg-amber-500",
          badgeBg: "bg-gradient-to-br from-amber-500 to-amber-700 text-white shadow-amber-500/20",
        };
      case "billed":
        return {
          label: "Billed",
          border: "border-purple-300 hover:border-purple-500",
          bg: "bg-purple-50/40",
          pill: "bg-purple-100 text-purple-900 border-purple-300 animate-pulse",
          dot: "bg-purple-500",
          badgeBg: "bg-gradient-to-br from-purple-600 to-indigo-700 text-white shadow-purple-500/20",
        };
      case "reserved":
        return {
          label: "Reserved",
          border: "border-sky-300 hover:border-sky-500",
          bg: "bg-sky-50/40",
          pill: "bg-sky-100 text-sky-900 border-sky-300",
          dot: "bg-sky-500",
          badgeBg: "bg-gradient-to-br from-sky-500 to-sky-700 text-white",
        };
      case "cleaning":
        return {
          label: "Cleaning",
          border: "border-slate-300 hover:border-slate-400",
          bg: "bg-slate-50",
          pill: "bg-slate-200 text-slate-800 border-slate-300",
          dot: "bg-slate-400",
          badgeBg: "bg-slate-600 text-white",
        };
      case "available":
      default:
        return {
          label: "Available",
          border: "border-slate-200/90 hover:border-emerald-400 hover:shadow-emerald-500/5",
          bg: "bg-white",
          pill: "bg-emerald-50 text-emerald-700 border-emerald-200",
          dot: "bg-emerald-500",
          badgeBg: "bg-slate-900 text-white",
        };
    }
  };

  const config = getStatusConfig();
  const totalAmount = activeSession?.totalAmount ?? 0;

  return (
    <div
      onClick={onClick}
      className={cn(
        "group relative overflow-hidden rounded-2xl sm:rounded-3xl p-4 sm:p-5 border transition-all duration-300 cursor-pointer shadow-2xs hover:shadow-lg select-none flex flex-col justify-between min-h-[195px]",
        config.bg,
        config.border
      )}
    >
      {/* Top Row: Table Number Squircle, Capacity & Status Pill */}
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                "size-12 rounded-2xl flex items-center justify-center font-black text-base tracking-tight shadow-md group-hover:scale-105 transition-transform shrink-0",
                config.badgeBg
              )}
            >
              {tableNumber}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-slate-900 truncate">
                {tableName || `Table ${tableNumber}`}
              </h3>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                  <Users className="size-3 text-slate-400" />
                  {capacity} Seats
                </span>
                {activeSession?.sessionNumber && (
                  <span className="text-[10px] font-mono text-slate-400 bg-slate-100 px-1.5 py-0.2 rounded">
                    #{activeSession.sessionNumber.slice(-4)}
                  </span>
                )}
              </div>
            </div>
          </div>

          <span
            className={cn(
              "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border shadow-2xs shrink-0",
              config.pill
            )}
          >
            <span className={cn("size-1.5 rounded-full", config.dot)} />
            {config.label}
          </span>
        </div>

        {/* Middle Section: Occupied Table Session & Active Orders Clues */}
        {(isOccupied || isBilled) && (
          <div className="mt-3.5 space-y-2">
            {/* Clue 1: Dining Session Metadata (Waiter & Live Duration) */}
            <div className="flex items-center justify-between text-[11px] bg-white/80 backdrop-blur-xs rounded-xl px-2.5 py-1.5 border border-slate-200/60 shadow-2xs">
              <div className="flex items-center gap-1.5 text-slate-700 font-semibold truncate max-w-[58%]">
                <span className="size-4 rounded-full bg-slate-200 text-slate-700 text-[9px] font-black flex items-center justify-center shrink-0">
                  {(activeSession?.waiterName || "S")[0].toUpperCase()}
                </span>
                <span className="truncate">{activeSession?.waiterName || "Floor Staff"}</span>
              </div>
              <div
                className={cn(
                  "flex items-center gap-1 font-bold px-2 py-0.5 rounded-lg text-[10px] shrink-0",
                  isLongStay
                    ? "bg-amber-100 text-amber-800 border border-amber-300"
                    : "bg-slate-100 text-slate-600"
                )}
                title={`Seated: ${durationText}`}
              >
                <Clock className="size-3" />
                <span>{durationText}</span>
              </div>
            </div>

            {/* Clue 2: Active Orders / KDS Indicators */}
            {activeOrders && activeOrders.ticketCount > 0 ? (
              <div className="space-y-1">
                {activeOrders.hasReady ? (
                  <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-emerald-500 text-white text-[11px] font-black shadow-sm animate-pulse">
                    <span className="flex items-center gap-1.5">
                      <Bell className="size-3.5 animate-bounce" />
                      <span>ORDER READY TO SERVE!</span>
                    </span>
                    <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded font-mono">
                      Pass
                    </span>
                  </div>
                ) : activeOrders.hasPreparing ? (
                  <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-800 text-[11px] font-bold">
                    <span className="flex items-center gap-1.5">
                      <Flame className="size-3.5 text-amber-600 animate-pulse" />
                      <span>Kitchen Cooking</span>
                    </span>
                    <span className="text-[10px] bg-amber-200/60 px-1.5 py-0.5 rounded-md font-extrabold text-amber-900">
                      {activeOrders.pendingItemCount} items
                    </span>
                  </div>
                ) : activeOrders.hasPending ? (
                  <div className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-sky-500/10 border border-sky-500/25 text-sky-800 text-[11px] font-bold">
                    <span className="flex items-center gap-1.5">
                      <Clock className="size-3.5 text-sky-600" />
                      <span>KOT Queued</span>
                    </span>
                    <span className="text-[10px] bg-sky-200/60 px-1.5 py-0.5 rounded-md font-extrabold text-sky-900">
                      {activeOrders.ticketCount} tickets
                    </span>
                  </div>
                ) : null}

                {/* Sample Items preview (if items exist) */}
                {activeOrders.sampleItems && activeOrders.sampleItems.length > 0 && (
                  <p className="text-[10px] text-slate-500 truncate px-1 italic">
                    {activeOrders.sampleItems.join(", ")}
                  </p>
                )}
              </div>
            ) : (
              <div className="flex items-center justify-between px-2.5 py-1 rounded-xl bg-slate-100/80 text-slate-500 text-[10px] font-medium">
                <span className="flex items-center gap-1">
                  <UtensilsCrossed className="size-3 text-slate-400" />
                  All orders served
                </span>
                <span className="text-slate-400">Idle</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Row: Running Total & Action Prompt */}
      <div className="mt-4 pt-3 border-t border-slate-100/90 flex items-center justify-between text-xs">
        {isOccupied || isBilled ? (
          <>
            <div>
              <span className="text-[9px] text-slate-400 block uppercase font-bold tracking-wider">
                Current Tab
              </span>
              <span className="text-base font-black text-slate-900 tabular-nums tracking-tight">
                KES {totalAmount.toLocaleString()}
              </span>
            </div>
            <div className="flex items-center gap-1 text-[11px] font-bold text-indigo-600 group-hover:translate-x-0.5 transition-transform bg-indigo-50 group-hover:bg-indigo-100 px-2.5 py-1 rounded-xl">
              <span>{isBilled ? "Checkout" : "Manage"}</span>
              <ArrowRight className="size-3" />
            </div>
          </>
        ) : (
          <div className="w-full flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-semibold text-emerald-600 flex items-center gap-1">
              <CheckCircle2 className="size-3.5 text-emerald-500" /> Ready to seat
            </span>
            <span className="text-[11px] font-bold text-slate-400 group-hover:text-indigo-600 flex items-center gap-1 transition-colors">
              <span>Seat Table</span>
              <ArrowRight className="size-3" />
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
