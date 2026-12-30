import React, { useState, useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Smartphone,
  Plus,
  CheckCircle2,
  Loader2,
  Users,
  Coins,
  Clock,
  Send,
} from "lucide-react";
import { useProjects } from "@/lib/api-field-service";
import { useLedgers } from "@/lib/api-financials";
import { useUserProfile } from "@/lib/api-hooks";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/purchases/casuals")({
  head: () => ({
    meta: [{ title: "Casuals & M-Pesa B2C Payouts — Fahari Nexus" }],
  }),
  component: CasualsPaymentsPage,
});

function CasualsPaymentsPage() {
  const qc = useQueryClient();
  const { data: profile } = useUserProfile();
  const { data: projects = [] } = useProjects();
  const { data: ledgersData } = useLedgers();

  const [statusFilter, setStatusFilter] = useState("all");
  const [showCreate, setShowCreate] = useState(false);
  const [payingId, setPayingId] = useState<number | null>(null);
  const [form, setForm] = useState({
    worker_name: "",
    phone_number: "",
    national_id: "",
    work_description: "",
    project: "",
    days_worked: "1",
    daily_rate: "",
    expense_account: "",
  });

  const { data: casuals = [], isLoading } = useQuery({
    queryKey: ["casual-payments"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/accounting/casual-payments/");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });

  const createCasual = useMutation({
    mutationFn: async () => {
      const { data } = await api.post("/api/v1/accounting/casual-payments/", {
        worker_name: form.worker_name.trim(),
        phone_number: form.phone_number.trim(),
        national_id: form.national_id.trim(),
        work_description: form.work_description.trim(),
        project: form.project ? Number(form.project) : null,
        days_worked: Number(form.days_worked || 1),
        daily_rate: Number(form.daily_rate || 0),
        expense_account: form.expense_account ? Number(form.expense_account) : null,
      });
      return data;
    },
    onSuccess: () => {
      toast.success("Casual payment recorded (Pending approval).");
      qc.invalidateQueries({ queryKey: ["casual-payments"] });
      setShowCreate(false);
      setForm({
        worker_name: "",
        phone_number: "",
        national_id: "",
        work_description: "",
        project: "",
        days_worked: "1",
        daily_rate: "",
        expense_account: "",
      });
    },
    onError: (err: any) => toast.error(err?.response?.data?.detail || "Failed to save casual payment."),
  });

  const approveCasual = useMutation({
    mutationFn: async (id: number) => {
      const { data } = await api.post(`/api/v1/accounting/casual-payments/${id}/approve/`);
      return data;
    },
    onSuccess: () => {
      toast.success("Casual payment approved & expense posted.");
      qc.invalidateQueries({ queryKey: ["casual-payments"] });
    },
    onError: (err: any) => toast.error(err?.response?.data?.error || "Permission denied."),
  });

  const handlePayB2C = async (cp: any) => {
    setPayingId(cp.id);
    try {
      const { data } = await api.post(`/api/v1/accounting/casual-payments/${cp.id}/pay-b2c/`);
      toast.success(`M-Pesa B2C submitted (${data.originator_conversation_id}).`);
      qc.invalidateQueries({ queryKey: ["casual-payments"] });
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to initiate M-Pesa B2C payout.");
    } finally {
      setPayingId(null);
    }
  };

  const canApprove = useMemo(() => {
    if (profile?.is_superuser) return true;
    const perms: string[] = Array.isArray(profile?.permissions) ? profile.permissions : [];
    return perms.includes("accounting.can_approve_expense");
  }, [profile]);

  const list: any[] = Array.isArray(casuals) ? casuals : [];
  const projectList: any[] = Array.isArray(projects) ? projects : (projects as any)?.results || [];
  const ledgers: any[] = Array.isArray(ledgersData) ? ledgersData : (ledgersData as any)?.results || [];
  const expenseLedgers = ledgers.filter((l) => !l.is_group && String(l.account_type_name || "").toLowerCase().includes("expense"));

  const stats = useMemo(() => {
    const pending = list.filter((c) => c.status === "Pending").length;
    const approved = list.filter((c) => c.status === "Approved").length;
    const paidTotal = list.filter((c) => c.status === "Paid").reduce((s, c) => s + Number(c.total_amount || 0), 0);
    return { total: list.length, pending, approved, paidTotal };
  }, [list]);

  const filtered = list.filter((c) => statusFilter === "all" || c.status === statusFilter);
  const previewTotal = Math.max(1, Number(form.days_worked || 1)) * Number(form.daily_rate || 0);

  return (
    <div className="min-h-screen bg-[#f1f5f9] p-4 sm:p-6 lg:p-8 font-sans text-slate-800">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 inline-flex items-center gap-1.5">
              <Smartphone className="size-3.5" /> Safaricom Daraja B2C
            </span>
            <h1 className="text-2xl font-black text-slate-900 mt-2">Casuals &amp; M-Pesa B2C Payouts</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Record temporary / casual worker wages, approve expenses, and disburse directly to M-Pesa via Daraja B2C.
            </p>
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="size-4" /> New Casual Payment
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
            <p className="text-[10px] font-bold uppercase text-slate-400">Total Records</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{stats.total}</p>
          </div>
          <div className="bg-white border border-amber-200/80 rounded-2xl p-4 shadow-2xs">
            <p className="text-[10px] font-bold uppercase text-amber-600">Pending Approval</p>
            <p className="text-2xl font-black text-amber-700 mt-1">{stats.pending}</p>
          </div>
          <div className="bg-white border border-indigo-200/80 rounded-2xl p-4 shadow-2xs">
            <p className="text-[10px] font-bold uppercase text-indigo-600">Ready for B2C</p>
            <p className="text-2xl font-black text-indigo-700 mt-1">{stats.approved}</p>
          </div>
          <div className="bg-white border border-emerald-200/80 rounded-2xl p-4 shadow-2xs">
            <p className="text-[10px] font-bold uppercase text-emerald-600">Paid via M-Pesa</p>
            <p className="text-2xl font-black text-emerald-700 mt-1 tabular-nums">
              KES {stats.paidTotal.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-3 shadow-2xs flex items-center gap-1.5 flex-wrap">
          {["all", "Pending", "Approved", "Paid", "Failed"].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={cn(
                "px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer",
                statusFilter === st ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600"
              )}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-black uppercase tracking-wider text-slate-400">
                  <th className="py-3.5 px-5">Worker</th>
                  <th className="py-3.5 px-4">Phone / ID</th>
                  <th className="py-3.5 px-4">Project / Work</th>
                  <th className="py-3.5 px-4">Days × Rate</th>
                  <th className="py-3.5 px-4 text-right">Total (KES)</th>
                  <th className="py-3.5 px-4">Status / B2C</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400">
                      Loading casual payments...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      No casual payments recorded yet.
                    </td>
                  </tr>
                ) : (
                  filtered.map((cp) => (
                    <tr key={cp.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5 font-bold text-slate-900">{cp.worker_name}</td>
                      <td className="py-3.5 px-4">
                        <div className="font-mono text-slate-700">{cp.phone_number}</div>
                        {cp.national_id && <div className="text-[10px] text-slate-400">ID: {cp.national_id}</div>}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-700">{cp.project_name || "General"}</div>
                        <div className="text-[11px] text-slate-400">{cp.work_description || "—"}</div>
                      </td>
                      <td className="py-3.5 px-4 tabular-nums">
                        {cp.days_worked}d × KES {Number(cp.daily_rate || 0).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                        {Number(cp.total_amount || 0).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col gap-1 items-start">
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border",
                              cp.status === "Paid"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : cp.status === "Approved"
                                ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                                : cp.status === "Failed"
                                ? "bg-rose-50 text-rose-700 border-rose-200"
                                : "bg-amber-50 text-amber-700 border-amber-200"
                            )}
                          >
                            {cp.status}
                          </span>
                          {cp.payment_reference && (
                            <span className="text-[10px] font-mono text-emerald-700">Ref: {cp.payment_reference}</span>
                          )}
                          {cp.b2c_status?.status === "submitted" && (
                            <span className="text-[10px] font-semibold text-sky-700">B2C Submitted...</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {canApprove && cp.status === "Pending" && (
                            <button
                              onClick={() => approveCasual.mutate(cp.id)}
                              className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <CheckCircle2 className="size-3" /> Approve
                            </button>
                          )}
                          {canApprove && (cp.status === "Approved" || cp.status === "Failed") && (
                            <button
                              disabled={payingId === cp.id}
                              onClick={() => handlePayB2C(cp)}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            >
                              {payingId === cp.id ? (
                                <Loader2 className="size-3 animate-spin" />
                              ) : (
                                <Send className="size-3" />
                              )}
                              Pay M-Pesa B2C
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

      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-xs">
            <h2 className="text-base font-black text-slate-900">New Casual Worker Payment</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createCasual.mutate();
              }}
              className="space-y-3"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-600 block mb-1">Worker Name *</label>
                  <input
                    required
                    value={form.worker_name}
                    onChange={(e) => setForm({ ...form, worker_name: e.target.value })}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">M-Pesa Phone *</label>
                  <input
                    required
                    value={form.phone_number}
                    onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
                    placeholder="0712345678"
                    className="w-full h-9 px-3 rounded-xl border border-slate-200"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-600 block mb-1">National ID</label>
                  <input
                    value={form.national_id}
                    onChange={(e) => setForm({ ...form, national_id: e.target.value })}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">Project (Optional)</label>
                  <select
                    value={form.project}
                    onChange={(e) => setForm({ ...form, project: e.target.value })}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="">General</option>
                    {projectList.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-600 block mb-1">Days *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={form.days_worked}
                    onChange={(e) => setForm({ ...form, days_worked: e.target.value })}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">Daily Rate *</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={form.daily_rate}
                    onChange={(e) => setForm({ ...form, daily_rate: e.target.value })}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">Total</label>
                  <div className="h-9 px-3 rounded-xl bg-slate-100 flex items-center font-mono font-bold">
                    KES {previewTotal.toLocaleString()}
                  </div>
                </div>
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">Expense Account</label>
                <select
                  value={form.expense_account}
                  onChange={(e) => setForm({ ...form, expense_account: e.target.value })}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
                >
                  <option value="">Default Expense Account</option>
                  {expenseLedgers.map((l: any) => (
                    <option key={l.id} value={l.id}>
                      {l.code} — {l.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-bold text-slate-600 block mb-1">Work Description</label>
                <input
                  value={form.work_description}
                  onChange={(e) => setForm({ ...form, work_description: e.target.value })}
                  placeholder="e.g., Trenching & cable laying"
                  className="w-full h-9 px-3 rounded-xl border border-slate-200"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="h-9 px-4 rounded-xl border border-slate-200 font-bold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createCasual.isPending}
                  className="h-9 px-5 rounded-xl bg-indigo-600 text-white font-bold cursor-pointer"
                >
                  {createCasual.isPending ? "Saving..." : "Save Casual Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
