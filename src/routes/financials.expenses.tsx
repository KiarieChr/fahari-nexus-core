import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { api } from "@/lib/api";
import { useExpenses, useCreateExpense, useApproveExpense, useRejectExpense } from "@/lib/api-financials";
import { useQueryClient } from "@tanstack/react-query";
import { useCompany } from "@/lib/api-hooks";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { PlusCircle, Wallet, UtilityPole, Zap, Droplet, Wifi, Plus, ArrowLeft, ArrowDownRight, CheckCircle2, Check, X, Printer, Clock, Download, Loader2 } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/financials/expenses")({
  component: ExpensesPage,
});

function ExpensesPage() {
  const { data: expensesList, isLoading } = useExpenses();
  const { data: company } = useCompany();
  const createExpense = useCreateExpense();
  const approveExpense = useApproveExpense();
  const rejectExpense = useRejectExpense();
  const queryClient = useQueryClient();

  const handleBulkCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const rows = lines.slice(1).map((line) => {
        const [title, amount, utility_type, date_incurred, description] = line.split(",").map((c) => c?.trim() || "");
        return { title, amount, utility_type: utility_type || "none", date_incurred: date_incurred || undefined, description };
      }).filter((r) => r.title && Number(r.amount) > 0);
      if (rows.length === 0) {
        toast.error("No valid rows found. Format: title,amount,utility_type,date_incurred,description");
        return;
      }
      const { data } = await api.post("/api/v1/accounting/expenses/bulk_import/", { rows });
      toast.success(`Loaded ${data.imported_count} expenditure(s)`);
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
    } catch {
      toast.error("Failed to import expenditures CSV");
    } finally {
      e.target.value = "";
    }
  };

  const [isOpen, setIsOpen] = useState(false);
  const [voucherExpense, setVoucherExpense] = useState<any | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const handleDownloadVoucherPdf = async (exp: any) => {
    setDownloadingPdf(true);
    try {
      const res = await api.get(`/api/v1/accounting/expenses/${exp.id}/voucher_pdf/`, {
        responseType: "blob",
      });
      const blob = new Blob([res.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `PCV-${exp.expense_number || exp.id}.pdf`;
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
  const [formData, setFormData] = useState({
    title: "",
    amount: "",
    utility_type: "none",
    date_incurred: new Date().toISOString().split("T")[0],
  });

  const handleApprove = async (exp: any) => {
    try {
      await approveExpense.mutateAsync(exp.id);
      toast.success(`Approved ${exp.expense_number} and posted to General Ledger.`);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Failed to approve expense");
    }
  };

  const handleReject = async (exp: any) => {
    try {
      await rejectExpense.mutateAsync(exp.id);
      toast.success(`Rejected ${exp.expense_number}.`);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Failed to reject expense");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await createExpense.mutateAsync({
      ...formData,
      amount: parseFloat(formData.amount),
    });
    setIsOpen(false);
    setFormData({
      title: "",
      amount: "",
      utility_type: "none",
      date_incurred: new Date().toISOString().split("T")[0],
    });
  };

  const getUtilityIcon = (type: string) => {
    switch (type) {
      case "water":
        return <Droplet className="size-4 text-blue-500" />;
      case "electricity":
        return <Zap className="size-4 text-amber-500" />;
      case "internet":
        return <Wifi className="size-4 text-emerald-500" />;
      default:
        return <Wallet className="size-4 text-slate-500" />;
    }
  };

  const expensesArr = Array.isArray(expensesList) ? expensesList : expensesList?.results || [];
  const totalExpenses = expensesArr
    .filter((exp: any) => !["Rejected", "Void"].includes(exp.status))
    .reduce((acc: number, exp: any) => acc + parseFloat(exp.amount || 0), 0);
  const approvedExpenses = expensesArr
    .filter((exp: any) => ["Approved", "Paid"].includes(exp.status))
    .reduce((acc: number, exp: any) => acc + parseFloat(exp.amount || 0), 0);
  const pendingExpenses = expensesArr
    .filter((exp: any) => exp.status === "Pending")
    .reduce((acc: number, exp: any) => acc + parseFloat(exp.amount || 0), 0);

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 bg-[#f1f5f9] min-h-screen font-sans">
      {/* Header Area */}
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Utilities &amp; Operating Expenses
            </h1>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live Expense Ledger
            </span>
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1">
            Record electricity, water, internet, vendor payouts, and store overheads.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/financials"
            className="h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-2 shadow-2xs transition-colors"
          >
            <ArrowLeft className="size-3.5" />
            <span>Financials Hub</span>
          </Link>

          <label className="h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-2 shadow-2xs transition-colors cursor-pointer">
            <Download className="size-3.5 text-indigo-600" />
            <span>Load CSV</span>
            <input type="file" accept=".csv" onChange={handleBulkCsvUpload} className="hidden" />
          </label>

          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
              <button className="h-10 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-2 shadow-2xs transition-colors cursor-pointer">
                <Plus className="size-4" />
                <span>Record Expense</span>
              </button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md bg-white text-slate-900 border border-slate-200 rounded-3xl p-6 font-sans">
              <DialogHeader>
                <DialogTitle className="text-lg font-black text-slate-900">Record New Expense</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Expense Title</label>
                  <input
                    required
                    placeholder="e.g. November Kenya Power Bill"
                    value={formData.title}
                    onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-none focus:bg-white focus:border-indigo-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Amount (KES)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    placeholder="0.00"
                    value={formData.amount}
                    onChange={(e) => setFormData((p) => ({ ...p, amount: e.target.value }))}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:bg-white focus:border-indigo-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Utility Category</label>
                  <select
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none cursor-pointer"
                    value={formData.utility_type}
                    onChange={(e) => setFormData((p) => ({ ...p, utility_type: e.target.value }))}
                  >
                    <option value="none">General Overhead</option>
                    <option value="water">Water Utility</option>
                    <option value="electricity">Electricity / Power</option>
                    <option value="internet">Internet &amp; Connectivity</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Date Incurred</label>
                  <input
                    type="date"
                    required
                    value={formData.date_incurred}
                    onChange={(e) => setFormData((p) => ({ ...p, date_incurred: e.target.value }))}
                    className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={createExpense.isPending}
                  className="w-full h-11 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-2xs transition-colors cursor-pointer disabled:opacity-50 mt-2"
                >
                  {createExpense.isPending ? "Recording..." : "Save & Post Expense"}
                </button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs flex flex-col justify-between min-h-[130px]">
          <div className="absolute inset-0 bg-gradient-to-br from-rose-500/10 via-rose-500/5 to-transparent pointer-events-none" />
          <div className="relative z-10 flex items-start justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Total Recorded Outflow
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
              <ArrowDownRight className="size-3" />
              All Active
            </span>
          </div>
          <div className="relative z-10 mt-3">
            <div className="text-2xl font-black text-rose-600 tabular-nums tracking-tight">
              KES {totalExpenses.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
            </div>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">Approved + pending operational costs</p>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs flex flex-col justify-between min-h-[130px]">
          <div className="absolute inset-0 bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-transparent pointer-events-none" />
          <div className="relative z-10 flex items-start justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Approved / Posted to GL
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <CheckCircle2 className="size-3" />
              Posted
            </span>
          </div>
          <div className="relative z-10 mt-3">
            <div className="text-2xl font-black text-slate-900 tabular-nums tracking-tight">
              KES {approvedExpenses.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
            </div>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">Reconciled in General Ledger</p>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs flex flex-col justify-between min-h-[130px]">
          <div className="absolute inset-0 bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent pointer-events-none" />
          <div className="relative z-10 flex items-start justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Pending Approval
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
              <Clock className="size-3" />
              Awaiting Signoff
            </span>
          </div>
          <div className="relative z-10 mt-3">
            <div className="text-2xl font-black text-amber-600 tabular-nums tracking-tight">
              KES {pendingExpenses.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}
            </div>
            <p className="text-[11px] text-slate-500 font-medium mt-0.5">Approve below to post to GL</p>
          </div>
        </div>
      </div>

      {/* Expenses Table */}
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-2xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-black text-sm text-slate-900 tracking-tight">
            Operating Expense &amp; Petty Cash Ledger
          </h3>
          <span className="text-xs font-bold text-slate-400">
            {expensesArr.length} Records
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
              <tr>
                <th className="py-3.5 px-4 sm:px-6">Date Incurred</th>
                <th className="py-3.5 px-4">Expense Voucher #</th>
                <th className="py-3.5 px-4">Utility Type</th>
                <th className="py-3.5 px-4">Title / Purpose</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Amount (KES)</th>
                <th className="py-3.5 px-4 sm:px-6 text-right">Actions &amp; Voucher</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600 mx-auto" />
                  </td>
                </tr>
              ) : expensesArr.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-16 text-center text-slate-400">
                    <Wallet className="size-8 mx-auto mb-2 opacity-30" />
                    <span>No operating expenses recorded yet.</span>
                  </td>
                </tr>
              ) : (
                expensesArr.map((exp: any) => (
                  <tr key={exp.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 px-4 sm:px-6 font-medium text-slate-600 whitespace-nowrap">
                      {format(new Date(exp.date_incurred), "MMM d, yyyy")}
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-indigo-600">
                      {exp.expense_number || `EXP-${exp.id}`}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2 capitalize">
                        {getUtilityIcon(exp.utility_type)}
                        <span className="font-semibold text-slate-800">
                          {exp.utility_type === "none" ? "General" : exp.utility_type}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-800">{exp.title}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={cn(
                          "inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border",
                          exp.status === "Approved" || exp.status === "Paid"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : exp.status === "Rejected" || exp.status === "Void"
                            ? "bg-rose-50 text-rose-700 border-rose-200"
                            : "bg-amber-50 text-amber-800 border-amber-200"
                        )}
                      >
                        {exp.status || "Pending"}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-black tabular-nums text-rose-600 text-sm">
                      KES {parseFloat(exp.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3.5 px-4 sm:px-6 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {exp.status === "Pending" && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleApprove(exp)}
                              disabled={approveExpense.isPending}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 cursor-pointer"
                              title="Approve & Post to GL"
                            >
                              <Check className="size-3" /> Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => handleReject(exp)}
                              disabled={rejectExpense.isPending}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 cursor-pointer"
                              title="Reject Expense"
                            >
                              <X className="size-3" />
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => setVoucherExpense(exp)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200 hover:bg-slate-200/70 cursor-pointer"
                          title="View / Print Petty Cash Voucher"
                        >
                          <Printer className="size-3" /> Voucher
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

      {/* Printable Petty Cash Voucher Modal */}
      {voucherExpense && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 print:bg-white print:p-0">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-lg overflow-hidden print:border-0 print:shadow-none">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between print:hidden">
              <h3 className="text-sm font-black text-slate-900">Petty Cash Voucher</h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={downloadingPdf}
                  onClick={() => handleDownloadVoucherPdf(voucherExpense)}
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
                  onClick={() => setVoucherExpense(null)}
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
                    Petty Cash Voucher
                  </span>
                  <p className="font-mono font-black text-sm text-slate-900 mt-1">
                    PCV-{voucherExpense.expense_number || voucherExpense.id}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Date: {format(new Date(voucherExpense.date_incurred), "dd MMM yyyy")}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200/70">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Payee / Vendor</span>
                  <span className="font-bold text-slate-900">
                    {voucherExpense.supplier_name || voucherExpense.vendor_name || "Petty Cash Custodian"}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Category</span>
                  <span className="font-bold text-slate-900 capitalize">
                    {voucherExpense.utility_type === "none" ? "General Petty Cash" : `${voucherExpense.utility_type} Utility`}
                  </span>
                </div>
                <div className="col-span-2">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Purpose / Particulars</span>
                  <span className="font-bold text-slate-900">{voucherExpense.title}</span>
                  {voucherExpense.description && (
                    <p className="text-[11px] text-slate-500 mt-0.5">{voucherExpense.description}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between p-4 rounded-xl bg-slate-900 text-white">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">Amount Disbursed</span>
                <span className="text-lg font-black font-mono tabular-nums">
                  KES {parseFloat(voucherExpense.amount || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-6">
                <div className="border-t border-slate-300 pt-1.5 text-center">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Prepared By</p>
                </div>
                <div className="border-t border-slate-300 pt-1.5 text-center">
                  <p className="text-[10px] font-bold uppercase text-slate-400">
                    Approved By {voucherExpense.approved_by_name ? `(${voucherExpense.approved_by_name})` : ""}
                  </p>
                </div>
                <div className="border-t border-slate-300 pt-1.5 text-center">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Received By (Sign)</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
