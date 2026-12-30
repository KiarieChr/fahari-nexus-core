import React, { useState, useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ClipboardList,
  Plus,
  Search,
  Receipt,
  CheckCircle2,
  Trash2,
  X,
  BarChart3,
  Eye,
  FolderKanban,
  Calendar,
} from "lucide-react";
import { PipelineReportModal } from "../../components/reports/PipelineReportModal";
import {
  useCustomerPOs,
  useCreateCustomerPO,
  useCreateInvoiceFromPO,
  useMarkCustomerPOCompleted,
  useCreateProjectFromPO,
  useServiceItems,
} from "../../lib/api-sales-docs";
import { useClientsDirectory } from "../../lib/api-field-service";
import { useCompany, useProducts } from "../../lib/api-hooks";
import { toast } from "sonner";
import { cn } from "../../lib/utils";

export const Route = createFileRoute("/sales/customer-orders")({
  head: () => ({ meta: [{ title: "Customer Purchase Orders (LPOs) — Fahari Nexus" }] }),
  component: CustomerPurchaseOrdersPage,
});

function CustomerPurchaseOrdersPage() {
  const { data: company } = useCompany();
  const { data: orders = [], isLoading } = useCustomerPOs();
  const { data: clients = [] } = useClientsDirectory();

  const hasPhysicalStock = Boolean(
    company?.enable_retail_mode ||
      company?.enable_wholesale_mode ||
      company?.enable_restaurant_mode ||
      company?.enable_bar_mode
  );
  const isServiceOnly =
    Boolean(company?.enable_consultation_mode || company?.business_profile === "consultation") &&
    !hasPhysicalStock;

  const { data: serviceItems = [] } = useServiceItems(true);
  const { data: allProducts = [] } = useProducts();
  const catalogItems: any[] = Array.isArray(allProducts)
    ? allProducts
    : (allProducts as any)?.results || serviceItems;

  const createPO = useCreateCustomerPO();
  const createInvoice = useCreateInvoiceFromPO();
  const markCompleted = useMarkCustomerPOCompleted();
  const createProjectFromPO = useCreateProjectFromPO();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedPO, setSelectedPO] = useState<any | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [form, setForm] = useState({
    client: "",
    customer_po_number: "",
    expected_delivery_date: "",
    tax_rate: "16",
    notes: "",
  });
  const [items, setItems] = useState<
    Array<{ product?: number | null; name: string; description: string; quantity: number; unit_price: number }>
  >([{ product: null, name: "", description: "", quantity: 1, unit_price: 0 }]);

  const clientList: any[] = Array.isArray(clients) ? clients : (clients as any)?.results || [];
  const poList: any[] = Array.isArray(orders) ? orders : [];

  const kpis = useMemo(() => {
    const totalValue = poList.reduce((sum, p) => sum + Number(p.total || 0), 0);
    const pendingInvoicing = poList.filter((p) => !p.linked_invoice_id && p.status !== "cancelled").length;
    const completed = poList.filter((p) => p.status === "completed").length;
    return { total: poList.length, totalValue, pendingInvoicing, completed };
  }, [poList]);

  const filtered = useMemo(() => {
    return poList.filter((po) => {
      if (statusFilter !== "all" && po.status !== statusFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return `${po.internal_ref} ${po.customer_po_number} ${po.client_name || ""} ${po.linked_invoice_number || ""}`
        .toLowerCase()
        .includes(q);
    });
  }, [poList, search, statusFilter]);

  const subtotal = items.reduce((s, it) => s + Number(it.quantity || 0) * Number(it.unit_price || 0), 0);
  const taxAmt = (subtotal * Number(form.tax_rate || 0)) / 100;
  const total = subtotal + taxAmt;

  const handleSelectCatalogItem = (idx: number, prodId: string) => {
    const found = catalogItems.find((p) => String(p.id) === prodId);
    const next = [...items];
    if (found) {
      next[idx] = {
        ...next[idx],
        product: found.id,
        name: found.name,
        description: found.description || "",
        unit_price: Number(found.selling_price || 0),
      };
    } else {
      next[idx] = { ...next[idx], product: null };
    }
    setItems(next);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = items.filter((it) => it.name.trim());
    if (!form.customer_po_number.trim() || validItems.length === 0) {
      toast.error("Customer LPO number and at least one item are required.");
      return;
    }
    const selectedClient = clientList.find(
      (c) => (c.key || String(c.client_id || c.id)) === form.client
    );
    try {
      await createPO.mutateAsync({
        client: selectedClient?.client_id ?? null,
        customer: selectedClient?.customer_id ?? null,
        customer_po_number: form.customer_po_number.trim(),
        expected_delivery_date: form.expected_delivery_date || null,
        tax_rate: Number(form.tax_rate || 0),
        tax_amount: Number(taxAmt.toFixed(2)),
        subtotal: Number(subtotal.toFixed(2)),
        total: Number(total.toFixed(2)),
        notes: form.notes,
        items: validItems.map((it) => ({
          product: it.product || null,
          name: it.name,
          description: it.description,
          quantity: it.quantity,
          unit_price: it.unit_price,
          subtotal: Number((it.quantity * it.unit_price).toFixed(2)),
        })),
      });
      toast.success("Customer Purchase Order recorded.");
      setShowCreate(false);
      setForm({ client: "", customer_po_number: "", expected_delivery_date: "", tax_rate: "16", notes: "" });
      setItems([{ product: null, name: "", description: "", quantity: 1, unit_price: 0 }]);
    } catch {
      toast.error("Failed to save customer purchase order.");
    }
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 bg-[#f1f5f9] min-h-screen font-sans">
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100 inline-flex items-center gap-1.5">
            <ClipboardList className="size-3.5" /> Incoming Client LPOs
          </span>
          <h1 className="text-2xl font-black text-slate-900 mt-2">Customer Purchase Orders</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Receive Purchase Orders from customers, generate eTIMS-linked Invoices, and auto-complete orders once payment settles.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setShowReportModal(true)}
            className="h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-2 shadow-2xs cursor-pointer"
          >
            <BarChart3 className="size-4 text-teal-700" /> LPOs Report
          </button>
          <button
            onClick={() => setShowCreate(true)}
            className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-2 shadow-2xs cursor-pointer"
          >
            <Plus className="size-4" /> Record Customer PO
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase text-slate-400">Total LPOs</p>
          <p className="text-2xl font-black text-slate-900 mt-1">{kpis.total}</p>
        </div>
        <div className="bg-white border border-indigo-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase text-indigo-600">Total LPO Value</p>
          <p className="text-2xl font-black text-indigo-700 mt-1 tabular-nums">
            KES {kpis.totalValue.toLocaleString()}
          </p>
        </div>
        <div className="bg-white border border-amber-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase text-amber-600">Pending Invoicing</p>
          <p className="text-2xl font-black text-amber-700 mt-1">{kpis.pendingInvoicing}</p>
        </div>
        <div className="bg-white border border-emerald-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase text-emerald-600">Completed</p>
          <p className="text-2xl font-black text-emerald-700 mt-1">{kpis.completed}</p>
        </div>
      </div>

      {/* Status Filter & Search */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
          {["all", "received", "approved", "invoiced", "completed", "cancelled"].map((st) => (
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
            placeholder="Search LPO #, ref, invoice, or client..."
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
                <th className="py-3.5 px-5">Customer LPO / Ref</th>
                <th className="py-3.5 px-4">Client</th>
                <th className="py-3.5 px-4">Received</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Project</th>
                <th className="py-3.5 px-4">Linked Invoice</th>
                <th className="py-3.5 px-4 text-right">Total (KES)</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    Loading customer purchase orders...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400">
                    No customer purchase orders recorded yet.
                  </td>
                </tr>
              ) : (
                filtered.map((po) => (
                  <tr key={po.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5">
                      <div className="font-bold text-slate-900">LPO: {po.customer_po_number}</div>
                      <div className="text-[11px] text-slate-500">{po.internal_ref}</div>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-700">
                      {po.client_name || po.customer_name || "Customer"}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">{po.received_date}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={cn(
                          "px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border",
                          po.status === "completed"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : po.status === "invoiced"
                            ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        )}
                      >
                        {po.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      {po.project_name ? (
                        <span className="px-2 py-0.5 rounded-lg bg-sky-50 text-sky-700 border border-sky-200 text-[10px] font-bold">
                          {po.project_name}
                        </span>
                      ) : (
                        <button
                          onClick={() =>
                            createProjectFromPO.mutate(po.id, {
                              onSuccess: () => toast.success("Onboarding project created from PO."),
                            })
                          }
                          className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                        >
                          + Create Project
                        </button>
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      {po.linked_invoice_number ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                          Linked: {po.linked_invoice_number}
                        </span>
                      ) : (
                        <span className="text-slate-400">Not Invoiced</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                      {Number(po.total).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => setSelectedPO(po)}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="size-3" /> View
                        </button>
                        {!po.linked_invoice_id && po.status !== "completed" && (
                          <button
                            onClick={() =>
                              createInvoice.mutate(
                                { id: po.id },
                                { onSuccess: () => toast.success("Invoice created from Customer PO & synced with eTIMS!") }
                              )
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Receipt className="size-3.5" /> Create Invoice
                          </button>
                        )}
                        {po.status !== "completed" && (
                          <button
                            onClick={() =>
                              markCompleted.mutate(po.id, {
                                onSuccess: () => toast.success("Customer PO marked as completed."),
                              })
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <CheckCircle2 className="size-3.5" /> Complete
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

      {/* Record Customer PO Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h2 className="text-lg font-black text-slate-900">Record Incoming Customer Purchase Order</h2>
              <button onClick={() => setShowCreate(false)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="size-4 text-slate-500" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4 mt-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Client</label>
                  <select
                    value={form.client}
                    onChange={(e) => setForm({ ...form, client: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="">-- Select Client --</option>
                    {clientList.map((c) => (
                      <option key={c.key || c.id} value={c.key || String(c.client_id || c.id)}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Customer LPO Number *</label>
                  <input
                    type="text"
                    required
                    value={form.customer_po_number}
                    onChange={(e) => setForm({ ...form, customer_po_number: e.target.value })}
                    placeholder="e.g. LPO-2026-089"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Expected Delivery</label>
                  <input
                    type="date"
                    value={form.expected_delivery_date}
                    onChange={(e) => setForm({ ...form, expected_delivery_date: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-black uppercase tracking-wider text-slate-500 text-[10px]">
                    {isServiceOnly ? "Service Items" : "Ordered Items"}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setItems([...items, { product: null, name: "", description: "", quantity: 1, unit_price: 0 }])
                    }
                    className="text-indigo-600 font-bold hover:underline cursor-pointer"
                  >
                    + Add Line
                  </button>
                </div>
                {items.map((it, idx) => (
                  <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                    <select
                      value={it.product ? String(it.product) : ""}
                      onChange={(e) => handleSelectCatalogItem(idx, e.target.value)}
                      className="col-span-4 h-9 px-2 rounded-lg border border-slate-200 bg-white"
                    >
                      <option value="">-- Pick {isServiceOnly ? "Service" : "Item"} --</option>
                      {catalogItems.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} (KES {Number(p.selling_price || 0).toLocaleString()})
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={it.name}
                      onChange={(e) => {
                        const n = [...items];
                        n[idx].name = e.target.value;
                        setItems(n);
                      }}
                      placeholder="Item / Service name"
                      className="col-span-4 h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
                    />
                    <input
                      type="number"
                      min={1}
                      value={it.quantity}
                      onChange={(e) => {
                        const n = [...items];
                        n[idx].quantity = Number(e.target.value);
                        setItems(n);
                      }}
                      className="col-span-1 h-9 px-2 rounded-lg border border-slate-200 bg-white text-center"
                    />
                    <input
                      type="number"
                      value={it.unit_price}
                      onChange={(e) => {
                        const n = [...items];
                        n[idx].unit_price = Number(e.target.value);
                        setItems(n);
                      }}
                      className="col-span-2 h-9 px-2 rounded-lg border border-slate-200 bg-white text-right"
                    />
                    <button
                      type="button"
                      onClick={() => items.length > 1 && setItems(items.filter((_, i) => i !== idx))}
                      className="col-span-1 flex justify-center text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="p-3 rounded-xl bg-slate-900 text-white text-right">
                <div className="text-[10px] text-slate-400 uppercase">Order Total (incl. {form.tax_rate}% VAT)</div>
                <div className="text-base font-black">KES {total.toLocaleString()}</div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="h-10 px-4 rounded-xl border border-slate-200 font-bold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createPO.isPending}
                  className="h-10 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
                >
                  {createPO.isPending ? "Saving..." : "Save Customer PO"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {selectedPO && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex justify-end">
          <div className="bg-white w-full max-w-lg h-full shadow-2xl border-l border-slate-200 flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-indigo-600">
                  {selectedPO.internal_ref}
                </p>
                <h3 className="text-base font-black text-slate-900">
                  LPO: {selectedPO.customer_po_number}
                </h3>
              </div>
              <button
                onClick={() => setSelectedPO(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-slate-50 rounded-xl p-4 border border-slate-200/80">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Client</span>
                  <span className="font-bold text-slate-900">
                    {selectedPO.client_name || selectedPO.customer_name || "Customer"}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Status</span>
                  <span className="font-bold uppercase text-indigo-700">{selectedPO.status}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Received Date</span>
                  <span className="font-semibold text-slate-700">{selectedPO.received_date}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Expected Delivery</span>
                  <span className="font-semibold text-slate-700">
                    {selectedPO.expected_delivery_date || "—"}
                  </span>
                </div>
                {selectedPO.project_name && (
                  <div className="col-span-2 flex items-center gap-1.5 text-sky-700 font-bold">
                    <FolderKanban className="size-3.5" /> Project: {selectedPO.project_name}
                  </div>
                )}
                {selectedPO.linked_invoice_number && (
                  <div className="col-span-2 flex items-center gap-1.5 text-emerald-700 font-bold">
                    <Receipt className="size-3.5" /> Linked Invoice: {selectedPO.linked_invoice_number}
                  </div>
                )}
              </div>

              <div>
                <h4 className="font-black text-slate-800 uppercase text-[10px] tracking-wider mb-2">
                  Order Line Items
                </h4>
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-500">
                      <tr>
                        <th className="py-2 px-3">Item / Service</th>
                        <th className="py-2 px-3 text-right">Qty</th>
                        <th className="py-2 px-3 text-right">Rate</th>
                        <th className="py-2 px-3 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(selectedPO.items || []).map((it: any, idx: number) => (
                        <tr key={idx}>
                          <td className="py-2 px-3 font-semibold text-slate-800">{it.name}</td>
                          <td className="py-2 px-3 text-right tabular-nums">{it.quantity}</td>
                          <td className="py-2 px-3 text-right tabular-nums">
                            {Number(it.unit_price || 0).toLocaleString()}
                          </td>
                          <td className="py-2 px-3 text-right font-bold tabular-nums">
                            {Number(it.subtotal || 0).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/80 space-y-1 text-right">
                <div className="text-slate-500">
                  Subtotal: <span className="font-bold text-slate-800">KES {Number(selectedPO.subtotal || 0).toLocaleString()}</span>
                </div>
                <div className="text-slate-500">
                  Tax: <span className="font-bold text-slate-800">KES {Number(selectedPO.tax_amount || 0).toLocaleString()}</span>
                </div>
                <div className="text-sm font-black text-slate-900">
                  Total: KES {Number(selectedPO.total || 0).toLocaleString()}
                </div>
              </div>

              {selectedPO.notes && (
                <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200/70 text-slate-700">
                  <span className="font-bold block text-[10px] uppercase text-amber-700 mb-0.5">Notes</span>
                  {selectedPO.notes}
                </div>
              )}
            </div>
            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex flex-wrap justify-end gap-2">
              {!selectedPO.project_name && (
                <button
                  onClick={() =>
                    createProjectFromPO.mutate(selectedPO.id, {
                      onSuccess: () => {
                        toast.success("Onboarding project created from PO.");
                        setSelectedPO(null);
                      },
                    })
                  }
                  className="h-9 px-3.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-700 font-bold text-xs cursor-pointer"
                >
                  + Create Project
                </button>
              )}
              {!selectedPO.linked_invoice_id && selectedPO.status !== "completed" && (
                <button
                  onClick={() =>
                    createInvoice.mutate(selectedPO.id, {
                      onSuccess: () => {
                        toast.success("Invoice generated from PO.");
                        setSelectedPO(null);
                      },
                    })
                  }
                  className="h-9 px-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs cursor-pointer"
                >
                  Generate Invoice
                </button>
              )}
              {selectedPO.status !== "completed" && (
                <button
                  onClick={() =>
                    markCompleted.mutate(selectedPO.id, {
                      onSuccess: () => {
                        toast.success("Customer PO marked completed.");
                        setSelectedPO(null);
                      },
                    })
                  }
                  className="h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer"
                >
                  Mark Completed
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <PipelineReportModal
        open={showReportModal}
        onClose={() => setShowReportModal(false)}
        reportType="customer_lpo_report"
        title="Customer LPOs & Fulfillment Report"
      />
    </div>
  );
}
