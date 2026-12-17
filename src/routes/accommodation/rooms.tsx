import React, { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useRooms, useRoomTypes, useCreateRoom, useCreateRoomType } from "@/lib/api-accommodation";
import { useBranches } from "@/lib/api-hooks";
import { BedDouble, Plus, Layers, X, Loader2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/accommodation/rooms")({
  head: () => ({ meta: [{ title: "Rooms & Categories — Fahari Nexus" }] }),
  component: AccommodationRoomsPage,
});

function AccommodationRoomsPage() {
  const { data: rooms = [], isLoading } = useRooms();
  const { data: roomTypes = [] } = useRoomTypes();
  const { data: branchesData } = useBranches();
  const branches = Array.isArray(branchesData) ? branchesData : branchesData?.results || [];

  const createRoom = useCreateRoom();
  const createRoomType = useCreateRoomType();

  const [isRoomOpen, setIsRoomOpen] = useState(false);
  const [isTypeOpen, setIsTypeOpen] = useState(false);

  const [typeForm, setTypeForm] = useState({ name: "", base_price: "", capacity: "2", amenities: "" });
  const [roomForm, setRoomForm] = useState({ room_number: "", floor: "", room_type: "", branch: "" });

  const handleCreateType = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createRoomType.mutateAsync({
        name: typeForm.name,
        base_price: parseFloat(typeForm.base_price),
        capacity: Number(typeForm.capacity || 1),
        amenities: typeForm.amenities,
      });
      toast.success("Room type created!");
      setIsTypeOpen(false);
      setTypeForm({ name: "", base_price: "", capacity: "2", amenities: "" });
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Failed to create room type");
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createRoom.mutateAsync({
        room_number: roomForm.room_number,
        floor: roomForm.floor,
        room_type: Number(roomForm.room_type),
        branch: roomForm.branch ? Number(roomForm.branch) : undefined,
      });
      toast.success("Room added!");
      setIsRoomOpen(false);
      setRoomForm({ room_number: "", floor: "", room_type: "", branch: "" });
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Failed to create room");
    }
  };

  return (
    <div className="min-h-screen bg-[#f1f5f9] p-4 sm:p-6 lg:p-8 font-sans text-slate-800">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="size-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-md shrink-0">
              <BedDouble className="size-6 text-indigo-400" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                Room Inventory
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-1">
                Rooms &amp; Categories
              </h1>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Configure room categories, nightly rates, capacities, and physical units.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsTypeOpen(true)}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Layers className="size-3.5 text-indigo-600" /> New Room Type
            </button>
            <button
              type="button"
              onClick={() => setIsRoomOpen(true)}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="size-3.5" /> Add Room
            </button>
          </div>
        </div>

        {/* Room Types Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {roomTypes.map((rt: any) => (
            <div key={rt.id} className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-900">{rt.name}</h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  {rt.room_count} Rooms
                </span>
              </div>
              <p className="text-base font-black font-mono text-indigo-600 mt-2">
                KES {Number(rt.base_price || 0).toLocaleString()}/night
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                Capacity: {rt.capacity} Guests {rt.amenities ? `• ${rt.amenities}` : ""}
              </p>
            </div>
          ))}
        </div>

        {/* Rooms Table */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-4 sm:px-6">Room #</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Floor / Branch</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 sm:px-6 text-right">Nightly Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                {isLoading ? (
                  <tr><td colSpan={5} className="py-12 text-center"><Loader2 className="size-6 animate-spin mx-auto text-indigo-600" /></td></tr>
                ) : rooms.length === 0 ? (
                  <tr><td colSpan={5} className="py-12 text-center text-slate-400">No rooms created yet.</td></tr>
                ) : (
                  rooms.map((r: any) => (
                    <tr key={r.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 sm:px-6 font-black text-slate-900">Room {r.room_number}</td>
                      <td className="py-3.5 px-4 font-bold text-slate-700">{r.room_type_name}</td>
                      <td className="py-3.5 px-4 text-slate-500">{r.floor ? `Floor ${r.floor}` : "—"} • {r.branch_name}</td>
                      <td className="py-3.5 px-4 capitalize">
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                          {r.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 sm:px-6 text-right font-mono font-bold text-slate-900">
                        KES {Number(r.base_price || 0).toLocaleString()}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Create Room Type Modal */}
      {isTypeOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">New Room Type</h3>
              <button type="button" onClick={() => setIsTypeOpen(false)} className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"><X className="size-4" /></button>
            </div>
            <form onSubmit={handleCreateType} className="p-6 space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-slate-400">Type Name *</label>
                <input type="text" required value={typeForm.name} onChange={(e) => setTypeForm({ ...typeForm, name: e.target.value })} placeholder="e.g. Deluxe Suite" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Rate / Night (KES) *</label>
                  <input type="number" step="0.01" required value={typeForm.base_price} onChange={(e) => setTypeForm({ ...typeForm, base_price: e.target.value })} placeholder="4500" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Capacity</label>
                  <input type="number" value={typeForm.capacity} onChange={(e) => setTypeForm({ ...typeForm, capacity: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold" />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-slate-400">Amenities</label>
                <input type="text" value={typeForm.amenities} onChange={(e) => setTypeForm({ ...typeForm, amenities: e.target.value })} placeholder="WiFi, Breakfast, Balcony" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2" />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setIsTypeOpen(false)} className="px-4 py-2 rounded-xl font-bold text-slate-600 hover:bg-slate-100 cursor-pointer">Cancel</button>
                <button type="submit" disabled={createRoomType.isPending} className="px-5 py-2 rounded-xl font-bold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer">Save Type</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Room Modal */}
      {isRoomOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">Add Physical Room</h3>
              <button type="button" onClick={() => setIsRoomOpen(false)} className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"><X className="size-4" /></button>
            </div>
            <form onSubmit={handleCreateRoom} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Room Number *</label>
                  <input type="text" required value={roomForm.room_number} onChange={(e) => setRoomForm({ ...roomForm, room_number: e.target.value })} placeholder="101" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Floor</label>
                  <input type="text" value={roomForm.floor} onChange={(e) => setRoomForm({ ...roomForm, floor: e.target.value })} placeholder="1" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold" />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-slate-400">Room Type *</label>
                <select required value={roomForm.room_type} onChange={(e) => setRoomForm({ ...roomForm, room_type: e.target.value })} className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold">
                  <option value="">Select type...</option>
                  {roomTypes.map((rt: any) => (
                    <option key={rt.id} value={rt.id}>{rt.name} (KES {rt.base_price})</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-slate-400">Branch</label>
                <select value={roomForm.branch} onChange={(e) => setRoomForm({ ...roomForm, branch: e.target.value })} className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold">
                  <option value="">Default Main Branch</option>
                  {branches.map((b: any) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setIsRoomOpen(false)} className="px-4 py-2 rounded-xl font-bold text-slate-600 hover:bg-slate-100 cursor-pointer">Cancel</button>
                <button type="submit" disabled={createRoom.isPending} className="px-5 py-2 rounded-xl font-bold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer">Add Room</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
