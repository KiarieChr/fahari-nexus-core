import React, { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Briefcase,
  Plus,
  Download,
  RefreshCw,
  ShieldCheck,
  X,
  Loader2,
} from "lucide-react";
import {
  useConsultationInvoices,
  useCreateConsultationInvoice,
  useFiscalizeInvoice,
  downloadInvoicePdf,
} from "@/lib/api-field-service";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/consultations")({
  head: () => ({ meta: [{ title: "Consultations & Bills (eTIMS) — Fahari Nexus" }] }),
  component: ConsultationsBillingPage,
});

function ConsultationsBillingPage() {
  const { data: invoices = [], isLoading } = useConsultationInvoices();
  const createInvoice = useCreateConsultationInvoice();
  const fiscalizeInvoice = useFiscalizeInvoice();

  const [isModal, setIsModal] = useState(false);
  const [form, setForm] = useState({
    client_project: "",
    service_name: "",
    quantity: 1,
    unit_price: "",
    tax_rate: 16,
    apply_wht: false,
    notes: "",
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number(form.quantity || 1);
    const rate = Number(form.unit_price || 0);
    const sub = qty * rate;
    const tax = (sub * Number(form.tax_rate || 0)) / 100;
    const wht = form.apply_wht ? sub * 0.05 : 0;
    const total = sub + tax;
    const today = new Date().toISOString().split("T")[0];

    try {
      const res = await createInvoice.mutateAsync({
        project: form.client_project,
        issue_date: today,
        due_date: today,
        subtotal: sub,
        tax_rate: Number(form.tax_rate || 0),
        tax_amount: tax,
        wht_amount: wht,
        total,
        status: "Sent",
        notes: form.notes,
        items: [{ name: form.service_name, quantity: qty, unit_price: rate, subtotal: sub }],
      });
      toast.success(`Consultation Bill ${res.invoice_number} issued${res.etims_cu_id ? ` & eTIMS synced (${res.etims_cu_id})` : ""}`);
      setIsModal(false);
      setForm({ client_project: "", service_name: "", quantity: 1, unit_price: "", tax_rate: 16, apply_wht: false, notes: "" });
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Failed to issue consultation bill");
    }
  };

  return (
    <div className="min-h-screen bg-[#f1f5f9] p-4 sm:p-6 lg:p-8 font-sans text-slate-800">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="size-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Briefcase className="size-6 text-indigo-400" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                Advisory, Retainers &amp; eTIMS
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-1">
                Consultation Services &amp; Bills
              </h1>
              <p className="text-xs text-slate-500 font-medium">
                Issue consultation &amp; service invoices with optional 5% WHT and automatic KRA eTIMS online/offline fiscalization.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsModal(true)}
            className="px-4 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="size-4" /> New Consultation Bill
          </button>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-400">
              <tr>
                <th className="py-3 px-4">Invoice #</th>
                <th className="py-3 px-4">Client / Engagement</th>
                <th className="py-3 px-4">Issue Date</th>
                <th className="py-3 px-4 text-right">Total (KES)</th>
                <th className="py-3 px-4">eTIMS Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr><td colSpan={6} className="py-10 text-center"><Loader2 className="size-5 animate-spin mx-auto text-indigo-600" /></td></tr>
              ) : invoices.length === 0 ? (
                <tr><td colSpan={6} className="py-10 text-center text-slate-400">No consultation bills issued yet.</td></tr>
              ) : (
                invoices.map((inv: any) => (
                  <tr key={inv.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">{inv.invoice_number}</td>
                    <td className="py-3 px-4 font-semibold text-slate-800">{inv.client_name || inv.project || "—"}</td>
                    <td className="py-3 px-4 font-mono text-slate-500">{inv.issue_date}</td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                      {Number(inv.total || 0).toLocaleString()}
                    </td>
                    <td className="py-3 px-4">
                      {inv.etims_cu_id ? (
                        <span className={cn(
                          "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border",
                          inv.etims_status === "submitted"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        )}>
                          <ShieldCheck className="size-3" /> {inv.etims_cu_id} ({inv.etims_status})
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400 font-semibold">{inv.etims_enabled ? "Not synced" : "eTIMS Inactive"}</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right space-x-1.5">
                      {inv.etims_enabled && inv.etims_status !== "submitted" && (
                        <button
                          type="button"
                          onClick={async () => {
                            await fiscalizeInvoice.mutateAsync({ invoiceId: inv.id, force_online: true });
                            toast.success(`Synced ${inv.invoice_number} to eTIMS`);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold hover:bg-blue-100 cursor-pointer"
                        >
                          <RefreshCw className="size-3" /> Sync eTIMS
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => downloadInvoicePdf(inv.id, `${inv.invoice_number}.pdf`)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer"
                      >
                        <Download className="size-3" /> PDF
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">Issue Consultation Bill</h3>
              <button type="button" onClick={() => setIsModal(false)} className="p-1 text-slate-400 cursor-pointer"><X className="size-4" /></button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-3 text-xs">
              <input required placeholder="Client / Engagement Name" value={form.client_project} onChange={(e) => setForm({ ...form, client_project: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold" />
              <input required placeholder="Consultation Service (e.g. Network Architecture Audit)" value={form.service_name} onChange={(e) => setForm({ ...form, service_name: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold" />
              <div className="grid grid-cols-3 gap-2">
                <input type="number" min={1} required placeholder="Qty / Days" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value || 1) })} className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono font-bold" />
                <input type="number" step="0.01" required placeholder="Rate (KES)" value={form.unit_price} onChange={(e) => setForm({ ...form, unit_price: e.target.value })} className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono font-bold col-span-2" />
              </div>
              <div className="flex items-center justify-between">
                <label className="inline-flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                  <input type="checkbox" checked={form.apply_wht} onChange={(e) => setForm({ ...form, apply_wht: e.target.checked })} />
                  Record 5% Withholding Tax (WHT)
                </label>
                <span className="font-mono text-slate-500">VAT: {form.tax_rate}%</span>
              </div>
              <textarea rows={2} placeholder="Scope / Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2" />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsModal(false)} className="px-4 py-2 rounded-xl font-bold text-slate-600 cursor-pointer">Cancel</button>
                <button type="submit" disabled={createInvoice.isPending} className="px-5 py-2 rounded-xl font-bold bg-indigo-600 text-white cursor-pointer">Issue &amp; Sync</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
