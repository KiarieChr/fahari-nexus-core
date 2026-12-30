import React, { useState, useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  FileText,
  Plus,
  Search,
  Mail,
  Eye,
  Receipt,
  ClipboardCheck,
  Trash2,
  X,
  Send,
  Sparkles,
  Loader2,
  Download,
  UserPlus,
  BarChart3,
} from "lucide-react";
import { PipelineReportModal } from "../../components/reports/PipelineReportModal";
import {
  useSalesQuotations,
  useCreateSalesQuotation,
  useSendQuotationEmail,
  useConvertQuotationToPO,
  useConvertQuotationToInvoice,
  useServiceItems,
  useCreateServiceItem,
  useQuickCreateClient,
} from "../../lib/api-sales-docs";
import { useClientsDirectory } from "../../lib/api-field-service";
import { useCompany, useProducts } from "../../lib/api-hooks";
import { api } from "../../lib/api";
import { toast } from "sonner";
import { cn } from "../../lib/utils";

export const Route = createFileRoute("/sales/quotations")({
  head: () => ({ meta: [{ title: "Sales Quotations — Fahari Nexus" }] }),
  component: SalesQuotationsPage,
});

function SalesQuotationsPage() {
  const { data: company } = useCompany();
  const { data: quotations = [], isLoading } = useSalesQuotations();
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

  const createQuotation = useCreateSalesQuotation();
  const sendEmail = useSendQuotationEmail();
  const convertToPO = useConvertQuotationToPO();
  const convertToInvoice = useConvertQuotationToInvoice();
  const createServiceItem = useCreateServiceItem();
  const quickCreateClient = useQuickCreateClient();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showCreate, setShowCreate] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showNewService, setShowNewService] = useState(false);
  const [showQuickClient, setShowQuickClient] = useState(false);
  const [quickClient, setQuickClient] = useState({ name: "", phone: "", email: "", address: "" });
  const [newService, setNewService] = useState({ name: "", selling_price: "", description: "" });
  const [drawerQuote, setDrawerQuote] = useState<any | null>(null);

  const [loadingPdfId, setLoadingPdfId] = useState<number | null>(null);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfTitle, setPdfTitle] = useState("");

  const [emailModal, setEmailModal] = useState<any | null>(null);
  const [emailForm, setEmailForm] = useState({ to: "", subject: "", message: "" });

  const [form, setForm] = useState({
    quotation_number: "",
    client: "",
    title: "",
    valid_until: "",
    tax_rate: "16",
    discount: "0",
    terms: "Payment due within 14 days of invoice issuance.",
    notes: "",
  });
  const [items, setItems] = useState<
    Array<{ product?: number | null; name: string; description: string; quantity: number; unit_price: number }>
  >([{ product: null, name: "", description: "", quantity: 1, unit_price: 0 }]);

  const clientList: any[] = Array.isArray(clients) ? clients : (clients as any)?.results || [];
  const qtList: any[] = Array.isArray(quotations) ? quotations : [];

  const kpis = useMemo(() => {
    const totalVal = qtList.reduce((s, q) => s + Number(q.total || 0), 0);
    return {
      count: qtList.length,
      totalVal,
      sent: qtList.filter((q) => q.status === "sent").length,
      accepted: qtList.filter((q) => q.status === "accepted").length,
      invoiced: qtList.filter((q) => q.status === "invoiced").length,
    };
  }, [qtList]);

  const filtered = useMemo(() => {
    return qtList.filter((qt) => {
      if (statusFilter !== "all" && qt.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${qt.quotation_number} ${qt.title} ${qt.client_name || ""} ${qt.customer_name || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [qtList, statusFilter, search]);

  const subtotal = items.reduce((s, it) => s + Number(it.quantity || 0) * Number(it.unit_price || 0), 0);
  const taxAmt = (subtotal * Number(form.tax_rate || 0)) / 100;
  const total = Math.max(0, subtotal + taxAmt - Number(form.discount || 0));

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
      await createQuotation.mutateAsync({
        ...(form.quotation_number.trim() ? { quotation_number: form.quotation_number.trim() } : {}),
        client: selectedClient?.client_id ?? null,
        customer: selectedClient?.customer_id ?? null,
        title: form.title,
        valid_until: form.valid_until || null,
        tax_rate: Number(form.tax_rate || 0),
        tax_amount: Number(taxAmt.toFixed(2)),
        discount: Number(form.discount || 0),
        subtotal: Number(subtotal.toFixed(2)),
        total: Number(total.toFixed(2)),
        terms: form.terms,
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
      toast.success("Quotation created.");
      setShowCreate(false);
      setItems([{ product: null, name: "", description: "", quantity: 1, unit_price: 0 }]);
    } catch {
      toast.error("Failed to create quotation.");
    }
  };

  const handlePreviewPdf = async (qt: any) => {
    setLoadingPdfId(qt.id);
    setPdfTitle(`Quotation ${qt.quotation_number}`);
    setPdfUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setPdfModalOpen(true);
    try {
      const resp = await api.get(`/api/v1/sales/quotations/${qt.id}/pdf/`, { responseType: "blob" });
      const url = URL.createObjectURL(new Blob([resp.data], { type: "application/pdf" }));
      setPdfUrl(url);
    } catch {
      toast.error("Could not generate quotation PDF.");
      setPdfModalOpen(false);
    } finally {
      setLoadingPdfId(null);
    }
  };

  const openEmailModal = (qt: any) => {
    setEmailModal(qt);
    setEmailForm({
      to: qt.emailed_to || qt.client_email || "",
      subject: `Quotation ${qt.quotation_number} — ${qt.title || company?.name || ""}`,
      message: `Dear ${qt.client_name || "Client"},\n\nPlease find attached our quotation ${qt.quotation_number} totalling KES ${Number(qt.total).toLocaleString()}.\n\nBest regards,\n${company?.name || ""}`,
    });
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
      toast.success(`Quotation emailed to ${emailForm.to}`);
      setEmailModal(null);
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to send email. Check SMTP settings.");
    }
  };

  const handleAddService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newService.name.trim()) return;
    try {
      await createServiceItem.mutateAsync({
        name: newService.name.trim(),
        selling_price: Number(newService.selling_price || 0),
        description: newService.description,
      });
      toast.success("Service item added to catalog.");
      setNewService({ name: "", selling_price: "", description: "" });
      setShowNewService(false);
    } catch {
      toast.error("Failed to create service item.");
    }
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 bg-[#f1f5f9] min-h-screen font-sans">
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100 inline-flex items-center gap-1.5">
            <FileText className="size-3.5" /> Sales &amp; Proposals
          </span>
          <h1 className="text-2xl font-black text-slate-900 mt-2">Customer Quotations</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Create branded quotations, email PDFs directly to clients, and convert accepted quotes into Customer POs or Invoices.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setShowReportModal(true)}
            className="h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-2 shadow-2xs cursor-pointer"
          >
            <BarChart3 className="size-4 text-teal-700" /> Quotations Report
          </button>
          {isServiceOnly && (
            <button
              onClick={() => setShowNewService(true)}
              className="h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
            >
              <Sparkles className="size-4 text-sky-600" /> Add Service Item
            </button>
          )}
          <button
            onClick={() => setShowCreate(true)}
            className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-2 shadow-2xs cursor-pointer"
          >
            <Plus className="size-4" /> New Quotation
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase text-slate-400">Total Quoted ({kpis.count})</p>
          <p className="text-xl font-black text-slate-900 mt-1 tabular-nums">KES {kpis.totalVal.toLocaleString()}</p>
        </div>
        <div className="bg-white border border-sky-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase text-sky-600">Sent / Awaiting</p>
          <p className="text-xl font-black text-sky-700 mt-1">{kpis.sent}</p>
        </div>
        <div className="bg-white border border-indigo-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase text-indigo-600">Accepted / LPO</p>
          <p className="text-xl font-black text-indigo-700 mt-1">{kpis.accepted}</p>
        </div>
        <div className="bg-white border border-emerald-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase text-emerald-600">Converted to Invoice</p>
          <p className="text-xl font-black text-emerald-700 mt-1">{kpis.invoiced}</p>
        </div>
      </div>

      {/* Filter Pills & Search */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {["all", "draft", "sent", "accepted", "invoiced"].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={cn(
                "px-3 py-1.5 rounded-xl text-xs font-bold capitalize cursor-pointer transition-colors",
                statusFilter === st ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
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
            placeholder="Search quotation #, title, or client..."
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
                <th className="py-3.5 px-5">Quote #</th>
                <th className="py-3.5 px-4">Client</th>
                <th className="py-3.5 px-4">Issue / Valid</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Total (KES)</th>
                <th className="py-3.5 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    Loading quotations...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No quotations match your filter. Click &ldquo;New Quotation&rdquo; to create one.
                  </td>
                </tr>
              ) : (
                filtered.map((qt) => (
                  <tr
                    key={qt.id}
                    onClick={() => setDrawerQuote(qt)}
                    className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-5">
                      <div className="font-bold text-slate-900">{qt.quotation_number}</div>
                      {qt.title && <div className="text-[11px] text-slate-500">{qt.title}</div>}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-700">
                      {qt.client_name || qt.customer_name || "Walk-in / General"}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500">
                      <div>{qt.issue_date}</div>
                      {qt.valid_until && <div className="text-[10px]">Valid: {qt.valid_until}</div>}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={cn(
                          "px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border",
                          qt.status === "invoiced"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : qt.status === "sent"
                            ? "bg-sky-50 text-sky-700 border-sky-200"
                            : qt.status === "accepted"
                            ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                            : "bg-slate-100 text-slate-600 border-slate-200"
                        )}
                      >
                        {qt.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                      {Number(qt.total).toLocaleString()}
                    </td>
                    <td className="py-3.5 px-5 text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => handlePreviewPdf(qt)}
                          disabled={loadingPdfId === qt.id}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                        >
                          {loadingPdfId === qt.id ? (
                            <Loader2 className="size-3.5 animate-spin text-indigo-600" />
                          ) : (
                            <Eye className="size-3.5" />
                          )}
                          <span>{loadingPdfId === qt.id ? "Loading..." : "PDF"}</span>
                        </button>
                        {qt.status !== "invoiced" && (
                          <button
                            onClick={() =>
                              convertToInvoice.mutate(
                                { id: qt.id },
                                { onSuccess: () => toast.success("Invoice created & synced!") }
                              )
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Receipt className="size-3.5" /> Invoice
                          </button>
                        )}
                        <button
                          onClick={() => setDrawerQuote(qt)}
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

      {/* Slide-Over Details Drawer */}
      {drawerQuote && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex justify-end">
          <div className="bg-white w-full max-w-lg h-full shadow-2xl border-l border-slate-200 p-6 overflow-y-auto space-y-5">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] font-black uppercase text-indigo-600">Quotation Details</span>
                <h2 className="text-xl font-black text-slate-900">{drawerQuote.quotation_number}</h2>
                <p className="text-xs text-slate-500">{drawerQuote.title || "Sales Proposal"}</p>
              </div>
              <button onClick={() => setDrawerQuote(null)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="size-5 text-slate-500" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200/80 text-xs">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400">Client</span>
                <div className="font-bold text-slate-900 mt-0.5">{drawerQuote.client_name || drawerQuote.customer_name || "General"}</div>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400">Total Estimate</span>
                <div className="font-mono font-black text-slate-900 mt-0.5">KES {Number(drawerQuote.total).toLocaleString()}</div>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <h3 className="text-[10px] font-black uppercase tracking-wider text-slate-400">Line Items</h3>
              <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100">
                {(drawerQuote.items || []).map((it: any, i: number) => (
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
                onClick={() => handlePreviewPdf(drawerQuote)}
                className="h-10 rounded-xl border border-slate-200 hover:bg-slate-50 font-bold text-slate-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Eye className="size-4" /> Preview PDF
              </button>
              <button
                onClick={() => openEmailModal(drawerQuote)}
                className="h-10 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 font-bold text-sky-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Mail className="size-4" /> Email PDF
              </button>
              <button
                onClick={() =>
                  convertToPO.mutate(
                    { id: drawerQuote.id },
                    {
                      onSuccess: () => {
                        toast.success("Converted to Customer PO & Onboarding Project!");
                        setDrawerQuote(null);
                      },
                    }
                  )
                }
                className="h-10 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 font-bold text-indigo-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ClipboardCheck className="size-4" /> Convert to PO
              </button>
              {drawerQuote.status !== "invoiced" && (
                <button
                  onClick={() =>
                    convertToInvoice.mutate(
                      { id: drawerQuote.id },
                      {
                        onSuccess: () => {
                          toast.success("Invoice created!");
                          setDrawerQuote(null);
                        },
                      }
                    )
                  }
                  className="h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 font-bold text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Receipt className="size-4" /> Convert to Invoice
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create Quotation Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-4xl w-full p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h2 className="text-lg font-black text-slate-900">Create Customer Quotation</h2>
              <button onClick={() => setShowCreate(false)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="size-4 text-slate-500" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4 mt-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Ref / Quote # (optional)</label>
                  <input
                    type="text"
                    value={form.quotation_number}
                    onChange={(e) => setForm({ ...form, quotation_number: e.target.value })}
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
                  <label className="block font-bold text-slate-700 mb-1">Subject / Title</label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. Fibre Setup / Advisory"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Valid Until</label>
                  <input
                    type="date"
                    value={form.valid_until}
                    onChange={(e) => setForm({ ...form, valid_until: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              {/* Inline Quick Add Client */}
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

              {/* Line Items with Line Totals */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-black uppercase tracking-wider text-slate-500 text-[10px]">
                    {isServiceOnly ? "Services & Equipment" : "Products & Services"}
                  </span>
                  <div className="flex items-center gap-3">
                    {isServiceOnly && (
                      <button
                        type="button"
                        onClick={() => setShowNewService(true)}
                        className="text-sky-600 font-bold hover:underline cursor-pointer"
                      >
                        + New Service Item
                      </button>
                    )}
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
                        placeholder="Item / Service name"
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

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tax Rate (%)</label>
                  <input
                    type="number"
                    value={form.tax_rate}
                    onChange={(e) => setForm({ ...form, tax_rate: e.target.value })}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Discount (KES)</label>
                  <input
                    type="number"
                    value={form.discount}
                    onChange={(e) => setForm({ ...form, discount: e.target.value })}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200"
                  />
                </div>
                <div className="p-3 rounded-xl bg-slate-900 text-white text-right space-y-0.5">
                  <div className="text-[10px] text-slate-400">
                    Sub: KES {subtotal.toLocaleString()} • VAT: KES {taxAmt.toLocaleString()}
                  </div>
                  <div className="text-base font-black">Total: KES {total.toLocaleString()}</div>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Terms &amp; Conditions</label>
                <textarea
                  rows={2}
                  value={form.terms}
                  onChange={(e) => setForm({ ...form, terms: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                />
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
                  disabled={createQuotation.isPending}
                  className="h-10 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
                >
                  {createQuotation.isPending ? "Saving..." : "Create Quotation"}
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
              <h2 className="text-base font-black text-slate-900">Email Quotation {emailModal.quotation_number}</h2>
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
                <label className="block font-bold text-slate-700 mb-1">Message (Branded PDF attached automatically)</label>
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
                <button
                  type="submit"
                  disabled={sendEmail.isPending}
                  className="h-9 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="size-3.5" /> {sendEmail.isPending ? "Sending..." : "Send PDF"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Add Service Item Modal */}
      {showNewService && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-base font-black text-slate-900">Add Service Item</h2>
              <button onClick={() => setShowNewService(false)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="size-4 text-slate-500" />
              </button>
            </div>
            <form onSubmit={handleAddService} className="space-y-3 mt-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Service Name *</label>
                <input
                  type="text"
                  required
                  value={newService.name}
                  onChange={(e) => setNewService({ ...newService, name: e.target.value })}
                  placeholder="e.g. ERP Implementation / Network Maintenance"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Standard Rate (KES)</label>
                <input
                  type="number"
                  required
                  value={newService.selling_price}
                  onChange={(e) => setNewService({ ...newService, selling_price: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={newService.description}
                  onChange={(e) => setNewService({ ...newService, description: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowNewService(false)} className="h-9 px-4 rounded-xl border border-slate-200 font-bold">
                  Cancel
                </button>
                <button type="submit" className="h-9 px-4 rounded-xl bg-indigo-600 text-white font-bold cursor-pointer">
                  Save Service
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
              <h3 className="text-sm font-black text-slate-900">{pdfTitle}</h3>
              <div className="flex items-center gap-2">
                {pdfUrl && (
                  <a
                    href={pdfUrl}
                    download={`${pdfTitle.replace(/\s+/g, "_")}.pdf`}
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
        open={showReportModal}
        onClose={() => setShowReportModal(false)}
        reportType="quotations_pipeline"
        title="Sales Quotations & Win-Rate Report"
      />
    </div>
  );
}
