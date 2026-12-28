import React, { useState, useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Receipt,
  Plus,
  Search,
  Eye,
  Mail,
  ShieldCheck,
  DollarSign,
  Send,
  Trash2,
  X,
} from "lucide-react";
import {
  useCustomerInvoices,
  useCreateCustomerInvoice,
  useIssueCustomerInvoice,
  useFiscalizeCustomerInvoice,
  useSendInvoiceEmail,
  useRecordInvoicePayment,
  useServiceItems,
} from "../../lib/api-sales-docs";
import { useClientsDirectory } from "../../lib/api-field-service";
import { useCompany, useProducts } from "../../lib/api-hooks";
import { api } from "../../lib/api";
import { toast } from "sonner";
import { cn } from "../../lib/utils";

export const Route = createFileRoute("/sales/invoices")({
  head: () => ({ meta: [{ title: "Customer Invoices — Fahari Nexus" }] }),
  component: SalesInvoicesPage,
});

function SalesInvoicesPage() {
  const { data: company } = useCompany();
  const { data: invoices = [], isLoading } = useCustomerInvoices();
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

  const createInvoice = useCreateCustomerInvoice();
  const issueInvoice = useIssueCustomerInvoice();
  const fiscalizeInvoice = useFiscalizeCustomerInvoice();
  const sendEmail = useSendInvoiceEmail();
  const recordPayment = useRecordInvoicePayment();

  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfTitle, setPdfTitle] = useState("");
  const [emailModal, setEmailModal] = useState<any | null>(null);
  const [emailForm, setEmailForm] = useState({ to: "", subject: "", message: "" });
  const [payModal, setPayModal] = useState<any | null>(null);
  const [payForm, setPayForm] = useState({ amount: "", payment_method: "M-Pesa", reference: "" });

  const [form, setForm] = useState({
    client: "",
    project: "",
    due_date: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    tax_rate: "16",
    status: "Sent",
    notes: "",
  });
  const [items, setItems] = useState<
    Array<{ product?: number | null; name: string; quantity: number; unit_price: number }>
  >([{ product: null, name: "", quantity: 1, unit_price: 0 }]);

  const clientList: any[] = Array.isArray(clients) ? clients : (clients as any)?.results || [];
  const invList: any[] = Array.isArray(invoices) ? invoices : [];

  const filtered = useMemo(() => {
    if (!search.trim()) return invList;
    const q = search.toLowerCase();
    return invList.filter((inv) =>
      `${inv.invoice_number} ${inv.client_name || ""} ${inv.customer_po_number || ""} ${inv.etims_cu_id || ""}`
        .toLowerCase()
        .includes(q)
    );
  }, [invList, search]);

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
        unit_price: Number(found.selling_price || 0),
      };
    }
    setItems(next);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = items.filter((it) => it.name.trim());
    if (validItems.length === 0) {
      toast.error("Add at least one line item.");
      return;
    }
    try {
      await createInvoice.mutateAsync({
        client: form.client ? Number(form.client) : null,
        project: form.project,
        due_date: form.due_date,
        tax_rate: Number(form.tax_rate || 0),
        tax_amount: Number(taxAmt.toFixed(2)),
        subtotal: Number(subtotal.toFixed(2)),
        total: Number(total.toFixed(2)),
        status: form.status,
        notes: form.notes,
        items: validItems.map((it) => ({
          name: it.name,
          quantity: it.quantity,
          unit_price: it.unit_price,
          subtotal: Number((it.quantity * it.unit_price).toFixed(2)),
        })),
      });
      toast.success("Customer invoice created & posted.");
      setShowCreate(false);
      setItems([{ product: null, name: "", quantity: 1, unit_price: 0 }]);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Failed to create invoice.");
    }
  };

  const handlePreviewPdf = async (inv: any) => {
    try {
      const resp = await api.get(`/api/v1/accounting/invoices/${inv.id}/pdf/`, { responseType: "blob" });
      const url = URL.createObjectURL(new Blob([resp.data], { type: "application/pdf" }));
      setPdfUrl(url);
      setPdfTitle(`Invoice ${inv.invoice_number}`);
    } catch {
      toast.error("Could not load invoice PDF.");
    }
  };

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailModal || !emailForm.to.trim()) return;
    try {
      await sendEmail.mutateAsync({
        id: emailModal.id,
        to: emailForm.to.trim(),
        subject: emailForm.subject,
        message: emailForm.message,
      });
      toast.success(`Invoice emailed to ${emailForm.to}`);
      setEmailModal(null);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to send email.");
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModal || !payForm.amount) return;
    try {
      await recordPayment.mutateAsync({
        invoice: payModal.id,
        amount: Number(payForm.amount),
        payment_method: payForm.payment_method,
        reference: payForm.reference,
      });
      toast.success("Payment recorded. Linked Customer PO auto-completed if fully paid.");
      setPayModal(null);
    } catch (err: any) {
      toast.error(err?.response?.data?.amount || "Failed to record payment.");
    }
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 bg-[#f1f5f9] min-h-screen font-sans">
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100 inline-flex items-center gap-1.5">
            <Receipt className="size-3.5" /> Sales Billing &amp; eTIMS
          </span>
          <h1 className="text-2xl font-black text-slate-900 mt-2">Customer Invoices</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Generate customer invoices directly under Sales (with or without Retail POS), sync to KRA eTIMS, email branded PDFs, and settle LPOs.
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-2 shadow-2xs cursor-pointer"
        >
          <Plus className="size-4" /> New Customer Invoice
        </button>
      </div>

      {/* Search */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
        <div className="relative w-full md:w-80">
          <Search className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice #, client, LPO, or CUIN..."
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
                <th className="py-3.5 px-5">Invoice #</th>
                <th className="py-3.5 px-4">Client / LPO</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">eTIMS</th>
                <th className="py-3.5 px-4 text-right">Total / Due (KES)</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    Loading invoices...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No customer invoices yet.
                  </td>
                </tr>
              ) : (
                filtered.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5">
                      <div className="font-bold text-slate-900">{inv.invoice_number}</div>
                      <div className="text-[11px] text-slate-500">Due {inv.due_date}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-700">{inv.client_name || inv.project || "Customer"}</div>
                      {inv.customer_po_number && (
                        <div className="text-[10px] text-indigo-600 font-bold">LPO: {inv.customer_po_number}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={cn(
                          "px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border",
                          inv.status === "Paid"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : inv.status === "Draft"
                            ? "bg-slate-100 text-slate-600 border-slate-200"
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        )}
                      >
                        {inv.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      {inv.etims_cu_id ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                          <ShieldCheck className="size-3" /> {inv.etims_cu_id}
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400">{inv.etims_status || "not_applicable"}</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono">
                      <div className="font-bold text-slate-900">{Number(inv.total).toLocaleString()}</div>
                      <div className="text-[10px] text-slate-500">
                        Due: {Number(inv.balance_due ?? inv.total).toLocaleString()}
                      </div>
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <div className="inline-flex items-center gap-1.5 flex-wrap justify-end">
                        <button
                          onClick={() => handlePreviewPdf(inv)}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Eye className="size-3.5" /> PDF
                        </button>
                        <button
                          onClick={() => {
                            setEmailModal(inv);
                            setEmailForm({
                              to: inv.client_email || "",
                              subject: `Tax Invoice ${inv.invoice_number} from ${company?.name || ""}`,
                              message: `Dear ${inv.client_name || "Customer"},\n\nPlease find attached Invoice ${inv.invoice_number} for KES ${Number(inv.total).toLocaleString()}.\n\nRegards,\n${company?.name || ""}`,
                            });
                          }}
                          className="px-2.5 py-1.5 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Mail className="size-3.5" /> Email
                        </button>
                        {inv.status === "Draft" && (
                          <button
                            onClick={() =>
                              issueInvoice.mutate(inv.id, {
                                onSuccess: () => toast.success("Invoice issued & posted to GL."),
                              })
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-indigo-600 text-white font-bold cursor-pointer"
                          >
                            Issue
                          </button>
                        )}
                        {!inv.etims_cu_id && inv.status !== "Draft" && inv.status !== "Void" && (
                          <button
                            onClick={() =>
                              fiscalizeInvoice.mutate(
                                { id: inv.id, force_online: true },
                                {
                                  onSuccess: () => toast.success("Invoice synced with KRA eTIMS."),
                                  onError: (e: any) =>
                                    toast.error(e?.response?.data?.error || "eTIMS not active."),
                                }
                              )
                            }
                            className="px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 font-bold cursor-pointer"
                          >
                            eTIMS
                          </button>
                        )}
                        {inv.status !== "Paid" && inv.status !== "Draft" && inv.status !== "Void" && (
                          <button
                            onClick={() => {
                              setPayModal(inv);
                              setPayForm({
                                amount: String(inv.balance_due ?? inv.total),
                                payment_method: "M-Pesa",
                                reference: "",
                              });
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <DollarSign className="size-3.5" /> Pay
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

      {/* Create Invoice Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h2 className="text-lg font-black text-slate-900">Create Customer Invoice</h2>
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
                  <label className="block font-bold text-slate-700 mb-1">Reference / Project</label>
                  <input
                    type="text"
                    value={form.project}
                    onChange={(e) => setForm({ ...form, project: e.target.value })}
                    placeholder="e.g. Monthly Retainer"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Due Date</label>
                  <input
                    type="date"
                    required
                    value={form.due_date}
                    onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-black uppercase tracking-wider text-slate-500 text-[10px]">
                    {isServiceOnly ? "Service Items" : "Line Items"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setItems([...items, { product: null, name: "", quantity: 1, unit_price: 0 }])}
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
                      placeholder="Description"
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
                <div className="text-[10px] text-slate-400 uppercase">Invoice Total (incl. {form.tax_rate}% VAT)</div>
                <div className="text-base font-black">KES {total.toLocaleString()}</div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCreate(false)} className="h-10 px-4 rounded-xl border border-slate-200 font-bold">
                  Cancel
                </button>
                <button type="submit" disabled={createInvoice.isPending} className="h-10 px-5 rounded-xl bg-indigo-600 text-white font-bold cursor-pointer">
                  {createInvoice.isPending ? "Creating..." : "Create & Sync eTIMS"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Email Modal */}
      {emailModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-base font-black text-slate-900">Email Invoice {emailModal.invoice_number}</h2>
              <button onClick={() => setEmailModal(null)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="size-4 text-slate-500" />
              </button>
            </div>
            <form onSubmit={handleSendEmail} className="space-y-3 mt-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Recipient Email *</label>
                <input
                  type="email"
                  required
                  value={emailForm.to}
                  onChange={(e) => setEmailForm({ ...emailForm, to: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Subject</label>
                <input
                  type="text"
                  value={emailForm.subject}
                  onChange={(e) => setEmailForm({ ...emailForm, subject: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Message</label>
                <textarea
                  rows={4}
                  value={emailForm.message}
                  onChange={(e) => setEmailForm({ ...emailForm, message: e.target.value })}
                  className="w-full p-3 rounded-xl border border-slate-200"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEmailModal(null)} className="h-9 px-4 rounded-xl border border-slate-200 font-bold">
                  Cancel
                </button>
                <button type="submit" disabled={sendEmail.isPending} className="h-9 px-4 rounded-xl bg-sky-600 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer">
                  <Send className="size-3.5" /> Send PDF
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {payModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-base font-black text-slate-900">Record Payment — {payModal.invoice_number}</h2>
              <button onClick={() => setPayModal(null)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="size-4 text-slate-500" />
              </button>
            </div>
            <form onSubmit={handleRecordPayment} className="space-y-3 mt-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Amount (KES)</label>
                <input
                  type="number"
                  required
                  value={payForm.amount}
                  onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Method</label>
                <select
                  value={payForm.payment_method}
                  onChange={(e) => setPayForm({ ...payForm, payment_method: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white"
                >
                  <option value="M-Pesa">M-Pesa</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Cash">Cash</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Reference</label>
                <input
                  type="text"
                  value={payForm.reference}
                  onChange={(e) => setPayForm({ ...payForm, reference: e.target.value })}
                  placeholder="Transaction / Receipt Ref"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setPayModal(null)} className="h-9 px-4 rounded-xl border border-slate-200 font-bold">
                  Cancel
                </button>
                <button type="submit" disabled={recordPayment.isPending} className="h-9 px-4 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer">
                  Confirm Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Branded PDF Preview Modal */}
      {pdfUrl && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-4xl w-full h-[88vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="text-sm font-black text-slate-900">{pdfTitle}</h3>
              <button
                onClick={() => {
                  URL.revokeObjectURL(pdfUrl);
                  setPdfUrl(null);
                }}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="size-4 text-slate-500" />
              </button>
            </div>
            <iframe src={pdfUrl} className="w-full flex-1 border-0" title={pdfTitle} />
          </div>
        </div>
      )}
    </div>
  );
}
