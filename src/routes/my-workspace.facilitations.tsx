import React, { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Wallet, Plus, Lock, Receipt } from "lucide-react";
import {
  useMyFacilitationsList,
  useMyProjectsList,
  useMyTasksList,
  useMyWorkPlans,
} from "@/lib/api-my-workspace";
import { useBudgetTypes } from "@/lib/api-field-service";
import { useUserProfile, useCompany } from "@/lib/api-hooks";
import { api } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/my-workspace/facilitations")({
  head: () => ({ meta: [{ title: "My Facilitations — My Workspace" }] }),
  component: MyFacilitationsPage,
});

function MyFacilitationsPage() {
  const qc = useQueryClient();
  const { data: profile } = useUserProfile();
  const { data: company } = useCompany();
  const { data: facilitations = [], isLoading } = useMyFacilitationsList();
  const { data: projects = [] } = useMyProjectsList();
  const { data: tasks = [] } = useMyTasksList();
  const { data: workPlans = [] } = useMyWorkPlans();
  const { data: budgetTypes = [] } = useBudgetTypes();

  const [showCreate, setShowCreate] = useState(false);
  const [accTarget, setAccTarget] = useState<any>(null);
  const [accForm, setAccForm] = useState({ amount_spent: "", notes: "", file: null as File | null });
  const [form, setForm] = useState({
    project: "",
    task: "",
    work_plan: "",
    budget_type: "",
    start_date: new Date().toISOString().slice(0, 10),
    days_assigned: "1",
    daily_rate: "",
    notes: "",
  });

  const createRequest = useMutation({
    mutationFn: async () => {
      if (!profile?.employee_id) {
        throw new Error("No employee profile is linked to your user account.");
      }
      const { data } = await api.post("/api/v1/field-service/facilitations/", {
        task: Number(form.task),
        work_plan: form.work_plan ? Number(form.work_plan) : null,
        employee: Number(profile.employee_id),
        budget_type: Number(form.budget_type),
        start_date: form.start_date || null,
        days_assigned: Number(form.days_assigned || 1),
        daily_rate: Number(form.daily_rate || 0),
        notes: form.notes,
      });
      return data;
    },
    onSuccess: () => {
      toast.success("Facilitation request submitted.");
      qc.invalidateQueries({ queryKey: ["field-service", "facilitations"] });
      setShowCreate(false);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.detail || err?.message || "Failed to submit request.");
    },
  });

  const submitAccountability = useMutation({
    mutationFn: async () => {
      if (!accTarget) return;
      const fd = new FormData();
      fd.append("amount_spent", accForm.amount_spent || "0");
      fd.append("accountability_notes", accForm.notes);
      if (accForm.file) fd.append("accountability_receipt", accForm.file);
      const { data } = await api.post(
        `/api/v1/field-service/facilitations/${accTarget.id}/submit-accountability/`,
        fd,
        { headers: { "Content-Type": "multipart/form-data" } }
      );
      return data;
    },
    onSuccess: () => {
      toast.success("Accountability submitted.");
      qc.invalidateQueries({ queryKey: ["field-service", "facilitations"] });
      setAccTarget(null);
    },
    onError: (err: any) => toast.error(err?.response?.data?.error || "Failed to submit accountability."),
  });

  const requiresWorkPlan = Boolean(company?.require_work_plan_before_facilitation);
  const projectTasks = form.project
    ? (tasks as any[]).filter((t) => String(t.project) === form.project)
    : (tasks as any[]);
  const approvedWorkPlans = (workPlans as any[]).filter(
    (w) => (!form.project || String(w.project) === form.project) && w.status === "approved"
  );

  return (
    <div className="p-4 sm:p-6 md:p-8 bg-[#f1f5f9] min-h-screen font-sans">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 inline-flex items-center gap-1.5">
              <Wallet className="size-3.5" /> My Workspace
            </span>
            <h1 className="text-2xl font-black text-slate-900 mt-2">My Facilitation Requests</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Request field allowances, track approvals &amp; M-Pesa B2C disbursements, and submit accountability.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreate(true)}
            className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="size-4" /> New Request
          </button>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
          </div>
        ) : (facilitations as any[]).length === 0 ? (
          <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-12 text-center text-xs text-slate-400">
            You have not submitted any facilitation requests yet.
          </div>
        ) : (
          <div className="space-y-3">
            {(facilitations as any[]).map((f: any) => (
              <div key={f.id} className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-2.5 text-xs">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-black text-sm text-slate-900">{f.budget_type_name}</span>
                      <span className={cn(
                        "px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border",
                        f.status === "Disbursed" || f.status === "Approved"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : f.status === "Rejected"
                          ? "bg-rose-50 text-rose-700 border-rose-200"
                          : "bg-amber-50 text-amber-700 border-amber-200"
                      )}>
                        {f.status === "Approved" ? "Approved (Awaiting Disbursement)" : f.status}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      {f.project_name || "Project"} · Task: {f.task_title || `#${f.task}`} · {f.days_assigned} day(s)
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-base font-black text-slate-900 tabular-nums">
                      KES {Number(f.total_amount || 0).toLocaleString()}
                    </div>
                    {f.b2c_status?.receipt && (
                      <div className="text-[10px] font-mono text-emerald-700">M-Pesa: {f.b2c_status.receipt}</div>
                    )}
                  </div>
                </div>

                {f.rejection_reason && (
                  <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800">
                    <strong>Rejection Reason:</strong> {f.rejection_reason}
                  </div>
                )}

                {f.status === "Disbursed" && (
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-600">
                      Accountability: <strong className="uppercase">{f.accountability_status || "pending"}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAccTarget(f);
                        setAccForm({
                          amount_spent: String(f.amount_spent || f.total_amount || ""),
                          notes: f.accountability_notes || "",
                          file: null,
                        });
                      }}
                      className="h-8 px-3 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Receipt className="size-3.5" /> Submit Accountability
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {showCreate && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-xs">
              <h2 className="text-base font-black text-slate-900">Request Facilitation</h2>
              {requiresWorkPlan && (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 flex items-center gap-2">
                  <Lock className="size-4 shrink-0" />
                  <span>An approved Work Plan is required for the selected project before submitting.</span>
                </div>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createRequest.mutate();
                }}
                className="space-y-3"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Project</label>
                    <select
                      value={form.project}
                      onChange={(e) => setForm({ ...form, project: e.target.value, task: "", work_plan: "" })}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
                    >
                      <option value="">All assigned tasks</option>
                      {(projects as any[]).map((p) => (
                        <option key={p.id} value={String(p.id)}>{p.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Task *</label>
                    <select
                      required
                      value={form.task}
                      onChange={(e) => setForm({ ...form, task: e.target.value })}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
                    >
                      <option value="">Select task...</option>
                      {projectTasks.map((t: any) => (
                        <option key={t.id} value={String(t.id)}>{t.title}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Approved Work Plan</label>
                    <select
                      value={form.work_plan}
                      onChange={(e) => setForm({ ...form, work_plan: e.target.value })}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
                    >
                      <option value="">Optional / Auto-check</option>
                      {approvedWorkPlans.map((w: any) => (
                        <option key={w.id} value={String(w.id)}>{w.title}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Budget Type *</label>
                    <select
                      required
                      value={form.budget_type}
                      onChange={(e) => {
                        const bt = (budgetTypes as any[]).find((b) => String(b.id) === e.target.value);
                        setForm({
                          ...form,
                          budget_type: e.target.value,
                          daily_rate: bt ? String(bt.default_rate || "") : form.daily_rate,
                        });
                      }}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
                    >
                      <option value="">Select budget type...</option>
                      {(budgetTypes as any[]).map((b) => (
                        <option key={b.id} value={String(b.id)}>{b.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Days</label>
                    <input
                      type="number"
                      min={1}
                      value={form.days_assigned}
                      onChange={(e) => setForm({ ...form, days_assigned: e.target.value })}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Rate / Amount (KES) *</label>
                    <input
                      type="number"
                      required
                      value={form.daily_rate}
                      onChange={(e) => setForm({ ...form, daily_rate: e.target.value })}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Justification / Notes</label>
                  <textarea
                    rows={2}
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    className="w-full p-3 rounded-xl border border-slate-200"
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
                    disabled={createRequest.isPending}
                    className="h-9 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
                  >
                    {createRequest.isPending ? "Submitting..." : "Submit Request"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {accTarget && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-xs">
              <h2 className="text-base font-black text-slate-900">Submit Accountability</h2>
              <div className="space-y-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Actual Spent (KES)</label>
                  <input
                    type="number"
                    value={accForm.amount_spent}
                    onChange={(e) => setAccForm({ ...accForm, amount_spent: e.target.value })}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Notes &amp; Receipts</label>
                  <textarea
                    rows={3}
                    value={accForm.notes}
                    onChange={(e) => setAccForm({ ...accForm, notes: e.target.value })}
                    className="w-full p-3 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Attachment (Optional)</label>
                  <input type="file" onChange={(e) => setAccForm({ ...accForm, file: e.target.files?.[0] || null })} />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAccTarget(null)}
                  className="h-9 px-4 rounded-xl border border-slate-200 font-bold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => submitAccountability.mutate()}
                  disabled={submitAccountability.isPending}
                  className="h-9 px-4 rounded-xl bg-indigo-600 text-white font-bold cursor-pointer"
                >
                  Submit
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
