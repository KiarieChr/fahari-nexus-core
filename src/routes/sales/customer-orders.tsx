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
} from "lucide-react";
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
  const catalogItems: any[] = isServiceOnly
    ? serviceItems
    : Array.isArray(allProducts)
    ? allProducts
    : (allProducts as any)?.results || [];

  const createPO = useCreateCustomerPO();
  const createInvoice = useCreateInvoiceFromPO();
  const markCompleted = useMarkCustomerPOCompleted();
  const createProjectFromPO = useCreateProjectFromPO();

  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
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

  const filtered = useMemo(() => {
    if (!search.trim()) return poList;
    const q = search.toLowerCase();
    return poList.filter((po) =>
      `${po.internal_ref} ${po.customer_po_number} ${po.client_name || ""} ${po.linked_invoice_number || ""}`
        .toLowerCase()
        .includes(q)
    );
  }, [poList, search]);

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
    try {
      await createPO.mutateAsync({
        client: form.client ? Number(form.client) : null,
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
        <button
          onClick={() => setShowCreate(true)}
          className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-2 shadow-2xs cursor-pointer"
        >
          <Plus className="size-4" /> Record Customer PO
        </button>
      </div>

      {/* Search */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center justify-between gap-3">
        <div className="relative w-full md:w-80">
          <Search className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search LPO #, ref, or client..."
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
                    <td className="py-3.5 px-4 font-mono text-slate-700">
                      {po.linked_invoice_number || "—"}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                      {Number(po.total).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-1.5">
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
                      <option key={c.id} value={c.id}>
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
    </div>
  );
}
