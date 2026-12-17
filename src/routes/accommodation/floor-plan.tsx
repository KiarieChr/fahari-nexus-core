import React, { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import {
  useRooms,
  useMarkRoomClean,
  useToggleRoomMaintenance,
  useCreateBooking,
  useBookingAction,
} from "@/lib/api-accommodation";
import {
  BedDouble,
  Sparkles,
  Wrench,
  LogIn,
  LogOut,
  Plus,
  Users,
  Calendar,
  CheckCircle2,
  X,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/accommodation/floor-plan")({
  head: () => ({ meta: [{ title: "Room Floor Plan — Fahari Nexus" }] }),
  component: AccommodationFloorPlanPage,
});

const STATUS_META: Record<string, { label: string; badge: string; card: string }> = {
  available: {
    label: "Available",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    card: "border-emerald-200/80 hover:border-emerald-400",
  },
  occupied: {
    label: "Occupied",
    badge: "bg-indigo-50 text-indigo-700 border-indigo-200",
    card: "border-indigo-200/80 hover:border-indigo-400",
  },
  reserved: {
    label: "Reserved",
    badge: "bg-sky-50 text-sky-700 border-sky-200",
    card: "border-sky-200/80 hover:border-sky-400",
  },
  cleaning: {
    label: "Needs Cleaning",
    badge: "bg-amber-50 text-amber-700 border-amber-200",
    card: "border-amber-200/80 hover:border-amber-400",
  },
  maintenance: {
    label: "Maintenance",
    badge: "bg-rose-50 text-rose-700 border-rose-200",
    card: "border-rose-200/80 hover:border-rose-400",
  },
};

function AccommodationFloorPlanPage() {
  const { data: rooms = [], isLoading } = useRooms();
  const markClean = useMarkRoomClean();
  const toggleMaint = useToggleRoomMaintenance();
  const createBooking = useCreateBooking();
  const bookingAction = useBookingAction();

  const { data: customers = [] } = useQuery({
    queryKey: ["customers-select"],
    queryFn: async () => {
      const res = await api.get("/api/v1/customers/");
      return res.data?.results || res.data || [];
    },
  });

  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [checkInRoom, setCheckInRoom] = useState<any | null>(null);
  const [bookingForm, setBookingForm] = useState({
    customer: "",
    check_in_date: new Date().toISOString().split("T")[0],
    check_out_date: new Date(Date.now() + 86400000).toISOString().split("T")[0],
    amount_paid: "",
    notes: "",
  });

  const stats = useMemo(() => {
    const counts = { total: rooms.length, available: 0, occupied: 0, reserved: 0, cleaning: 0, maintenance: 0 };
    for (const r of rooms) {
      if (r.status in counts) (counts as any)[r.status] += 1;
    }
    return counts;
  }, [rooms]);

  const filteredRooms = useMemo(
    () => (statusFilter === "all" ? rooms : rooms.filter((r: any) => r.status === statusFilter)),
    [rooms, statusFilter]
  );

  const handleQuickCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkInRoom || !bookingForm.customer) {
      toast.error("Please select a guest/customer.");
      return;
    }
    try {
      await createBooking.mutateAsync({
        room: checkInRoom.id,
        customer: Number(bookingForm.customer),
        check_in_date: bookingForm.check_in_date,
        check_out_date: bookingForm.check_out_date,
        amount_paid: Number(bookingForm.amount_paid || 0),
        status: "checked_in",
        notes: bookingForm.notes,
      });
      toast.success(`Checked guest into Room ${checkInRoom.room_number}`);
      setCheckInRoom(null);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Failed to check in guest");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f1f5f9] flex flex-col items-center justify-center font-sans">
        <Loader2 className="size-8 animate-spin text-indigo-600 mb-2" />
        <p className="text-xs font-bold text-slate-500">Loading Room Floor Plan...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f1f5f9] p-4 sm:p-6 lg:p-8 font-sans text-slate-800">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="size-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-md shrink-0">
              <BedDouble className="size-6 text-indigo-400" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                Accommodation &amp; Lodge
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-1">
                Live Room Floor Plan
              </h1>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Monitor occupancy, housekeeping status, quick check-in, and checkout with automatic GL revenue posting.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Link
              to="/accommodation/bookings"
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 shadow-2xs inline-flex items-center gap-1.5"
            >
              <Calendar className="size-3.5 text-indigo-600" /> Bookings
            </Link>
            <Link
              to="/accommodation/rooms"
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 shadow-2xs inline-flex items-center gap-1.5"
            >
              <Plus className="size-3.5" /> Manage Rooms
            </Link>
          </div>
        </div>

        {/* Status Filter Pills */}
        <div className="flex items-center gap-2 flex-wrap">
          {[
            { id: "all", label: `All Rooms (${stats.total})` },
            { id: "available", label: `Available (${stats.available})` },
            { id: "occupied", label: `Occupied (${stats.occupied})` },
            { id: "reserved", label: `Reserved (${stats.reserved})` },
            { id: "cleaning", label: `Cleaning (${stats.cleaning})` },
            { id: "maintenance", label: `Maintenance (${stats.maintenance})` },
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setStatusFilter(pill.id)}
              className={cn(
                "px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer",
                statusFilter === pill.id
                  ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              )}
            >
              {pill.label}
            </button>
          ))}
        </div>

        {/* Rooms Grid */}
        {filteredRooms.length === 0 ? (
          <div className="bg-white border border-slate-200/90 rounded-3xl p-12 text-center space-y-3">
            <BedDouble className="size-10 text-slate-300 mx-auto" />
            <h3 className="text-sm font-black text-slate-900">No rooms configured</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Add room types and physical rooms in Room Management to start accepting guest check-ins.
            </p>
            <Link
              to="/accommodation/rooms"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700"
            >
              <Plus className="size-3.5" /> Configure Rooms
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredRooms.map((room: any) => {
              const meta = STATUS_META[room.status] || STATUS_META.available;
              const ab = room.active_booking;
              return (
                <div
                  key={room.id}
                  className={cn(
                    "bg-white border rounded-2xl p-5 shadow-2xs transition-all flex flex-col justify-between gap-4",
                    meta.card
                  )}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          {room.floor ? `Floor ${room.floor}` : room.branch_name || "Main Wing"}
                        </span>
                        <h3 className="text-lg font-black text-slate-900">Room {room.room_number}</h3>
                      </div>
                      <span className={cn("px-2.5 py-0.5 rounded-full text-[10px] font-bold border", meta.badge)}>
                        {meta.label}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center justify-between text-xs text-slate-600">
                      <span className="font-bold">{room.room_type_name}</span>
                      <span className="font-mono font-black text-slate-900">
                        KES {Number(room.base_price || 0).toLocaleString()}/night
                      </span>
                    </div>

                    {ab && (
                      <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-xs space-y-1">
                        <div className="font-bold text-slate-900 flex items-center gap-1.5">
                          <Users className="size-3 text-indigo-600" /> {ab.customer_name}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {ab.check_in_date} → {ab.check_out_date}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                    {room.status === "available" && (
                      <>
                        <button
                          type="button"
                          onClick={() => setCheckInRoom(room)}
                          className="flex-1 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <LogIn className="size-3.5" /> Check In
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleMaint.mutate(room.id)}
                          className="p-2 rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer"
                          title="Set Maintenance"
                        >
                          <Wrench className="size-3.5" />
                        </button>
                      </>
                    )}
                    {room.status === "occupied" && ab && (
                      <button
                        type="button"
                        onClick={async () => {
                          await bookingAction.mutateAsync({ id: ab.id, action: "check_out" });
                          toast.success(`Checked out Room ${room.room_number} & posted to GL`);
                        }}
                        className="flex-1 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <LogOut className="size-3.5" /> Check Out &amp; Post
                      </button>
                    )}
                    {room.status === "reserved" && ab && (
                      <button
                        type="button"
                        onClick={async () => {
                          await bookingAction.mutateAsync({ id: ab.id, action: "check_in" });
                          toast.success(`Checked guest into Room ${room.room_number}`);
                        }}
                        className="flex-1 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold hover:bg-sky-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="size-3.5" /> Confirm Check-In
                      </button>
                    )}
                    {room.status === "cleaning" && (
                      <button
                        type="button"
                        onClick={async () => {
                          await markClean.mutateAsync(room.id);
                          toast.success(`Room ${room.room_number} marked clean & available`);
                        }}
                        className="flex-1 py-2 rounded-xl bg-amber-500 text-white text-xs font-bold hover:bg-amber-600 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Sparkles className="size-3.5" /> Mark Clean
                      </button>
                    )}
                    {room.status === "maintenance" && (
                      <button
                        type="button"
                        onClick={() => toggleMaint.mutate(room.id)}
                        className="flex-1 py-2 rounded-xl bg-slate-200 text-slate-800 text-xs font-bold hover:bg-slate-300 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Wrench className="size-3.5" /> End Maintenance
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick Check-In Modal */}
      {checkInRoom && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-slate-900">Quick Check-In — Room {checkInRoom.room_number}</h3>
                <p className="text-[11px] text-slate-500">
                  {checkInRoom.room_type_name} • KES {Number(checkInRoom.base_price || 0).toLocaleString()}/night
                </p>
              </div>
              <button type="button" onClick={() => setCheckInRoom(null)} className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer">
                <X className="size-4" />
              </button>
            </div>
            <form onSubmit={handleQuickCheckIn} className="p-6 space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-slate-400">Guest / Customer *</label>
                <select
                  required
                  value={bookingForm.customer}
                  onChange={(e) => setBookingForm({ ...bookingForm, customer: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-900"
                >
                  <option value="">Select guest...</option>
                  {customers.map((c: any) => (
                    <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Check-In</label>
                  <input
                    type="date"
                    required
                    value={bookingForm.check_in_date}
                    onChange={(e) => setBookingForm({ ...bookingForm, check_in_date: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Check-Out</label>
                  <input
                    type="date"
                    required
                    value={bookingForm.check_out_date}
                    onChange={(e) => setBookingForm({ ...bookingForm, check_out_date: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-slate-400">Deposit / Advance Paid (KES)</label>
                <input
                  type="number"
                  step="0.01"
                  value={bookingForm.amount_paid}
                  onChange={(e) => setBookingForm({ ...bookingForm, amount_paid: e.target.value })}
                  placeholder="0.00"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setCheckInRoom(null)} className="px-4 py-2 rounded-xl font-bold text-slate-600 hover:bg-slate-100 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" disabled={createBooking.isPending} className="px-5 py-2 rounded-xl font-bold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer">
                  {createBooking.isPending ? "Checking In..." : "Confirm Check-In"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
