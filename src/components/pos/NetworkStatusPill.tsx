import React from "react";
import { Wifi, WifiOff, RefreshCw, CheckCircle2, CloudUpload } from "lucide-react";
import { cn } from "@/lib/utils";

interface NetworkStatusPillProps {
  isOnline: boolean;
  pendingCount: number;
  isSyncing: boolean;
  onSync: () => void;
  className?: string;
}

export const NetworkStatusPill: React.FC<NetworkStatusPillProps> = ({
  isOnline,
  pendingCount,
  isSyncing,
  onSync,
  className,
}) => {
  if (isOnline && pendingCount === 0) {
    return (
      <div
        className={cn(
          "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-black tracking-wide shadow-2xs select-none",
          className
        )}
        title="Connected to Fahari cloud ledger"
      >
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
        </span>
        <span>Online</span>
      </div>
    );
  }

  if (isOnline && pendingCount > 0) {
    return (
      <button
        onClick={onSync}
        disabled={isSyncing}
        className={cn(
          "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-800 text-[10px] font-black tracking-wide shadow-2xs transition-colors cursor-pointer select-none",
          className
        )}
        title="Click to flush and sync queued sales to server"
      >
        {isSyncing ? (
          <RefreshCw className="size-3 animate-spin text-amber-600" />
        ) : (
          <CloudUpload className="size-3 text-amber-600" />
        )}
        <span>
          {isSyncing
            ? "Syncing Queue..."
            : `${pendingCount} Offline ${pendingCount === 1 ? "Sale" : "Sales"} (Sync)`}
        </span>
      </button>
    );
  }

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-rose-50 border border-rose-300 text-rose-700 text-[10px] font-black tracking-wide shadow-2xs select-none animate-pulse",
        className
      )}
      title="Terminal is offline. Sales are being safely stored in device storage."
    >
      <WifiOff className="size-3 text-rose-600" />
      <span>Offline ({pendingCount} Queued)</span>
    </div>
  );
};
