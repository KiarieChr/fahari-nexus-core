import React, { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import {
  Truck,
  PackageCheck,
  Clock,
  AlertTriangle,
  Plus,
  Send,
  CheckCircle2,
  MapPin,
  X,
  Loader2,
  Car,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/logistics")({
  head: () => ({ meta: [{ title: "Logistics & Dispatch — Fahari Nexus" }] }),
  component: LogisticsPage,
});

function LogisticsPage() {
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState<"manifests" | "purchases" | "fleet">("manifests");
  const [isManifestOpen, setIsManifestOpen] = useState(false);
  const [isVehicleOpen, setIsVehicleOpen] = useState(false);

  const { data: manifests = [], isLoading: loadingManifests } = useQuery({
    queryKey: ["logistics-manifests"],
    queryFn: async () => {
      const res = await api.get("/api/v1/logistics/manifests/");
      return Array.isArray(res.data) ? res.data : res.data?.results || [];
    },
  });

  const { data: vehicles = [] } = useQuery({
    queryKey: ["logistics-vehicles"],
    queryFn: async () => {
      const res = await api.get("/api/v1/logistics/vehicles/");
      return Array.isArray(res.data) ? res.data : res.data?.results || [];
    },
  });

  const { data: purchases = [] } = useQuery({
    queryKey: ["purchases-logistics"],
    queryFn: async () => {
      const res = await api.get("/api/v1/purchases/");
      return Array.isArray(res.data) ? res.data : res.data?.results || [];
    },
  });

  const { data: transfers = [] } = useQuery({
    queryKey: ["transfers-logistics"],
    queryFn: async () => {
      const res = await api.get("/api/v1/transfers/");
      return Array.isArray(res.data) ? res.data : res.data?.results || [];
    },
  });

  const [manifestForm, setManifestForm] = useState({
    purchase: "",
    stock_transfer: "",
    vehicle: "",
    carrier_type: "supplier_delivery",
    origin: "",
    destination: "",
    driver_name: "",
    driver_phone: "",
    expected_arrival: new Date().toISOString().split("T")[0],
    notes: "",
  });

  const [vehicleForm, setVehicleForm] = useState({
    name: "",
    registration_number: "",
    vehicle_type: "Van",
    driver_name: "",
    driver_phone: "",
  });

  const createManifest = useMutation({
    mutationFn: async (payload: any) => (await api.post("/api/v1/logistics/manifests/", payload)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["logistics-manifests"] });
      toast.success("Delivery manifest scheduled!");
      setIsManifestOpen(false);
    },
    onError: (err: any) => toast.error(err?.response?.data?.detail || "Failed to schedule delivery"),
  });

  const manifestAction = useMutation({
    mutationFn: async ({ id, action }: { id: number; action: "dispatch_manifest" | "mark_delivered" | "mark_delayed" }) =>
      (await api.post(`/api/v1/logistics/manifests/${id}/${action}/`)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["logistics-manifests"] });
      toast.success("Delivery status updated");
    },
  });

  const createVehicle = useMutation({
    mutationFn: async (payload: any) => (await api.post("/api/v1/logistics/vehicles/", payload)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["logistics-vehicles"] });
      toast.success("Vehicle added to fleet!");
      setIsVehicleOpen(false);
      setVehicleForm({ name: "", registration_number: "", vehicle_type: "Van", driver_name: "", driver_phone: "" });
    },
  });

  const stats = useMemo(() => {
    return {
      total: manifests.length,
      inTransit: manifests.filter((m: any) => m.status === "in_transit").length,
      delivered: manifests.filter((m: any) => m.status === "delivered").length,
      delayed: manifests.filter((m: any) => m.status === "delayed").length,
    };
  }, [manifests]);

  const openScheduleFromPurchase = (po: any) => {
    setManifestForm({
      purchase: String(po.id),
      stock_transfer: "",
      vehicle: "",
      carrier_type: "supplier_delivery",
      origin: po.supplier_name || "Supplier Warehouse",
      destination: po.branch_name || "Main Store",
      driver_name: "",
      driver_phone: "",
      expected_arrival: new Date().toISOString().split("T")[0],
      notes: `Inbound PO ${po.purchase_number || `#${po.id}`}`,
    });
    setIsManifestOpen(true);
  };

  const handleManifestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await createManifest.mutateAsync({
      purchase: manifestForm.purchase ? Number(manifestForm.purchase) : null,
      stock_transfer: manifestForm.stock_transfer ? Number(manifestForm.stock_transfer) : null,
      vehicle: manifestForm.vehicle ? Number(manifestForm.vehicle) : null,
      carrier_type: manifestForm.carrier_type,
      origin: manifestForm.origin,
      destination: manifestForm.destination,
      driver_name: manifestForm.driver_name,
      driver_phone: manifestForm.driver_phone,
      expected_arrival: manifestForm.expected_arrival || null,
      notes: manifestForm.notes,
    });
  };

  return (
    <div className="min-h-screen bg-[#f1f5f9] p-4 sm:p-6 lg:p-8 font-sans text-slate-800">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="size-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-md shrink-0">
              <Truck className="size-6 text-indigo-400" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                Supply Chain &amp; Dispatch
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-1">
                Logistics &amp; Fleet Command
              </h1>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Track inbound Purchase Order deliveries, inter-branch stock transfers, and fleet vehicles.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsVehicleOpen(true)}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Car className="size-3.5 text-indigo-600" /> Add Vehicle
            </button>
            <button
              type="button"
              onClick={() => setIsManifestOpen(true)}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="size-3.5" /> Schedule Delivery
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center"><Truck className="size-5" /></div>
            <div><p className="text-[10px] font-bold uppercase text-slate-400">Total Manifests</p><p className="text-xl font-black text-slate-900">{stats.total}</p></div>
          </div>
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center"><Clock className="size-5" /></div>
            <div><p className="text-[10px] font-bold uppercase text-slate-400">In Transit</p><p className="text-xl font-black text-slate-900">{stats.inTransit}</p></div>
          </div>
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><PackageCheck className="size-5" /></div>
            <div><p className="text-[10px] font-bold uppercase text-slate-400">Delivered</p><p className="text-xl font-black text-slate-900">{stats.delivered}</p></div>
          </div>
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center"><AlertTriangle className="size-5" /></div>
            <div><p className="text-[10px] font-bold uppercase text-slate-400">Delayed</p><p className="text-xl font-black text-slate-900">{stats.delayed}</p></div>
          </div>
        </div>

        {/* Tabs */}
        <div className="inline-flex bg-white border border-slate-200/90 p-1 rounded-2xl shadow-2xs gap-1">
          {[
            { id: "manifests", label: `Delivery Manifests (${manifests.length})` },
            { id: "purchases", label: `Inbound Purchases (${purchases.length})` },
            { id: "fleet", label: `Fleet & Vehicles (${vehicles.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as any)}
              className={cn(
                "px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer",
                activeTab === t.id ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {activeTab === "manifests" && (
          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3.5 px-4 sm:px-6">Tracking #</th>
                    <th className="py-3.5 px-4">Source Doc</th>
                    <th className="py-3.5 px-4">Route</th>
                    <th className="py-3.5 px-4">Driver / Vehicle</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 sm:px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {loadingManifests ? (
                    <tr><td colSpan={6} className="py-12 text-center"><Loader2 className="size-6 animate-spin mx-auto text-indigo-600" /></td></tr>
                  ) : manifests.length === 0 ? (
                    <tr><td colSpan={6} className="py-12 text-center text-slate-400">No delivery manifests scheduled yet.</td></tr>
                  ) : (
                    manifests.map((m: any) => (
                      <tr key={m.id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 px-4 sm:px-6 font-mono font-bold text-indigo-600">{m.tracking_number}</td>
                        <td className="py-3.5 px-4">
                          {m.purchase_number ? (
                            <span className="font-bold text-slate-900">PO: {m.purchase_number}</span>
                          ) : m.transfer_number ? (
                            <span className="font-bold text-slate-900">Transfer: {m.transfer_number}</span>
                          ) : (
                            <span className="text-slate-400">Direct Dispatch</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                            <MapPin className="size-3 text-slate-400" />
                            <span>{m.origin} → {m.destination}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">
                          {m.driver_name || "Unassigned"} {m.vehicle_reg ? `(${m.vehicle_reg})` : ""}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={cn(
                            "px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border",
                            m.status === "delivered" ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                            m.status === "in_transit" ? "bg-indigo-50 text-indigo-700 border-indigo-200" :
                            m.status === "delayed" ? "bg-rose-50 text-rose-700 border-rose-200" :
                            "bg-amber-50 text-amber-700 border-amber-200"
                          )}>
                            {m.status.replace("_", " ")}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 sm:px-6 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {m.status === "scheduled" && (
                              <button
                                type="button"
                                onClick={() => manifestAction.mutate({ id: m.id, action: "dispatch_manifest" })}
                                className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-bold hover:bg-indigo-100 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Send className="size-3" /> Dispatch
                              </button>
                            )}
                            {["scheduled", "in_transit", "delayed"].includes(m.status) && (
                              <button
                                type="button"
                                onClick={() => manifestAction.mutate({ id: m.id, action: "mark_delivered" })}
                                className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold hover:bg-emerald-100 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <CheckCircle2 className="size-3" /> Delivered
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
        )}

        {activeTab === "purchases" && (
          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3.5 px-4 sm:px-6">Purchase Order #</th>
                    <th className="py-3.5 px-4">Supplier</th>
                    <th className="py-3.5 px-4">Destination Branch</th>
                    <th className="py-3.5 px-4 text-right">Amount (KES)</th>
                    <th className="py-3.5 px-4 sm:px-6 text-right">Logistics Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {purchases.length === 0 ? (
                    <tr><td colSpan={5} className="py-12 text-center text-slate-400">No purchase orders found.</td></tr>
                  ) : (
                    purchases.map((po: any) => (
                      <tr key={po.id} className="hover:bg-slate-50/70">
                        <td className="py-3.5 px-4 sm:px-6 font-mono font-bold text-indigo-600">{po.purchase_number || `PO-${po.id}`}</td>
                        <td className="py-3.5 px-4 font-bold text-slate-900">{po.supplier_name || "Supplier"}</td>
                        <td className="py-3.5 px-4 text-slate-600">{po.branch_name || "Main Branch"}</td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                          {Number(po.total_amount || po.total || 0).toLocaleString()}
                        </td>
                        <td className="py-3.5 px-4 sm:px-6 text-right">
                          <button
                            type="button"
                            onClick={() => openScheduleFromPurchase(po)}
                            className="px-3 py-1.5 rounded-xl bg-slate-900 text-white text-[11px] font-bold hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Truck className="size-3" /> Schedule Delivery
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === "fleet" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {vehicles.length === 0 ? (
              <div className="col-span-full bg-white border border-slate-200 rounded-2xl p-10 text-center text-xs text-slate-400">
                No fleet vehicles registered yet.
              </div>
            ) : (
              vehicles.map((v: any) => (
                <div key={v.id} className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black text-slate-900">{v.name}</h3>
                    <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">{v.registration_number}</span>
                  </div>
                  <p className="text-xs text-slate-500">{v.vehicle_type} • Driver: {v.driver_name || "Unassigned"}</p>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Schedule Delivery Modal */}
      {isManifestOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">Schedule Delivery Manifest</h3>
              <button type="button" onClick={() => setIsManifestOpen(false)} className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"><X className="size-4" /></button>
            </div>
            <form onSubmit={handleManifestSubmit} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Purchase Order (Optional)</label>
                  <select value={manifestForm.purchase} onChange={(e) => setManifestForm({ ...manifestForm, purchase: e.target.value })} className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold">
                    <option value="">None</option>
                    {purchases.map((p: any) => <option key={p.id} value={p.id}>{p.purchase_number || `PO-${p.id}`}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Stock Transfer (Optional)</label>
                  <select value={manifestForm.stock_transfer} onChange={(e) => setManifestForm({ ...manifestForm, stock_transfer: e.target.value })} className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold">
                    <option value="">None</option>
                    {transfers.map((t: any) => <option key={t.id} value={t.id}>{t.transfer_number || `TRF-${t.id}`}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Origin *</label>
                  <input type="text" required value={manifestForm.origin} onChange={(e) => setManifestForm({ ...manifestForm, origin: e.target.value })} placeholder="Supplier / Warehouse" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Destination *</label>
                  <input type="text" required value={manifestForm.destination} onChange={(e) => setManifestForm({ ...manifestForm, destination: e.target.value })} placeholder="Main Store / Branch" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Vehicle</label>
                  <select value={manifestForm.vehicle} onChange={(e) => setManifestForm({ ...manifestForm, vehicle: e.target.value })} className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold">
                    <option value="">External / Supplier</option>
                    {vehicles.map((v: any) => <option key={v.id} value={v.id}>{v.name} ({v.registration_number})</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Driver Name</label>
                  <input type="text" value={manifestForm.driver_name} onChange={(e) => setManifestForm({ ...manifestForm, driver_name: e.target.value })} placeholder="Driver full name" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2" />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setIsManifestOpen(false)} className="px-4 py-2 rounded-xl font-bold text-slate-600 hover:bg-slate-100 cursor-pointer">Cancel</button>
                <button type="submit" disabled={createManifest.isPending} className="px-5 py-2 rounded-xl font-bold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer">Schedule Delivery</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Vehicle Modal */}
      {isVehicleOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">Register Fleet Vehicle</h3>
              <button type="button" onClick={() => setIsVehicleOpen(false)} className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"><X className="size-4" /></button>
            </div>
            <form onSubmit={(e) => { e.preventDefault(); createVehicle.mutate(vehicleForm); }} className="p-6 space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase text-slate-400">Vehicle Name *</label>
                <input type="text" required value={vehicleForm.name} onChange={(e) => setVehicleForm({ ...vehicleForm, name: e.target.value })} placeholder="Isuzu Delivery Van" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Reg Plate *</label>
                  <input type="text" required value={vehicleForm.registration_number} onChange={(e) => setVehicleForm({ ...vehicleForm, registration_number: e.target.value })} placeholder="KDA 123A" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono font-bold" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase text-slate-400">Default Driver</label>
                  <input type="text" value={vehicleForm.driver_name} onChange={(e) => setVehicleForm({ ...vehicleForm, driver_name: e.target.value })} placeholder="Driver name" className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2" />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setIsVehicleOpen(false)} className="px-4 py-2 rounded-xl font-bold text-slate-600 hover:bg-slate-100 cursor-pointer">Cancel</button>
                <button type="submit" disabled={createVehicle.isPending} className="px-5 py-2 rounded-xl font-bold bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer">Save Vehicle</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
