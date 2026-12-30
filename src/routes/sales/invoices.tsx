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
  Truck,
  Loader2,
  Download,
  UserPlus,
  BarChart3,
} from "lucide-react";
import { PipelineReportModal, type PipelineReportType } from "../../components/reports/PipelineReportModal";
import {
  useCustomerInvoices,
  useCreateCustomerInvoice,
  useIssueCustomerInvoice,
  useFiscalizeCustomerInvoice,
  useSendInvoiceEmail,
  useRecordInvoicePayment,
  useServiceItems,
  useQuickCreateClient,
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
  const catalogItems: any[] = Array.isArray(allProducts)
    ? allProducts
    : (allProducts as any)?.results || serviceItems;

  const createInvoice = useCreateCustomerInvoice();
  const issueInvoice = useIssueCustomerInvoice();
  const fiscalizeInvoice = useFiscalizeCustomerInvoice();
  const sendEmail = useSendInvoiceEmail();
  const recordPayment = useRecordInvoicePayment();
  const quickCreateClient = useQuickCreateClient();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showCreate, setShowCreate] = useState(false);
  const [reportModalType, setReportModalType] = useState<PipelineReportType | null>(null);
  const [showQuickClient, setShowQuickClient] = useState(false);
  const [quickClient, setQuickClient] = useState({ name: "", phone: "", email: "", address: "" });
  const [drawerInv, setDrawerInv] = useState<any | null>(null);

  const [loadingPdfKey, setLoadingPdfKey] = useState<string | null>(null);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfTitle, setPdfTitle] = useState("");

  const [emailModal, setEmailModal] = useState<any | null>(null);
  const [emailForm, setEmailForm] = useState({ to: "", subject: "", message: "" });
  const [payModal, setPayModal] = useState<any | null>(null);
  const [payForm, setPayForm] = useState({ amount: "", payment_method: "M-Pesa", reference: "" });

  const [form, setForm] = useState({
    invoice_number: "",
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

  const kpis = useMemo(() => {
    const totalBilled = invList.reduce((s, i) => s + Number(i.total || 0), 0);
    const totalPaid = invList.reduce((s, i) => s + Number(i.amount_paid || 0), 0);
    const outstanding = invList.reduce((s, i) => s + Number(i.balance_due ?? 0), 0);
    const fiscalized = invList.filter((i) => Boolean(i.etims_cu_id)).length;
    return { totalBilled, totalPaid, outstanding, fiscalized, count: invList.length };
  }, [invList]);

  const filtered = useMemo(() => {
    return invList.filter((inv) => {
      if (statusFilter !== "all") {
        if (statusFilter === "unpaid" && !["Sent", "Overdue"].includes(inv.status)) return false;
        if (statusFilter !== "unpaid" && inv.status.toLowerCase() !== statusFilter) return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${inv.invoice_number} ${inv.client_name || ""} ${inv.customer_po_number || ""} ${inv.etims_cu_id || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [invList, statusFilter, search]);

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

  const handleQuickCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickClient.name.trim()) return;
    try {
      const created = await quickCreateClient.mutateAsync(quickClient);
      toast.success(`Client "${created.name}" added.`);
      setForm((prev) => ({ ...prev, client: `client-${created.id}` }));
      setQuickClient({ name: "", phone: "", email: "", address: "" });
      setShowQuickClient(false);
    } catch {
      toast.error("Failed to create client.");
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = items.filter((it) => it.name.trim());
    if (validItems.length === 0) {
      toast.error("Add at least one line item.");
      return;
    }
    const selectedClient = clientList.find(
      (c) => (c.key || String(c.client_id || c.id)) === form.client
    );
    try {
      await createInvoice.mutateAsync({
        ...(form.invoice_number.trim() ? { invoice_number: form.invoice_number.trim() } : {}),
        client: selectedClient?.client_id ?? null,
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
    const key = `inv-${inv.id}`;
    setLoadingPdfKey(key);
    setPdfTitle(`${inv.status === "Paid" ? "Tax_Invoice_Receipt" : "Sales_Invoice"}_${inv.invoice_number}`);
    setPdfUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setPdfModalOpen(true);
    try {
      const resp = await api.get(`/api/v1/accounting/invoices/${inv.id}/pdf/`, { responseType: "blob" });
      setPdfUrl(URL.createObjectURL(new Blob([resp.data], { type: "application/pdf" })));
    } catch {
      toast.error("Could not load invoice PDF.");
      setPdfModalOpen(false);
    } finally {
      setLoadingPdfKey(null);
    }
  };

  const handleDeliveryNotePdf = async (inv: any) => {
    const key = `dn-${inv.id}`;
    setLoadingPdfKey(key);
    setPdfTitle(`Delivery_Note_${inv.invoice_number}`);
    setPdfUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setPdfModalOpen(true);
    try {
      const dnRes = await api.post(`/api/v1/accounting/invoices/${inv.id}/create-delivery-note/`);
      const dnId = dnRes.data?.id;
      const resp = await api.get(`/api/v1/logistics/manifests/${dnId}/delivery-note-pdf/`, {
        responseType: "blob",
      });
      setPdfTitle(`Delivery_Note_${dnRes.data?.delivery_note_number || inv.invoice_number}`);
      setPdfUrl(URL.createObjectURL(new Blob([resp.data], { type: "application/pdf" })));
    } catch {
      toast.error("Could not generate Delivery Note.");
      setPdfModalOpen(false);
    } finally {
      setLoadingPdfKey(null);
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
      toast.success("Payment recorded. KRA eTIMS Official Receipt updated.");
      setPayModal(null);
      setDrawerInv(null);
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
            Issue Sales Invoices, collect payments to stamp KRA eTIMS Official Receipts, generate Delivery Notes, and email PDFs.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setReportModalType("invoice_collections_aging")}
            className="h-10 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <BarChart3 className="size-4 text-teal-700" /> A/R Aging Report
          </button>
          <button
            onClick={() => setReportModalType("etims_tax_register")}
            className="h-10 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs cursor-pointer"
          >
            <ShieldCheck className="size-4 text-emerald-600" /> eTIMS Register
          </button>
          <button
            onClick={() => setShowCreate(true)}
            className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-2 shadow-2xs cursor-pointer"
          >
            <Plus className="size-4" /> New Customer Invoice
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase text-slate-400">Total Billed ({kpis.count})</p>
          <p className="text-xl font-black text-slate-900 mt-1 tabular-nums">KES {kpis.totalBilled.toLocaleString()}</p>
        </div>
        <div className="bg-white border border-emerald-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase text-emerald-600">Collected</p>
          <p className="text-xl font-black text-emerald-700 mt-1 tabular-nums">KES {kpis.totalPaid.toLocaleString()}</p>
        </div>
        <div className="bg-white border border-rose-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase text-rose-600">Outstanding Due</p>
          <p className="text-xl font-black text-rose-700 mt-1 tabular-nums">KES {kpis.outstanding.toLocaleString()}</p>
        </div>
        <div className="bg-white border border-indigo-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase text-indigo-600">eTIMS Fiscalized</p>
          <p className="text-xl font-black text-indigo-700 mt-1">{kpis.fiscalized}</p>
        </div>
      </div>

      {/* Filter Pills & Search */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            { key: "all", label: "All" },
            { key: "unpaid", label: "Unpaid" },
            { key: "partially paid", label: "Partially Paid" },
            { key: "paid", label: "Paid" },
            { key: "draft", label: "Draft" },
          ].map((f) => (
            <button
              key={f.key}
              onClick={() => setStatusFilter(f.key)}
              className={cn(
                "px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors",
                statusFilter === f.key ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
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
                    No customer invoices match your filter.
                  </td>
                </tr>
              ) : (
                filtered.map((inv) => (
                  <tr
                    key={inv.id}
                    onClick={() => setDrawerInv(inv)}
                    className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-5">
                      <div className="font-bold text-slate-900">{inv.invoice_number}</div>
                      <div className="text-[11px] text-slate-500">Due {inv.due_date}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-700">{inv.client_name || inv.project || "Customer"}</div>
                      {inv.customer_po_number && (
                        <div className="text-[10px] text-indigo-600 font-bold">
                          Linked LPO: {inv.customer_po_number}
                        </div>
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
                            : inv.status === "Partially Paid"
                            ? "bg-amber-50 text-amber-700 border-amber-200"
                            : "bg-rose-50 text-rose-700 border-rose-200"
                        )}
                      >
                        {inv.status === "Sent" ? "Unpaid" : inv.status}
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
                    <td className="py-3.5 px-5 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1.5 flex-wrap justify-end">
                        <button
                          onClick={() => handlePreviewPdf(inv)}
                          disabled={loadingPdfKey === `inv-${inv.id}`}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                        >
                          {loadingPdfKey === `inv-${inv.id}` ? (
                            <Loader2 className="size-3.5 animate-spin text-indigo-600" />
                          ) : (
                            <Eye className="size-3.5" />
                          )}
                          <span>{loadingPdfKey === `inv-${inv.id}` ? "Loading..." : "PDF"}</span>
                        </button>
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
                        <button
                          onClick={() => setDrawerInv(inv)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                        >
                          More
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Slide-Over Invoice Details Drawer */}
      {drawerInv && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex justify-end">
          <div className="bg-white w-full max-w-lg h-full shadow-2xl border-l border-slate-200 p-6 overflow-y-auto space-y-5">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] font-black uppercase text-indigo-600">
                  {drawerInv.status === "Paid" ? "Tax Invoice / Receipt" : "Sales Invoice"}
                </span>
                <h2 className="text-xl font-black text-slate-900">{drawerInv.invoice_number}</h2>
                <p className="text-xs text-slate-500">
                  {drawerInv.client_name || drawerInv.project || "Customer"} • Due {drawerInv.due_date}
                </p>
              </div>
              <button onClick={() => setDrawerInv(null)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="size-5 text-slate-500" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200/80 text-xs">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400">Status</span>
                <div className="font-bold text-slate-900 mt-0.5">{drawerInv.status === "Sent" ? "Unpaid" : drawerInv.status}</div>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400">Total</span>
                <div className="font-mono font-black text-slate-900 mt-0.5">KES {Number(drawerInv.total).toLocaleString()}</div>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400">Balance Due</span>
                <div className="font-mono font-black text-rose-600 mt-0.5">
                  KES {Number(drawerInv.balance_due ?? 0).toLocaleString()}
                </div>
              </div>
            </div>

            {drawerInv.etims_cu_id && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs">
                <div className="font-black text-emerald-800 flex items-center gap-1.5">
                  <ShieldCheck className="size-4" /> KRA eTIMS Fiscalized
                </div>
                <div className="text-emerald-700 font-mono text-[11px] mt-0.5">CUIN: {drawerInv.etims_cu_id}</div>
              </div>
            )}

            <div className="space-y-2 text-xs">
              <h3 className="text-[10px] font-black uppercase tracking-wider text-slate-400">Line Items</h3>
              <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100">
                {(drawerInv.items || []).map((it: any, i: number) => (
                  <div key={i} className="p-3 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-slate-800">{it.name}</div>
                      <div className="text-[11px] text-slate-400">
                        {it.quantity} × KES {Number(it.unit_price).toLocaleString()}
                      </div>
                    </div>
                    <div className="font-mono font-bold text-slate-900">KES {Number(it.subtotal).toLocaleString()}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2 text-xs">
              <button
                onClick={() => handlePreviewPdf(drawerInv)}
                className="h-10 rounded-xl border border-slate-200 hover:bg-slate-50 font-bold text-slate-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Eye className="size-4" /> Preview PDF
              </button>
              {drawerInv.status !== "Draft" && drawerInv.status !== "Void" && (
                <button
                  onClick={() => handleDeliveryNotePdf(drawerInv)}
                  disabled={loadingPdfKey === `dn-${drawerInv.id}`}
                  className="h-10 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 font-bold text-amber-800 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {loadingPdfKey === `dn-${drawerInv.id}` ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Truck className="size-4" />
                  )}
                  Delivery Note
                </button>
              )}
              <button
                onClick={() => {
                  setEmailModal(drawerInv);
                  setEmailForm({
                    to: drawerInv.client_email || "",
                    subject: `Invoice ${drawerInv.invoice_number} from ${company?.name || ""}`,
                    message: `Dear ${drawerInv.client_name || "Customer"},\n\nPlease find attached Invoice ${drawerInv.invoice_number} for KES ${Number(drawerInv.total).toLocaleString()}.\n\nRegards,\n${company?.name || ""}`,
                  });
                }}
                className="h-10 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 font-bold text-sky-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Mail className="size-4" /> Email PDF
              </button>
              {!drawerInv.etims_cu_id && drawerInv.status !== "Draft" && drawerInv.status !== "Void" && (
                <button
                  onClick={() =>
                    fiscalizeInvoice.mutate(
                      { id: drawerInv.id, force_online: true },
                      {
                        onSuccess: () => toast.success("Synced with KRA eTIMS."),
                        onError: (e: any) => toast.error(e?.response?.data?.error || "eTIMS not active."),
                      }
                    )
                  }
                  className="h-10 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 font-bold text-indigo-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ShieldCheck className="size-4" /> Sync eTIMS
                </button>
              )}
              {drawerInv.status === "Draft" && (
                <button
                  onClick={() =>
                    issueInvoice.mutate(drawerInv.id, {
                      onSuccess: () => toast.success("Invoice issued & posted to GL."),
                    })
                  }
                  className="h-10 rounded-xl bg-indigo-600 text-white font-bold cursor-pointer"
                >
                  Issue Invoice
                </button>
              )}
              {drawerInv.status !== "Paid" && drawerInv.status !== "Draft" && drawerInv.status !== "Void" && (
                <button
                  onClick={() => {
                    setPayModal(drawerInv);
                    setPayForm({
                      amount: String(drawerInv.balance_due ?? drawerInv.total),
                      payment_method: "M-Pesa",
                      reference: "",
                    });
                  }}
                  className="h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer col-span-2"
                >
                  <DollarSign className="size-4" /> Record Payment
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create Invoice Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h2 className="text-lg font-black text-slate-900">Create Customer Invoice</h2>
              <button onClick={() => setShowCreate(false)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="size-4 text-slate-500" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4 mt-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Custom Invoice / Ref #</label>
                  <input
                    type="text"
                    value={form.invoice_number}
                    onChange={(e) => setForm({ ...form, invoice_number: e.target.value })}
                    placeholder="Auto if blank"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold text-slate-700">Client *</label>
                    <button
                      type="button"
                      onClick={() => setShowQuickClient(!showQuickClient)}
                      className="text-[10px] font-bold text-indigo-600 hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                    >
                      <UserPlus className="size-3" /> Quick Add
                    </button>
                  </div>
                  <select
                    required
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

              {showQuickClient && (
                <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-200 grid grid-cols-1 sm:grid-cols-5 gap-2 items-center">
                  <input
                    type="text"
                    placeholder="Client Name *"
                    value={quickClient.name}
                    onChange={(e) => setQuickClient({ ...quickClient, name: e.target.value })}
                    className="h-9 px-3 rounded-xl border border-slate-200 bg-white"
                  />
                  <input
                    type="text"
                    placeholder="Phone"
                    value={quickClient.phone}
                    onChange={(e) => setQuickClient({ ...quickClient, phone: e.target.value })}
                    className="h-9 px-3 rounded-xl border border-slate-200 bg-white"
                  />
                  <input
                    type="email"
                    placeholder="Email"
                    value={quickClient.email}
                    onChange={(e) => setQuickClient({ ...quickClient, email: e.target.value })}
                    className="h-9 px-3 rounded-xl border border-slate-200 bg-white"
                  />
                  <input
                    type="text"
                    placeholder="Address"
                    value={quickClient.address}
                    onChange={(e) => setQuickClient({ ...quickClient, address: e.target.value })}
                    className="h-9 px-3 rounded-xl border border-slate-200 bg-white"
                  />
                  <button
                    type="button"
                    onClick={handleQuickCreateClient}
                    className="h-9 rounded-xl bg-indigo-600 text-white font-bold cursor-pointer"
                  >
                    Save Client
                  </button>
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-black uppercase tracking-wider text-slate-500 text-[10px]">
                    {isServiceOnly ? "Services & Equipment" : "Line Items"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setItems([...items, { product: null, name: "", quantity: 1, unit_price: 0 }])}
                    className="text-indigo-600 font-bold hover:underline cursor-pointer"
                  >
                    + Add Line
                  </button>
                </div>
                {items.map((it, idx) => {
                  const lineTotal = Number(it.quantity || 0) * Number(it.unit_price || 0);
                  return (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                      <select
                        value={it.product ? String(it.product) : ""}
                        onChange={(e) => handleSelectCatalogItem(idx, e.target.value)}
                        className="col-span-3 h-9 px-2 rounded-lg border border-slate-200 bg-white"
                      >
                        <option value="">-- Pick Item --</option>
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
                        className="col-span-3 h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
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
                      <div className="col-span-2 text-right font-mono font-bold text-slate-700 pr-1">
                        {lineTotal.toLocaleString()}
                      </div>
                      <button
                        type="button"
                        onClick={() => items.length > 1 && setItems(items.filter((_, i) => i !== idx))}
                        className="col-span-1 flex justify-center text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="p-3 rounded-xl bg-slate-900 text-white text-right space-y-0.5">
                <div className="text-[10px] text-slate-400">
                  Sub: KES {subtotal.toLocaleString()} • VAT ({form.tax_rate}%): KES {taxAmt.toLocaleString()}
                </div>
                <div className="text-base font-black">Total: KES {total.toLocaleString()}</div>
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

      {/* Branded PDF Preview Modal with Loader & Download */}
      {pdfModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-4xl w-full h-[88vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="text-sm font-black text-slate-900">{pdfTitle.replace(/_/g, " ")}</h3>
              <div className="flex items-center gap-2">
                {pdfUrl && (
                  <a
                    href={pdfUrl}
                    download={`${pdfTitle}.pdf`}
                    className="h-8 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Download className="size-3.5" /> Download PDF
                  </a>
                )}
                <button
                  onClick={() => {
                    if (pdfUrl) URL.revokeObjectURL(pdfUrl);
                    setPdfUrl(null);
                    setPdfModalOpen(false);
                  }}
                  className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
                >
                  <X className="size-4 text-slate-500" />
                </button>
              </div>
            </div>
            {pdfUrl ? (
              <iframe src={pdfUrl} className="w-full flex-1 border-0" title={pdfTitle} />
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center gap-3 text-slate-500 text-xs">
                <Loader2 className="size-8 animate-spin text-indigo-600" />
                <span className="font-bold">Generating Branded PDF...</span>
              </div>
            )}
          </div>
        </div>
      )}
      <PipelineReportModal
        open={Boolean(reportModalType)}
        onClose={() => setReportModalType(null)}
        reportType={reportModalType || "invoice_collections_aging"}
      />
    </div>
  );
}
