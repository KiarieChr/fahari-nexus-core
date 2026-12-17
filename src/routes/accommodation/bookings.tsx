import React, { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useBookings, useRooms, useCreateBooking, useBookingAction } from "@/lib/api-accommodation";
import { Calendar, Plus, LogIn, LogOut, XCircle, DollarSign, X, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/accommodation/bookings")({
  head: () => ({ meta: [{ title: "Guest Bookings — Fahari Nexus" }] }),
  component: AccommodationBookingsPage,
});

function AccommodationBookingsPage() {
  const { data: bookings = [], isLoading } = useBookings();
  const { data: rooms = [] } = useRooms();
  const createBooking = useCreateBooking();
  const bookingAction = useBookingAction();

  const { data: customers = [] } = useQuery({
    queryKey: ["customers-select"],
    queryFn: async () => {
      const res = await api.get("/api/v1/customers/");
      return res.data?.results || res.data || [];
    },
  });

  const [statusFilter, setStatusFilter] = useState("all");
  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState({
    room: "",
    customer: "",
    check_in_date: new Date().toISOString().split("T")[0],
    check_out_date: new Date(Date.now() + 86400000).toISOString().split("T")[0],
    amount_paid: "",
    notes: "",
  });

  const filtered = useMemo(
    () => (statusFilter === "all" ? bookings : bookings.filter((b: any) => b.status === statusFilter)),
    [bookings, statusFilter]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.room || !form.customer) {
      toast.error("Room and guest are required.");
      return;
    }
    try {
      await createBooking.mutateAsync({
        room: Number(form.room),
        customer: Number(form.customer),
        check_in_date: form.check_in_date,
        check_out_date: form.check_out_date,
        amount_paid: Number(form.amount_paid || 0),
        status: "confirmed",
        notes: form.notes,
      });
      toast.success("Booking created!");
      setIsOpen(false);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Failed to create booking");
    }
  };

  return (
    <div className="min-h-screen bg-[#f1f5f9] p-4 sm:p-6 lg:p-8 font-sans text-slate-800">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="size-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-md shrink-0">
              <Calendar className="size-6 text-indigo-400" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                Reservations &amp; Folios
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-1">
                Guest Bookings
              </h1>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Manage reservations, check-ins, check-outs, and room payments.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="px-4 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="size-4" /> New Booking
          </button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {["all", "confirmed", "checked_in", "checked_out", "cancelled"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={cn(
                "px-3.5 py-1.5 rounded-xl text-xs font-bold border capitalize cursor-pointer",
                statusFilter === st
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              )}
            >
              {st.replace("_", " ")}
            </button>
          ))}
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-4 sm:px-6">Guest</th>
                  <th className="py-3.5 px-4">Room</th>
                  <th className="py-3.5 px-4">Dates</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Total (KES)</th>
                  <th className="py-3.5 px-4 text-right">Balance Due</th>
                  <th className="py-3.5 px-4 sm:px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center"><Loader2 className="size-6 animate-spin mx-auto text-indigo-600" /></td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-14 text-center text-slate-400">No bookings found.</td>
                  </tr>
                ) : (
                  filtered.map((b: any) => (
                    <tr key={b.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 sm:px-6">
                        <div className="font-bold text-slate-900">{b.customer_name}</div>
                        <div className="text-[10px] text-slate-400">{b.customer_phone}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-slate-900">Room {b.room_number}</span>
                        <div className="text-[10px] text-slate-400">{b.room_type_name}</div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-slate-600">
                        {b.check_in_date} → {b.check_out_date}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-indigo-50 text-indigo-700 border border-indigo-200">
                          {b.status.replace("_", " ")}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                        {Number(b.total_amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-rose-600">
                        {Number(b.balance_due || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3.5 px-4 sm:px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {b.status === "confirmed" && (
                            <button
                              type="button"
                              onClick={async () => {
                                await bookingAction.mutateAsync({ id: b.id, action: "check_in" });
                                toast.success("Guest checked in");
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold hover:bg-emerald-100 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <LogIn className="size-3" /> Check In
                            </button>
                          )}
                          {b.status === "checked_in" && (
                            <button
                              type="button"
                              onClick={async () => {
                                await bookingAction.mutateAsync({ id: b.id, action: "check_out" });
                                toast.success("Guest checked out & posted to GL");
                              }}
                              className="px-2.5 py-1 rounded-lg bg-slate-900 text-white text-[11px] font-bold hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <LogOut className="size-3" /> Check Out
                            </button>
                          )}
                          {b.balance_due > 0 && b.status !== "cancelled" && (
                            <button
                              type="button"
                              onClick={async () => {
                                await bookingAction.mutateAsync({
                                  id: b.id,
                                  action: "record_payment",
                                  payload: { amount: b.balance_due, payment_method: "cash" },
                                });
                                toast.success("Full balance recorded & posted to GL");
                              }}
                              className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-bold hover:bg-indigo-100 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <DollarSign className="size-3" /> Pay Balance
                            </button>
                          )}
                          {b.status === "confirmed" && (
                            <button
                              type="button"
                              onClick={async () => {
                                await bookingAction.mutateAsync({ id: b.id, action: "cancel" });
                                toast.success("Booking cancelled");
                              }}
                              className="p-1.5 rounded-lg bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 cursor-pointer"
                              title="Cancel Booking"
                            >
                              <XCircle className="size-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">New Room Reservation</h3>
              <button type="button" onClick={() => setIsOpen(false)} className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer">
                <X className="size-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-slate-400">Room *</label>
                <select
                  required
                  value={form.room}
                  onChange={(e) => setForm({ ...form, room: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold"
                >
                  <option value="">Select room...</option>
                  {rooms.filter((r: any) => r.status === "available").map((r: any) => (
                    <option key={r.id} value={r.id}>
                      Room {r.room_number} ({r.room_type_name}) — KES {Number(r.base_price).toLocaleString()}/night
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-slate-400">Guest *</label>
                <select
                  required
                  value={form.customer}
                  onChange={(e) => setForm({ ...form, customer: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold"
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
                  <input type="date" required value={form.check_in_date} onChange={(e) => setForm({ ...form, check_in_date: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Check-Out</label>
                  <input type="date" required value={form.check_out_date} onChange={(e) => setForm({ ...form, check_out_date: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold" />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-slate-400">Deposit (KES)</label>
                <input type="number" step="0.01" value={form.amount_paid} onChange={(e) => setForm({ ...form, amount_paid: e.target.value })} placeholder="0.00" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold" />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setIsOpen(false)} className="px-4 py-2 rounded-xl font-bold text-slate-600 hover:bg-slate-100 cursor-pointer">Cancel</button>
                <button type="submit" disabled={createBooking.isPending} className="px-5 py-2 rounded-xl font-bold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer">
                  {createBooking.isPending ? "Saving..." : "Create Booking"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
