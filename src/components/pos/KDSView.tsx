import React, { useState, useEffect, useRef } from "react";
import { KDSTicketCard, KDSTicket } from "./KDSTicketCard";
import { ChefHat, Beer, LayoutGrid, Volume2, VolumeX, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { useNotifications } from "@/hooks/useNotifications";
import { useKDSTickets, useUpdateKDSTicketStatus, useToggleKDSItem } from "@/lib/api-hooks";

export const KDSView: React.FC = () => {
  const { data: ticketData, isLoading, refetch, isFetching } = useKDSTickets();
  const updateStatus = useUpdateKDSTicketStatus();
  const toggleItem = useToggleKDSItem();
  const [activeStation, setActiveStation] = useState<"all" | "kitchen" | "bar">("all");
  const [soundEnabled, setSoundEnabled] = useState(true);

  const { playNewOrderSound } = useNotifications();
  const prevTicketCount = useRef(0);

  const tickets: KDSTicket[] = (ticketData?.results || []).map((t: any) => ({
    id: String(t.id),
    ticketNumber: t.ticket_number,
    tableNumber: t.table_number || "?",
    station: t.station,
    status: t.status,
    createdAt: new Date(t.created_at),
    items: (t.items || []).map((i: any) => ({
      id: String(i.id),
      name: i.product_name,
      quantity: i.quantity,
      notes: i.notes,
      isReady: i.is_prepared,
    })),
  }));

  useEffect(() => {
    if (tickets.length > prevTicketCount.current && prevTicketCount.current > 0) {
      if (soundEnabled) {
        playNewOrderSound();
      }
    }
    prevTicketCount.current = tickets.length;
  }, [tickets.length, soundEnabled, playNewOrderSound]);

  const handleStatusChange = (id: string, newStatus: KDSTicket["status"] | "served") => {
    updateStatus.mutate({ ticketId: id, status: newStatus });
  };

  const handleItemToggle = (ticketId: string, itemId: string) => {
    toggleItem.mutate({ ticketId, itemId });
  };

  const filteredTickets = tickets
    .filter(
      (t) =>
        (activeStation === "all" || t.station === activeStation) &&
        t.status !== "served" &&
        (t.status as string) !== "cancelled"
    )
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

  const pendingCount = filteredTickets.filter((t) => t.status === "pending").length;
  const preparingCount = filteredTickets.filter((t) => t.status === "preparing").length;
  const readyCount = filteredTickets.filter((t) => t.status === "ready").length;

  return (
    <div className="flex flex-col h-screen bg-[#f1f5f9] font-sans">
      {/* KDS Header */}
      <header className="bg-white border-b border-slate-200/90 px-5 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4 shadow-2xs z-20 shrink-0">
        <div className="flex items-center gap-4 sm:gap-6 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="size-10 bg-slate-900 rounded-2xl flex items-center justify-center text-white shadow-2xs">
              <ChefHat className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight leading-tight">
                Kitchen Display System
              </h1>
              <p className="text-[11px] font-medium text-slate-400">
                Live FIFO order queue &amp; preparation tracking
              </p>
            </div>
          </div>

          <div className="hidden sm:block h-8 w-px bg-slate-200" />

          <div className="flex bg-slate-100 border border-slate-200/80 rounded-2xl p-1 gap-1">
            <StationButton
              active={activeStation === "all"}
              onClick={() => setActiveStation("all")}
              icon={<LayoutGrid className="w-3.5 h-3.5" />}
              label="All"
            />
            <StationButton
              active={activeStation === "kitchen"}
              onClick={() => setActiveStation("kitchen")}
              icon={<ChefHat className="w-3.5 h-3.5" />}
              label="Kitchen"
            />
            <StationButton
              active={activeStation === "bar"}
              onClick={() => setActiveStation("bar")}
              icon={<Beer className="w-3.5 h-3.5" />}
              label="Bar"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Status Summary Pills */}
          <div className="hidden md:flex items-center gap-2 mr-1">
            <span className="px-2.5 py-1 rounded-xl text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
              {pendingCount} Pending
            </span>
            <span className="px-2.5 py-1 rounded-xl text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
              {preparingCount} Cooking
            </span>
            <span className="px-2.5 py-1 rounded-xl text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              {readyCount} Ready
            </span>
          </div>

          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="h-10 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            title="Refresh tickets"
          >
            <RefreshCw className={cn("w-4 h-4", isFetching && "animate-spin")} />
          </button>

          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={cn(
              "h-10 w-10 rounded-xl border flex items-center justify-center transition-all cursor-pointer",
              soundEnabled
                ? "bg-indigo-50 border-indigo-200 text-indigo-600"
                : "bg-white border-slate-200 text-slate-400"
            )}
            title={soundEnabled ? "Mute Sound" : "Enable Sound"}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Tickets Board */}
      <main className="flex-1 overflow-x-auto overflow-y-hidden p-5 sm:p-6">
        {isLoading ? (
          <div className="h-full flex items-center justify-center">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600" />
          </div>
        ) : filteredTickets.length === 0 ? (
          <div className="w-full h-full flex flex-col items-center justify-center text-center">
            <div className="size-20 rounded-3xl bg-white border border-slate-200/90 shadow-2xs flex items-center justify-center mb-4">
              <ChefHat className="w-10 h-10 text-slate-300" />
            </div>
            <p className="text-lg font-black text-slate-800 tracking-tight">All Clear, Chef!</p>
            <p className="text-xs text-slate-400 font-medium mt-1">
              No active kitchen or bar tickets in the queue right now.
            </p>
          </div>
        ) : (
          <div className="flex gap-5 h-full min-w-max pb-2">
            {filteredTickets.map((ticket) => (
              <div key={ticket.id} className="w-80 h-full shrink-0">
                <KDSTicketCard
                  ticket={ticket}
                  onStatusChange={handleStatusChange}
                  onItemToggle={handleItemToggle}
                />
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

interface StationButtonProps {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}

const StationButton: React.FC<StationButtonProps> = ({ active, onClick, icon, label }) => (
  <button
    onClick={onClick}
    className={cn(
      "flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer",
      active
        ? "bg-white text-slate-900 shadow-2xs"
        : "text-slate-500 hover:text-slate-900"
    )}
  >
    {icon}
    {label}
  </button>
);
