import React, { useState, useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Coins,
  Plus,
  CheckCircle2,
  XCircle,
  Calendar,
  Loader2,
  Lock,
  Building2,
  Smartphone,
  Banknote,
  Receipt,
  ShieldCheck,
} from "lucide-react";
import { useProjects } from "../lib/api-field-service";
import { useEmployees, useUserProfile, useCompany } from "../lib/api-hooks";
import { api } from "../lib/api";
import { toast } from "sonner";
import { cn } from "../lib/utils";

export const Route = createFileRoute("/field-service/facilitations")({
  head: () => ({
    meta: [{ title: "Facilitations & Budgets — Fahari Nexus" }],
  }),
  component: FacilitationsPage,
});

function formatDayLabel(startDateStr: string, dayIndex: number): string {
  if (!startDateStr) return `Day ${dayIndex + 1}`;
  const base = new Date(`${startDateStr}T00:00:00`);
  if (isNaN(base.getTime())) return `Day ${dayIndex + 1}`;
  const d = new Date(base);
  d.setDate(base.getDate() + dayIndex);
  const dayNum = d.getDate();
  const suffix =
    dayNum >= 11 && dayNum <= 13
      ? "th"
      : dayNum % 10 === 1
      ? "st"
      : dayNum % 10 === 2
      ? "nd"
      : dayNum % 10 === 3
      ? "rd"
      : "th";
  const weekday = d.toLocaleDateString("en-US", { weekday: "long" });
  const month = d.toLocaleDateString("en-US", { month: "short" });
  return `Day ${dayIndex + 1} — ${weekday}, ${dayNum}${suffix} ${month} ${d.getFullYear()}`;
}

function FacilitationsPage() {
  const qc = useQueryClient();
  const { data: company } = useCompany();
  const { data: profile } = useUserProfile();
  const { data: projects = [] } = useProjects();
  const { data: employees = [] } = useEmployees();

  const [workspaceTab, setWorkspaceTab] = useState<"all" | "approvals" | "disbursements" | "accountability">("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showCreate, setShowCreate] = useState(false);
  const [rejectingId, setRejectingId] = useState<number | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [b2cTarget, setB2cTarget] = useState<any>(null);
  const [b2cPhone, setB2cPhone] = useState("");
  const [accountabilityTarget, setAccountabilityTarget] = useState<any>(null);
  const [accForm, setAccForm] = useState({ amount_spent: "", notes: "", file: null as File | null });

  const [form, setForm] = useState({
    project: "",
    task: "",
    work_plan: "",
    employee: "",
    budget_type: "",
    start_date: new Date().toISOString().slice(0, 10),
    days_assigned: "1",
    daily_rate: "",
    notes: "",
  });

  const { data: facilitations = [], isLoading } = useQuery({
    queryKey: ["field-service-facilitations"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/field-service/facilitations/");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });

  const { data: budgetTypes = [] } = useQuery({
    queryKey: ["field-service-budget-types"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/field-service/budget-types/");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });

  const { data: workPlans = [] } = useQuery({
    queryKey: ["field-service-work-plans"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/field-service/work-plans/");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });

  const createFacilitation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post("/api/v1/field-service/facilitations/", {
        task: Number(form.task),
        work_plan: form.work_plan ? Number(form.work_plan) : null,
        employee: Number(form.employee),
        budget_type: Number(form.budget_type),
        start_date: form.start_date || null,
        days_assigned: Number(form.days_assigned || 1),
        daily_rate: Number(form.daily_rate || 0),
        notes: form.notes,
      });
      return data;
    },
    onSuccess: () => {
      toast.success("Facilitation request submitted (Pending approval).");
      qc.invalidateQueries({ queryKey: ["field-service-facilitations"] });
      setShowCreate(false);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.detail || "Failed to submit facilitation request.");
    },
  });

  const approveFac = useMutation({
    mutationFn: async (id: number) => {
      const { data } = await api.post(`/api/v1/field-service/facilitations/${id}/approve/`);
      return data;
    },
    onSuccess: () => {
      toast.success("Facilitation approved and expense created.");
      qc.invalidateQueries({ queryKey: ["field-service-facilitations"] });
    },
    onError: (err: any) => toast.error(err?.response?.data?.error || "Permission denied."),
  });

  const rejectFac = useMutation({
    mutationFn: async (id: number) => {
      const { data } = await api.post(`/api/v1/field-service/facilitations/${id}/reject/`, {
        rejection_reason: rejectReason,
      });
      return data;
    },
    onSuccess: () => {
      toast.success("Facilitation rejected.");
      qc.invalidateQueries({ queryKey: ["field-service-facilitations"] });
      setRejectingId(null);
      setRejectReason("");
    },
    onError: (err: any) => toast.error(err?.response?.data?.error || "Permission denied."),
  });

  const payB2cFac = useMutation({
    mutationFn: async ({ id, phone_number }: { id: number; phone_number: string }) => {
      const { data } = await api.post(`/api/v1/field-service/facilitations/${id}/pay-b2c/`, { phone_number });
      return data;
    },
    onSuccess: () => {
      toast.success("M-Pesa B2C disbursement initiated to Daraja.");
      qc.invalidateQueries({ queryKey: ["field-service-facilitations"] });
      setB2cTarget(null);
      setB2cPhone("");
    },
    onError: (err: any) => toast.error(err?.response?.data?.error || "Failed to initiate M-Pesa B2C."),
  });

  const markDisbursedFac = useMutation({
    mutationFn: async ({ id, payment_method, payment_reference }: { id: number; payment_method: string; payment_reference: string }) => {
      const { data } = await api.post(`/api/v1/field-service/facilitations/${id}/mark-disbursed/`, {
        payment_method,
        payment_reference,
      });
      return data;
    },
    onSuccess: () => {
      toast.success("Facilitation marked as Disbursed.");
      qc.invalidateQueries({ queryKey: ["field-service-facilitations"] });
    },
    onError: (err: any) => toast.error(err?.response?.data?.error || "Failed to mark disbursed."),
  });

  const submitAccountabilityFac = useMutation({
    mutationFn: async ({ id, amount_spent, notes, file }: { id: number; amount_spent: string; notes: string; file: File | null }) => {
      const fd = new FormData();
      fd.append("amount_spent", amount_spent || "0");
      fd.append("accountability_notes", notes);
      if (file) fd.append("accountability_receipt", file);
      const { data } = await api.post(`/api/v1/field-service/facilitations/${id}/submit-accountability/`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return data;
    },
    onSuccess: () => {
      toast.success("Accountability report submitted.");
      qc.invalidateQueries({ queryKey: ["field-service-facilitations"] });
      setAccountabilityTarget(null);
      setAccForm({ amount_spent: "", notes: "", file: null });
    },
    onError: (err: any) => toast.error(err?.response?.data?.error || "Failed to submit accountability."),
  });

  const reviewAccountabilityFac = useMutation({
    mutationFn: async ({ id, decision }: { id: number; decision: "verified" | "rejected" }) => {
      const { data } = await api.post(`/api/v1/field-service/facilitations/${id}/review-accountability/`, { decision });
      return data;
    },
    onSuccess: () => {
      toast.success("Accountability review recorded.");
      qc.invalidateQueries({ queryKey: ["field-service-facilitations"] });
    },
    onError: (err: any) => toast.error(err?.response?.data?.error || "Permission denied."),
  });

  const canApprove = useMemo(() => {
    if (profile?.is_superuser) return true;
    const role = String(profile?.role || "").toLowerCase();
    const perms: string[] = Array.isArray(profile?.permissions) ? profile.permissions : [];
    return (
      ["admin", "super admin", "administrator", "finance", "managing director", "ceo", "project manager"].includes(role) ||
      perms.includes("accounting.can_approve_expense") ||
      perms.includes("project_management.change_taskfacilitation")
    );
  }, [profile]);

  const projectList: any[] = Array.isArray(projects) ? projects : (projects as any)?.results || [];
  const employeeList: any[] = Array.isArray(employees) ? employees : (employees as any)?.results || [];
  const selectedProj = projectList.find((p) => String(p.id) === form.project);
  const projectTasks: any[] = selectedProj?.tasks || [];
  const approvedWorkPlansForProject = (workPlans as any[]).filter(
    (w) => String(w.project) === form.project && w.status === "approved"
  );
  const requiresWorkPlan = Boolean(company?.require_work_plan_before_facilitation);

  const facList = facilitations as any[];
  const kpis = useMemo(() => {
    const pending = facList.filter((f) => f.status === "Pending");
    const approved = facList.filter((f) => f.status === "Approved");
    const disbursed = facList.filter((f) => f.status === "Disbursed");
    const pendingAcc = disbursed.filter((f) => f.accountability_status !== "verified");
    return {
      total: facList.length,
      pendingCount: pending.length,
      pendingTotal: pending.reduce((s, f) => s + Number(f.total_amount || 0), 0),
      approvedCount: approved.length,
      approvedTotal: approved.reduce((s, f) => s + Number(f.total_amount || 0), 0),
      disbursedCount: disbursed.length,
      disbursedTotal: disbursed.reduce((s, f) => s + Number(f.total_amount || 0), 0),
      outstandingAccCount: pendingAcc.length,
    };
  }, [facList]);

  const filtered = facList.filter((f) => {
    if (workspaceTab === "approvals" && f.status !== "Pending") return false;
    if (workspaceTab === "disbursements" && !["Approved", "Disbursed"].includes(f.status)) return false;
    if (workspaceTab === "accountability" && f.status !== "Disbursed") return false;
    if (workspaceTab === "all" && statusFilter !== "all" && f.status !== statusFilter) return false;
    return true;
  });
  const daysNum = Math.max(1, Math.min(30, Number(form.days_assigned || 1)));

  return (
    <div className="p-4 sm:p-6 md:p-8 bg-[#f1f5f9] min-h-screen font-sans space-y-6">
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 inline-flex items-center gap-1.5">
            <Coins className="size-3.5" /> Teams &amp; Assignments Budgets
          </span>
          <h1 className="text-2xl font-black text-slate-900 mt-2">Facilitation Requests &amp; Approvals</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Request day-by-day assignment facilitations and route them to Finance, Project Manager, MD/CEO, or Admin for approval.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/field-service/work-plans"
            className="h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center"
          >
            Work Plans
          </Link>
          <button
            onClick={() => setShowCreate(true)}
            className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="size-4" /> Request Facilitation
          </button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase text-slate-400">Pending Approval</p>
          <p className="text-xl font-black text-amber-700 mt-1 tabular-nums">
            KES {kpis.pendingTotal.toLocaleString()}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">{kpis.pendingCount} request(s)</p>
        </div>
        <div className="bg-white border border-indigo-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase text-indigo-600">Awaiting Disbursement</p>
          <p className="text-xl font-black text-indigo-700 mt-1 tabular-nums">
            KES {kpis.approvedTotal.toLocaleString()}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">{kpis.approvedCount} approved</p>
        </div>
        <div className="bg-white border border-emerald-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase text-emerald-600">Disbursed Funds</p>
          <p className="text-xl font-black text-emerald-700 mt-1 tabular-nums">
            KES {kpis.disbursedTotal.toLocaleString()}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">{kpis.disbursedCount} paid out</p>
        </div>
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase text-slate-400">Pending Accountability</p>
          <p className="text-xl font-black text-slate-900 mt-1 tabular-nums">
            {kpis.outstandingAccCount}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Disbursed awaiting verification</p>
        </div>
      </div>

      {/* Workspace Tabs + Status Filters */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-3 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {[
            { id: "all", label: `All (${facList.length})` },
            { id: "approvals", label: `Approval Queue (${kpis.pendingCount})` },
            { id: "disbursements", label: `Disbursements (${kpis.approvedCount + kpis.disbursedCount})` },
            { id: "accountability", label: `Accountability (${kpis.disbursedCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setWorkspaceTab(tab.id as any)}
              className={cn(
                "px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors",
                workspaceTab === tab.id ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
        {workspaceTab === "all" && (
          <div className="flex items-center gap-1.5 flex-wrap">
            {["all", "Pending", "Approved", "Disbursed", "Rejected"].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={cn(
                  "px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer",
                  statusFilter === st ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600"
                )}
              >
                {st}
              </button>
            ))}
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="bg-white rounded-2xl p-12 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
          <Loader2 className="size-4 animate-spin" /> Loading facilitations...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center text-xs text-slate-400 border border-slate-200">
          No facilitation requests found.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((f: any) => (
            <div key={f.id} className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-3 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-black text-sm text-slate-900">
                      {f.budget_type_name} — {f.employee_name}
                    </span>
                    <span
                      className={cn(
                        "px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border",
                        f.status === "Approved" || f.status === "Disbursed"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : f.status === "Rejected"
                          ? "bg-rose-50 text-rose-700 border-rose-200"
                          : "bg-amber-50 text-amber-700 border-amber-200"
                      )}
                    >
                      {f.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-3 flex-wrap">
                    {f.project_name && <span className="font-bold text-indigo-700">{f.project_name}</span>}
                    {f.client_name && (
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="size-3" /> {f.client_name}
                      </span>
                    )}
                    <span>Task: {f.task_title || `#${f.task}`}</span>
                    {f.work_plan_title && <span className="text-teal-700 font-semibold">Plan: {f.work_plan_title}</span>}
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-base font-black text-slate-900 tabular-nums">
                    KES {Number(f.total_amount || 0).toLocaleString()}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {f.days_assigned} day(s) @ KES {Number(f.daily_rate || 0).toLocaleString()}
                  </div>
                </div>
              </div>

              {Array.isArray(f.day_schedule) && f.day_schedule.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {f.day_schedule.map((d: any) => (
                    <span
                      key={d.day}
                      className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-semibold text-slate-700 inline-flex items-center gap-1"
                    >
                      <Calendar className="size-3 text-indigo-600" /> {d.label}
                    </span>
                  ))}
                </div>
              )}

              {canApprove && f.status === "Pending" && (
                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2">
                  {rejectingId === f.id ? (
                    <>
                      <input
                        value={rejectReason}
                        onChange={(e) => setRejectReason(e.target.value)}
                        placeholder="Reason for rejection..."
                        className="h-8 px-2.5 rounded-lg border border-slate-200 text-xs"
                      />
                      <button
                        onClick={() => rejectFac.mutate(f.id)}
                        className="h-8 px-3 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                      >
                        Confirm Reject
                      </button>
                      <button
                        onClick={() => setRejectingId(null)}
                        className="h-8 px-3 rounded-lg border border-slate-200 text-slate-600 font-bold cursor-pointer"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => setRejectingId(f.id)}
                        className="h-8 px-3 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <XCircle className="size-3.5" /> Reject
                      </button>
                      <button
                        onClick={() => approveFac.mutate(f.id)}
                        className="h-8 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="size-3.5" /> Approve &amp; Post Expense
                      </button>
                    </>
                  )}
                </div>
              )}

              {f.rejection_reason && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800">
                  <strong>Rejection Reason:</strong> {f.rejection_reason}
                </div>
              )}

              {/* Disbursement Actions (Approved -> Pay M-Pesa B2C or Mark Cash/Bank) */}
              {canApprove && f.status === "Approved" && (
                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500">
                    Approved &amp; posted to Expense. Ready for authorized disbursement:
                    {f.b2c_status?.status === "submitted" && (
                      <strong className="ml-1.5 text-amber-700">B2C Pending Callback ({f.b2c_status.conversation_id})</strong>
                    )}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setB2cTarget(f);
                        setB2cPhone(f.employee_phone || f.phone_number || "");
                      }}
                      className="h-8 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Smartphone className="size-3.5" /> Pay M-Pesa B2C
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const ref = window.prompt("Enter Cash / Bank payment reference (optional):", `CASH-FAC-${f.id}`);
                        if (ref === null) return;
                        markDisbursedFac.mutate({ id: f.id, payment_method: "cash", payment_reference: ref });
                      }}
                      className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Banknote className="size-3.5" /> Mark Disbursed
                    </button>
                  </div>
                </div>
              )}

              {/* Disbursed & Accountability Lifecycle */}
              {f.status === "Disbursed" && (
                <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap text-[11px]">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                      Disbursed ({f.payment_method || "B2C"}) {f.b2c_status?.receipt ? `· ${f.b2c_status.receipt}` : f.payment_reference ? `· ${f.payment_reference}` : ""}
                    </span>
                    <span className={cn(
                      "px-2 py-0.5 rounded-full border font-bold uppercase text-[10px]",
                      f.accountability_status === "verified"
                        ? "bg-teal-50 text-teal-700 border-teal-200"
                        : f.accountability_status === "submitted"
                        ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                        : f.accountability_status === "rejected"
                        ? "bg-rose-50 text-rose-700 border-rose-200"
                        : "bg-amber-50 text-amber-700 border-amber-200"
                    )}>
                      Accountability: {f.accountability_status || "pending"}
                    </span>
                    {Number(f.amount_spent || 0) > 0 && (
                      <span className="text-slate-600 font-semibold">
                        Spent: KES {Number(f.amount_spent).toLocaleString()}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setAccountabilityTarget(f);
                        setAccForm({
                          amount_spent: String(f.amount_spent || f.total_amount || ""),
                          notes: f.accountability_notes || "",
                          file: null,
                        });
                      }}
                      className="h-8 px-3 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Receipt className="size-3.5" /> Submit Accountability
                    </button>
                    {canApprove && f.accountability_status === "submitted" && (
                      <>
                        <button
                          type="button"
                          onClick={() => reviewAccountabilityFac.mutate({ id: f.id, decision: "verified" })}
                          className="h-8 px-3 rounded-lg bg-teal-600 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <ShieldCheck className="size-3.5" /> Verify
                        </button>
                        <button
                          type="button"
                          onClick={() => reviewAccountabilityFac.mutate({ id: f.id, decision: "rejected" })}
                          className="h-8 px-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-bold cursor-pointer"
                        >
                          Return
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* M-Pesa B2C Disbursement Modal */}
      {b2cTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-xs">
            <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Smartphone className="size-4 text-emerald-600" /> M-Pesa B2C Facilitation Payout
            </h2>
            <p className="text-slate-600">
              Disburse <strong>KES {Number(b2cTarget.total_amount || 0).toLocaleString()}</strong> to{" "}
              <strong>{b2cTarget.employee_name}</strong> ({b2cTarget.budget_type_name}).
            </p>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Recipient M-Pesa Phone *</label>
              <input
                value={b2cPhone}
                onChange={(e) => setB2cPhone(e.target.value)}
                placeholder="e.g. 0712345678 or 254712345678"
                className="w-full h-9 px-3 rounded-xl border border-slate-200"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setB2cTarget(null)}
                className="h-9 px-4 rounded-xl border border-slate-200 font-bold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={payB2cFac.isPending || !b2cPhone.trim()}
                onClick={() => payB2cFac.mutate({ id: b2cTarget.id, phone_number: b2cPhone.trim() })}
                className="h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer disabled:opacity-50"
              >
                {payB2cFac.isPending ? "Sending..." : "Confirm & Pay B2C"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Accountability Submission Modal */}
      {accountabilityTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-xs">
            <h2 className="text-base font-black text-slate-900">Submit Facilitation Accountability</h2>
            <p className="text-slate-500">
              Disbursed: <strong>KES {Number(accountabilityTarget.total_amount || 0).toLocaleString()}</strong> (
              {accountabilityTarget.budget_type_name})
            </p>
            <div className="space-y-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Actual Amount Spent (KES)</label>
                <input
                  type="number"
                  step="0.01"
                  value={accForm.amount_spent}
                  onChange={(e) => setAccForm({ ...accForm, amount_spent: e.target.value })}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Expenditure Notes / Breakdown</label>
                <textarea
                  rows={3}
                  value={accForm.notes}
                  onChange={(e) => setAccForm({ ...accForm, notes: e.target.value })}
                  placeholder="Receipt numbers, transport/fuel breakdown, unused balance notes..."
                  className="w-full p-3 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Supporting Receipt (Optional)</label>
                <input
                  type="file"
                  onChange={(e) => setAccForm({ ...accForm, file: e.target.files?.[0] || null })}
                  className="w-full text-xs"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAccountabilityTarget(null)}
                className="h-9 px-4 rounded-xl border border-slate-200 font-bold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitAccountabilityFac.isPending}
                onClick={() =>
                  submitAccountabilityFac.mutate({
                    id: accountabilityTarget.id,
                    amount_spent: accForm.amount_spent,
                    notes: accForm.notes,
                    file: accForm.file,
                  })
                }
                className="h-9 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer disabled:opacity-50"
              >
                {submitAccountabilityFac.isPending ? "Submitting..." : "Submit Accountability"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto space-y-4 text-xs">
            <h2 className="text-base font-black text-slate-900">Request Assignment Facilitation</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createFacilitation.mutate();
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-600 block mb-1">Project / Client *</label>
                  <select
                    required
                    value={form.project}
                    onChange={(e) => setForm({ ...form, project: e.target.value, task: "", work_plan: "" })}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="">Select Project...</option>
                    {projectList.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} {p.client_name ? `— ${p.client_name}` : ""}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">Assigned Task *</label>
                  <select
                    required
                    value={form.task}
                    onChange={(e) => setForm({ ...form, task: e.target.value })}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="">Select Task...</option>
                    {projectTasks.map((t: any) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {form.project && requiresWorkPlan && approvedWorkPlansForProject.length === 0 ? (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Lock className="size-4 shrink-0" />
                    <span>An approved Work Plan is required before requesting facilitation for this project.</span>
                  </div>
                  <Link to="/field-service/work-plans" className="font-bold underline shrink-0">
                    Submit Work Plan →
                  </Link>
                </div>
              ) : (
                form.project && (
                  <div>
                    <label className="font-bold text-slate-600 block mb-1">
                      Approved Work Plan {requiresWorkPlan ? "*" : "(Optional)"}
                    </label>
                    <select
                      required={requiresWorkPlan}
                      value={form.work_plan}
                      onChange={(e) => setForm({ ...form, work_plan: e.target.value })}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
                    >
                      <option value="">Select Approved Work Plan...</option>
                      {approvedWorkPlansForProject.map((w: any) => (
                        <option key={w.id} value={w.id}>
                          {w.title} ({w.start_date})
                        </option>
                      ))}
                    </select>
                  </div>
                )
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-600 block mb-1">Staff Member *</label>
                  <select
                    required
                    value={form.employee}
                    onChange={(e) => setForm({ ...form, employee: e.target.value })}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="">Select Staff...</option>
                    {employeeList.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.full_name || `${emp.first_name || ""} ${emp.last_name || ""}`.trim()}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">Budget Type *</label>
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
                    <option value="">Select Budget Type...</option>
                    {(budgetTypes as any[]).map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} (KES {Number(b.default_rate || 0).toLocaleString()} / {b.rate_mode})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="font-bold text-slate-600 block mb-1">Start Date *</label>
                  <input
                    type="date"
                    required
                    value={form.start_date}
                    onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">Days Assigned *</label>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    required
                    value={form.days_assigned}
                    onChange={(e) => setForm({ ...form, days_assigned: e.target.value })}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">Rate (KES) *</label>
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
              </div>

              {/* Day-by-Day Schedule Preview */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="text-[10px] font-black uppercase text-slate-500">
                  Day-by-Day Assignment Dates
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {Array.from({ length: daysNum }, (_, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 rounded bg-white border border-slate-200 text-[11px] font-semibold text-indigo-700"
                    >
                      {formatDayLabel(form.start_date, i)}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-600 block mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200"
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
                  disabled={
                    createFacilitation.isPending ||
                    (Boolean(form.project) && requiresWorkPlan && approvedWorkPlansForProject.length === 0)
                  }
                  className="h-9 px-5 rounded-xl bg-indigo-600 text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  {createFacilitation.isPending ? "Submitting..." : "Submit (Pending Approval)"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
