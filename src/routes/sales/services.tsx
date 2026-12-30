import React, { useState, useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Sparkles,
  Plus,
  Search,
  X,
  Edit2,
  Power,
  CheckCircle2,
  Layers,
  DollarSign,
} from "lucide-react";
import {
  useServiceItems,
  useCreateServiceItem,
  useUpdateServiceItem,
} from "../../lib/api-sales-docs";
import { toast } from "sonner";
import { cn } from "../../lib/utils";

export const Route = createFileRoute("/sales/services")({
  head: () => ({ meta: [{ title: "Service Catalog — Fahari Nexus" }] }),
  component: ServiceCatalogPage,
});

function ServiceCatalogPage() {
  const { data: services = [], isLoading } = useServiceItems(true);
  const createService = useCreateServiceItem();
  const updateService = useUpdateServiceItem();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<any | null>(null);
  const [form, setForm] = useState({
    name: "",
    sku: "",
    selling_price: "",
    tax_rate: "16",
    is_taxable: true,
    description: "",
  });

  const list: any[] = Array.isArray(services) ? services : [];

  const stats = useMemo(() => {
    const active = list.filter((s) => s.is_active !== false);
    const avgRate =
      active.length > 0
        ? active.reduce((acc, s) => acc + Number(s.selling_price || 0), 0) / active.length
        : 0;
    return {
      total: list.length,
      active: active.length,
      avgRate,
    };
  }, [list]);

  const filtered = useMemo(() => {
    return list.filter((s) => {
      if (statusFilter === "active" && s.is_active === false) return false;
      if (statusFilter === "inactive" && s.is_active !== false) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return `${s.name} ${s.sku || ""} ${s.description || ""}`.toLowerCase().includes(q);
    });
  }, [list, search, statusFilter]);

  const openCreate = () => {
    setEditingService(null);
    setForm({
      name: "",
      sku: "",
      selling_price: "",
      tax_rate: "16",
      is_taxable: true,
      description: "",
    });
    setModalOpen(true);
  };

  const openEdit = (svc: any) => {
    setEditingService(svc);
    setForm({
      name: svc.name || "",
      sku: svc.sku || "",
      selling_price: String(svc.selling_price ?? ""),
      tax_rate: String(svc.tax_rate ?? "16"),
      is_taxable: svc.is_taxable !== false,
      description: svc.description || "",
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error("Service name is required.");
      return;
    }
    try {
      if (editingService) {
        await updateService.mutateAsync({
          id: editingService.id,
          name: form.name.trim(),
          sku: form.sku.trim() || undefined,
          selling_price: Number(form.selling_price || 0),
          tax_rate: form.is_taxable ? Number(form.tax_rate || 16) : 0,
          is_taxable: form.is_taxable,
          description: form.description,
        });
        toast.success("Service item updated.");
      } else {
        await createService.mutateAsync({
          name: form.name.trim(),
          sku: form.sku.trim() || undefined,
          selling_price: Number(form.selling_price || 0),
          tax_rate: form.is_taxable ? Number(form.tax_rate || 16) : 0,
          is_taxable: form.is_taxable,
          description: form.description,
        });
        toast.success("Service item added.");
      }
      setModalOpen(false);
    } catch (err: any) {
      const data = err?.response?.data;
      const msg =
        data?.detail ||
        data?.sku?.[0] ||
        data?.name?.[0] ||
        data?.error ||
        "Failed to save service item.";
      toast.error(String(msg));
    }
  };

  const handleToggleActive = async (svc: any) => {
    try {
      await updateService.mutateAsync({
        id: svc.id,
        is_active: svc.is_active === false,
      });
      toast.success(
        svc.is_active === false ? `"${svc.name}" activated.` : `"${svc.name}" deactivated.`
      );
    } catch {
      toast.error("Failed to update service status.");
    }
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 bg-[#f1f5f9] min-h-screen font-sans">
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-sky-600 bg-sky-50 px-2.5 py-1 rounded-lg border border-sky-100 inline-flex items-center gap-1.5">
            <Sparkles className="size-3.5" /> Service-Only Mode Catalog
          </span>
          <h1 className="text-2xl font-black text-slate-900 mt-2">Service Items Catalog</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage billable services used in Quotations, Customer Purchase Orders, and eTIMS Invoices (without Inventory tracking).
          </p>
        </div>
        <button
          onClick={openCreate}
          className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-2 shadow-2xs cursor-pointer"
        >
          <Plus className="size-4" /> New Service Item
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
          <div className="size-10 rounded-xl bg-sky-50 text-sky-600 border border-sky-100 flex items-center justify-center">
            <Layers className="size-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-400">Total Services</p>
            <p className="text-2xl font-black text-slate-900">{stats.total}</p>
          </div>
        </div>
        <div className="bg-white border border-emerald-200/80 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
          <div className="size-10 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center">
            <CheckCircle2 className="size-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-emerald-600">Active Catalog</p>
            <p className="text-2xl font-black text-emerald-700">{stats.active}</p>
          </div>
        </div>
        <div className="bg-white border border-indigo-200/80 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
          <div className="size-10 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center">
            <DollarSign className="size-5" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-indigo-600">Avg. Standard Rate</p>
            <p className="text-2xl font-black text-indigo-700 tabular-nums">
              KES {stats.avgRate.toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </p>
          </div>
        </div>
      </div>

      {/* Filter & Search */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
          {(["all", "active", "inactive"] as const).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all cursor-pointer",
                statusFilter === st
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-500 hover:text-slate-800"
              )}
            >
              {st}
            </button>
          ))}
        </div>
        <div className="relative w-full md:w-80">
          <Search className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search service name, SKU, or description..."
            className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-black uppercase tracking-wider text-slate-400">
                <th className="py-3.5 px-5">Service Name</th>
                <th className="py-3.5 px-4">Code / SKU</th>
                <th className="py-3.5 px-4">Tax</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Description</th>
                <th className="py-3.5 px-4 text-right">Standard Rate (KES)</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-slate-400">
                    Loading service items...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    No service items match your filter. Click &ldquo;New Service Item&rdquo; to add one.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => {
                  const isActive = s.is_active !== false;
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5 font-bold text-slate-900">{s.name}</td>
                      <td className="py-3.5 px-4 font-mono text-slate-500">{s.sku}</td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold text-[10px]">
                          {s.is_taxable === false ? "Exempt (0%)" : `VAT ${Number(s.tax_rate ?? 16)}%`}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={cn(
                            "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase",
                            isActive
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-slate-100 text-slate-500 border border-slate-200"
                          )}
                        >
                          {isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate">
                        {s.description || "—"}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900 tabular-nums">
                        {Number(s.selling_price || 0).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => openEdit(s)}
                            className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Edit2 className="size-3" /> Edit
                          </button>
                          <button
                            onClick={() => handleToggleActive(s)}
                            className={cn(
                              "px-2.5 py-1 rounded-lg border font-bold inline-flex items-center gap-1 cursor-pointer",
                              isActive
                                ? "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100"
                                : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            )}
                          >
                            <Power className="size-3" /> {isActive ? "Disable" : "Enable"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-black text-slate-900">
                {editingService ? "Edit Service Item" : "New Service Item"}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-600 block mb-1">Service Name *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g., Enterprise ERP Implementation"
                  className="w-full h-9 px-3 rounded-xl border border-slate-200"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-600 block mb-1">Code / SKU</label>
                  <input
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    placeholder="Auto-generated"
                    className="w-full h-9 px-3 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">Standard Rate (KES)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.selling_price}
                    onChange={(e) => setForm({ ...form, selling_price: e.target.value })}
                    placeholder="25000"
                    className="w-full h-9 px-3 rounded-xl border border-slate-200"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 items-center">
                <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer pt-4">
                  <input
                    type="checkbox"
                    checked={form.is_taxable}
                    onChange={(e) => setForm({ ...form, is_taxable: e.target.checked })}
                    className="rounded border-slate-300"
                  />
                  VAT Taxable Service
                </label>
                {form.is_taxable && (
                  <div>
                    <label className="font-bold text-slate-600 block mb-1">VAT Rate (%)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      value={form.tax_rate}
                      onChange={(e) => setForm({ ...form, tax_rate: e.target.value })}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200"
                    />
                  </div>
                )}
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Scope or deliverables included in this service..."
                  className="w-full p-3 rounded-xl border border-slate-200"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-9 px-4 rounded-xl border border-slate-200 font-bold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createService.isPending || updateService.isPending}
                  className="h-9 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  {createService.isPending || updateService.isPending
                    ? "Saving..."
                    : editingService
                      ? "Save Changes"
                      : "Save Service"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
