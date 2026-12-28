import React, { useState, useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Sparkles, Plus, Search, X } from "lucide-react";
import { useServiceItems, useCreateServiceItem } from "../../lib/api-sales-docs";
import { toast } from "sonner";

export const Route = createFileRoute("/sales/services")({
  head: () => ({ meta: [{ title: "Service Catalog — Fahari Nexus" }] }),
  component: ServiceCatalogPage,
});

function ServiceCatalogPage() {
  const { data: services = [], isLoading } = useServiceItems(true);
  const createService = useCreateServiceItem();

  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: "", sku: "", selling_price: "", description: "" });

  const list: any[] = Array.isArray(services) ? services : [];
  const filtered = useMemo(() => {
    if (!search.trim()) return list;
    const q = search.toLowerCase();
    return list.filter((s) => `${s.name} ${s.sku || ""} ${s.description || ""}`.toLowerCase().includes(q));
  }, [list, search]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    try {
      await createService.mutateAsync({
        name: form.name.trim(),
        sku: form.sku.trim() || undefined,
        selling_price: Number(form.selling_price || 0),
        description: form.description,
      });
      toast.success("Service item added.");
      setForm({ name: "", sku: "", selling_price: "", description: "" });
      setShowCreate(false);
    } catch {
      toast.error("Failed to create service item.");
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
          onClick={() => setShowCreate(true)}
          className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
        >
          <Plus className="size-4" /> New Service Item
        </button>
      </div>

      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
        <div className="relative w-full md:w-80">
          <Search className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search service name or code..."
            className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-2xs overflow-hidden">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-black uppercase tracking-wider text-slate-400">
              <th className="py-3.5 px-5">Service Name</th>
              <th className="py-3.5 px-4">Code / SKU</th>
              <th className="py-3.5 px-4">Description</th>
              <th className="py-3.5 px-5 text-right">Standard Rate (KES)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {isLoading ? (
              <tr>
                <td colSpan={4} className="py-10 text-center text-slate-400">
                  Loading service items...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-12 text-center text-slate-400">
                  No service items yet. Click &ldquo;New Service Item&rdquo; to add your first billable service.
                </td>
              </tr>
            ) : (
              filtered.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-5 font-bold text-slate-900">{s.name}</td>
                  <td className="py-3.5 px-4 font-mono text-slate-500">{s.sku}</td>
                  <td className="py-3.5 px-4 text-slate-600">{s.description || "—"}</td>
                  <td className="py-3.5 px-5 text-right font-mono font-bold text-slate-900">
                    {Number(s.selling_price || 0).toLocaleString()}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-base font-black text-slate-900">Add Service Item</h2>
              <button onClick={() => setShowCreate(false)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="size-4 text-slate-500" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3 mt-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Service Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. ERP Implementation / Network Maintenance"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Code / SKU (optional)</label>
                  <input
                    type="text"
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    placeholder="Auto-generated if blank"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Standard Rate (KES) *</label>
                  <input
                    type="number"
                    required
                    value={form.selling_price}
                    onChange={(e) => setForm({ ...form, selling_price: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCreate(false)} className="h-9 px-4 rounded-xl border border-slate-200 font-bold">
                  Cancel
                </button>
                <button type="submit" disabled={createService.isPending} className="h-9 px-4 rounded-xl bg-indigo-600 text-white font-bold cursor-pointer">
                  Save Service
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
