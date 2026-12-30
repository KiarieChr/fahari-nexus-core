import React, { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import {
  useSupplierVouchers,
  useCreateSupplierVoucher,
  useVoidSupplierVoucher,
  useLedgers,
} from "@/lib/api-financials";
import { useCompany } from "@/lib/api-hooks";
import {
  Receipt,
  Plus,
  Printer,
  Ban,
  CheckCircle2,
  Wallet,
  X,
  Loader2,
  Building2,
  Download,
  Smartphone,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/purchases/vouchers")({
  head: () => ({
    meta: [
      { title: "Supplier Payment Vouchers — Fahari Nexus" },
      { name: "description", content: "Issue, print, and post supplier payment vouchers against purchases." },
    ],
  }),
  component: SupplierPaymentVouchersPage,
});

function SupplierPaymentVouchersPage() {
  const queryClient = useQueryClient();
  const [payingB2CId, setPayingB2CId] = useState<number | null>(null);
  const { data: vouchers = [], isLoading } = useSupplierVouchers();
  const { data: company } = useCompany();
  const { data: ledgersData } = useLedgers();
  const createVoucher = useCreateSupplierVoucher();
  const voidVoucher = useVoidSupplierVoucher();

  const { data: suppliers = [] } = useQuery({
    queryKey: ["suppliers-all"],
    queryFn: async () => {
      const res = await api.get("/api/v1/suppliers/");
      return res.data.results || res.data || [];
    },
  });

  const { data: purchases = [] } = useQuery({
    queryKey: ["purchases-all"],
    queryFn: async () => {
      const res = await api.get("/api/v1/purchases/");
      return res.data.results || res.data || [];
    },
  });

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [printVoucher, setPrintVoucher] = useState<any | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const handleDownloadVoucherPdf = async (voucher: any) => {
    setDownloadingPdf(true);
    try {
      const res = await api.get(`/api/v1/accounting/supplier-vouchers/${voucher.id}/voucher_pdf/`, {
        responseType: "blob",
      });
      const blob = new Blob([res.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${voucher.voucher_number || `SPV-${voucher.id}`}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error("Failed to generate branded PDF voucher");
    } finally {
      setDownloadingPdf(false);
    }
  };
  const [formState, setFormState] = useState({
    supplier: "",
    purchase: "",
    payment_date: new Date().toISOString().split("T")[0],
    amount: "",
    payment_method: "Bank Transfer",
    payment_account: "",
    reference: "",
    notes: "",
  });

  const assetLedgers = useMemo(() => {
    const list = Array.isArray(ledgersData) ? ledgersData : (ledgersData as any)?.results || [];
    return list.filter(
      (l: any) =>
        (l.account_type_name || "").toLowerCase().includes("asset") ||
        String(l.code).startsWith("1")
    );
  }, [ledgersData]);

  const stats = useMemo(() => {
    const posted = vouchers.filter((v: any) => v.status === "Posted");
    const totalDisbursed = posted.reduce((acc: number, v: any) => acc + parseFloat(v.amount || 0), 0);
    return {
      totalDisbursed,
      postedCount: posted.length,
      voidCount: vouchers.filter((v: any) => v.status === "Void").length,
    };
  }, [vouchers]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.supplier || !formState.amount) {
      toast.error("Supplier and amount are required.");
      return;
    }
    try {
      await createVoucher.mutateAsync({
        supplier: Number(formState.supplier),
        purchase: formState.purchase ? Number(formState.purchase) : null,
        payment_date: formState.payment_date,
        amount: parseFloat(formState.amount),
        payment_method: formState.payment_method,
        payment_account: formState.payment_account ? Number(formState.payment_account) : null,
        reference: formState.reference.trim() || null,
        notes: formState.notes.trim() || null,
      });
      toast.success("Supplier payment voucher issued and posted to GL!");
      setIsCreateOpen(false);
      setFormState({
        supplier: "",
        purchase: "",
        payment_date: new Date().toISOString().split("T")[0],
        amount: "",
        payment_method: "Bank Transfer",
        payment_account: "",
        reference: "",
        notes: "",
      });
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || err?.response?.data?.amount?.[0] || "Failed to issue voucher");
    }
  };

  const handleVoid = async (voucher: any) => {
    try {
      await voidVoucher.mutateAsync(voucher.id);
      toast.success(`Voided voucher ${voucher.voucher_number} and reversed GL entry.`);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Failed to void voucher");
    }
  };

  const handlePayB2C = async (voucher: any) => {
    const phone = window.prompt(
      `Confirm M-Pesa phone number for ${voucher.supplier_name} (KES ${voucher.amount}):`,
      voucher.supplier_phone || ""
    );
    if (!phone) return;
    setPayingB2CId(voucher.id);
    try {
      const { data } = await api.post(`/api/v1/accounting/supplier-vouchers/${voucher.id}/pay-b2c/`, {
        phone_number: phone.trim(),
      });
      toast.success(`M-Pesa B2C submitted (${data.originator_conversation_id}).`);
      queryClient.invalidateQueries({ queryKey: ["supplier-vouchers"] });
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to initiate M-Pesa B2C payment.");
    } finally {
      setPayingB2CId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#f1f5f9] p-4 sm:p-6 lg:p-8 font-sans text-slate-800">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="size-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-md shrink-0">
              <Receipt className="size-6 text-indigo-400" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                Purchases &amp; Payables
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-1">
                Supplier Payment Vouchers
              </h1>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Issue payment vouchers to suppliers, link purchase orders, and post A/P settlements to GL.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs transition-all cursor-pointer"
          >
            <Plus className="size-4" />
            <span>New Payment Voucher</span>
          </button>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <Wallet className="size-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Supplier Payouts</p>
              <p className="text-xl font-black text-slate-900 tabular-nums">
                KES {stats.totalDisbursed.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
            </div>
          </div>
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="size-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Posted Vouchers</p>
              <p className="text-xl font-black text-slate-900">{stats.postedCount}</p>
            </div>
          </div>
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
              <Ban className="size-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Voided</p>
              <p className="text-xl font-black text-slate-900">{stats.voidCount}</p>
            </div>
          </div>
        </div>

        {/* Vouchers Table */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-2xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-black text-sm text-slate-900">Issued Supplier Vouchers</h3>
            <span className="text-xs font-bold text-slate-400">{vouchers.length} Records</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3.5 px-4 sm:px-6">Date</th>
                  <th className="py-3.5 px-4">Voucher #</th>
                  <th className="py-3.5 px-4">Supplier</th>
                  <th className="py-3.5 px-4">Purchase Order</th>
                  <th className="py-3.5 px-4">Method / Ref</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Amount (KES)</th>
                  <th className="py-3.5 px-4 sm:px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
                {isLoading ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center">
                      <Loader2 className="size-6 animate-spin mx-auto text-indigo-600" />
                    </td>
                  </tr>
                ) : vouchers.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-16 text-center text-slate-400">
                      <Building2 className="size-8 mx-auto mb-2 opacity-30" />
                      <span>No supplier payment vouchers issued yet.</span>
                    </td>
                  </tr>
                ) : (
                  vouchers.map((v: any) => (
                    <tr key={v.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 sm:px-6 whitespace-nowrap">
                        {format(new Date(v.payment_date), "MMM d, yyyy")}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-indigo-600">
                        {v.voucher_number}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-900">{v.supplier_name}</td>
                      <td className="py-3.5 px-4 font-mono text-slate-600">
                        {v.purchase_number || "General A/P"}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-slate-800">{v.payment_method}</span>
                        {v.reference && <span className="text-slate-400 ml-1.5">({v.reference})</span>}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={cn(
                            "inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border",
                            v.status === "Posted"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-slate-100 text-slate-600 border-slate-200"
                          )}
                        >
                          {v.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-black tabular-nums text-slate-900">
                        KES {parseFloat(v.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3.5 px-4 sm:px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPrintVoucher(v)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200/70 cursor-pointer"
                          >
                            <Printer className="size-3" /> Print
                          </button>
                          {v.status !== "Void" && !v.b2c_status?.receipt && (
                            <button
                              type="button"
                              disabled={payingB2CId === v.id}
                              onClick={() => handlePayB2C(v)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 cursor-pointer disabled:opacity-50"
                            >
                              {payingB2CId === v.id ? (
                                <Loader2 className="size-3 animate-spin" />
                              ) : (
                                <Smartphone className="size-3" />
                              )}
                              Pay M-Pesa B2C
                            </button>
                          )}
                          {v.b2c_status?.receipt && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-mono font-bold">
                              B2C: {v.b2c_status.receipt}
                            </span>
                          )}
                          {v.status === "Posted" && (
                            <button
                              type="button"
                              onClick={() => handleVoid(v)}
                              disabled={voidVoucher.isPending}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 cursor-pointer"
                            >
                              <Ban className="size-3" /> Void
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
      </div>

      {/* Create Voucher Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-3xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-black text-slate-900">Issue Supplier Payment Voucher</h2>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Supplier *</label>
                  <select
                    required
                    value={formState.supplier}
                    onChange={(e) => setFormState({ ...formState, supplier: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-900"
                  >
                    <option value="">Select supplier...</option>
                    {suppliers.map((s: any) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Purchase Order (Optional)</label>
                  <select
                    value={formState.purchase}
                    onChange={(e) => setFormState({ ...formState, purchase: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-900"
                  >
                    <option value="">General A/P Settlement</option>
                    {purchases.map((p: any) => (
                      <option key={p.id} value={p.id}>
                        {p.purchase_number || `PO-${p.id}`} (KES {p.total_amount || p.total || 0})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Amount (KES) *</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formState.amount}
                    onChange={(e) => setFormState({ ...formState, amount: e.target.value })}
                    placeholder="0.00"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-900"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Payment Date</label>
                  <input
                    type="date"
                    required
                    value={formState.payment_date}
                    onChange={(e) => setFormState({ ...formState, payment_date: e.target.value })}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Payment Method</label>
                  <select
                    value={formState.payment_method}
                    onChange={(e) => setFormState({ ...formState, payment_method: e.target.value })}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-900"
                  >
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="M-Pesa">M-Pesa</option>
                    <option value="Cash">Cash</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Reference / Cheque #</label>
                  <input
                    type="text"
                    value={formState.reference}
                    onChange={(e) => setFormState({ ...formState, reference: e.target.value })}
                    placeholder="e.g. MPESA-REF / CHQ-102"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium text-slate-900"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Credit Ledger Account (Optional)</label>
                <select
                  value={formState.payment_account}
                  onChange={(e) => setFormState({ ...formState, payment_account: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold text-slate-900"
                >
                  <option value="">Auto-resolve from Payment Method</option>
                  {assetLedgers.map((l: any) => (
                    <option key={l.id} value={l.id}>{l.code} — {l.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Notes</label>
                <textarea
                  rows={2}
                  value={formState.notes}
                  onChange={(e) => setFormState({ ...formState, notes: e.target.value })}
                  placeholder="Optional payment remarks..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-medium text-slate-900"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 rounded-xl font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createVoucher.isPending}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl font-bold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                >
                  {createVoucher.isPending && <Loader2 className="size-3.5 animate-spin" />}
                  <span>Issue &amp; Post Voucher</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Supplier Payment Voucher Modal */}
      {printVoucher && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 print:bg-white print:p-0">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-lg overflow-hidden print:border-0 print:shadow-none">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between print:hidden">
              <h3 className="text-sm font-black text-slate-900">Supplier Payment Voucher</h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={downloadingPdf}
                  onClick={() => handleDownloadVoucherPdf(printVoucher)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 cursor-pointer"
                >
                  {downloadingPdf ? <Loader2 className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}
                  <span>Download PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
                >
                  <Printer className="size-3.5" /> Print
                </button>
                <button
                  type="button"
                  onClick={() => setPrintVoucher(null)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-5 text-xs">
              <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                <div>
                  <h2 className="text-base font-black text-slate-900 uppercase">{company?.name || "Fahari Nexus"}</h2>
                  <p className="text-[11px] text-slate-500">{company?.primary_address || "Head Office"}</p>
                  {company?.tax_id && <p className="text-[11px] font-mono text-slate-500">PIN: {company.tax_id}</p>}
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                    Supplier Payment Voucher
                  </span>
                  <p className="font-mono font-black text-sm text-slate-900 mt-1">{printVoucher.voucher_number}</p>
                  <p className="text-[11px] text-slate-500">
                    Date: {format(new Date(printVoucher.payment_date), "dd MMM yyyy")}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200/70">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Payee (Supplier)</span>
                  <span className="font-bold text-slate-900">{printVoucher.supplier_name}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Purchase Order Ref</span>
                  <span className="font-bold font-mono text-slate-900">{printVoucher.purchase_number || "General A/P"}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Payment Method</span>
                  <span className="font-bold text-slate-900">{printVoucher.payment_method}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Transaction Ref</span>
                  <span className="font-bold font-mono text-slate-900">{printVoucher.reference || "—"}</span>
                </div>
                {printVoucher.notes && (
                  <div className="col-span-2">
                    <span className="text-[10px] font-bold uppercase text-slate-400 block">Notes</span>
                    <span className="text-slate-700">{printVoucher.notes}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between p-4 rounded-xl bg-slate-900 text-white">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">Total Paid</span>
                <span className="text-lg font-black font-mono tabular-nums">
                  KES {parseFloat(printVoucher.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-6">
                <div className="border-t border-slate-300 pt-1.5 text-center">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Prepared By</p>
                </div>
                <div className="border-t border-slate-300 pt-1.5 text-center">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Authorized By</p>
                </div>
                <div className="border-t border-slate-300 pt-1.5 text-center">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Supplier Sign</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
