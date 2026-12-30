import React, { useState, useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ClipboardCheck,
  Plus,
  CheckCircle2,
  XCircle,
  Clock,
  Calendar,
  Loader2,
  Building2,
} from "lucide-react";
import { useProjects } from "@/lib/api-field-service";
import { useUserProfile } from "@/lib/api-hooks";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/field-service/work-plans")({
  head: () => ({
    meta: [{ title: "Work Plans — Fahari Nexus" }],
  }),
  component: WorkPlansPage,
});

function formatDayLabel(startDateStr: string, dayIndex: number): { date: string; label: string } {
  if (!startDateStr) return { date: "", label: `Day ${dayIndex + 1}` };
  const base = new Date(`${startDateStr}T00:00:00`);
  if (isNaN(base.getTime())) return { date: "", label: `Day ${dayIndex + 1}` };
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
  const year = d.getFullYear();
  return {
    date: d.toISOString().slice(0, 10),
    label: `Day ${dayIndex + 1} — ${weekday}, ${dayNum}${suffix} ${month} ${year}`,
  };
}

function WorkPlansPage() {
  const qc = useQueryClient();
  const { data: projects = [] } = useProjects();
  const { data: profile } = useUserProfile();

  const [statusFilter, setStatusFilter] = useState("all");
  const [showCreate, setShowCreate] = useState(false);
  const [reviewingId, setReviewingId] = useState<number | null>(null);
  const [reviewNotes, setReviewNotes] = useState("");

  const [form, setForm] = useState({
    project: "",
    task: "",
    title: "",
    start_date: new Date().toISOString().slice(0, 10),
    days: 3,
    objectives: "",
    deliverables: "",
    activities: {} as Record<number, string>,
  });

  const { data: workPlans = [], isLoading } = useQuery({
    queryKey: ["field-service-work-plans"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/field-service/work-plans/");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });

  const createWorkPlan = useMutation({
    mutationFn: async () => {
      const dayPlan = Array.from({ length: Math.max(1, Number(form.days || 1)) }, (_, idx) => {
        const info = formatDayLabel(form.start_date, idx);
        return {
          day: idx + 1,
          date: info.date,
          label: info.label,
          activity: form.activities[idx] || "",
        };
      });
      const endInfo = formatDayLabel(form.start_date, Math.max(0, Number(form.days || 1) - 1));
      const { data } = await api.post("/api/v1/field-service/work-plans/", {
        project: Number(form.project),
        task: form.task ? Number(form.task) : null,
        title: form.title.trim(),
        start_date: form.start_date || null,
        end_date: endInfo.date || null,
        objectives: form.objectives,
        deliverables: form.deliverables,
        day_by_day_plan: dayPlan,
      });
      return data;
    },
    onSuccess: () => {
      toast.success("Work plan submitted for review.");
      qc.invalidateQueries({ queryKey: ["field-service-work-plans"] });
      setShowCreate(false);
      setForm({
        project: "",
        task: "",
        title: "",
        start_date: new Date().toISOString().slice(0, 10),
        days: 3,
        objectives: "",
        deliverables: "",
        activities: {},
      });
    },
    onError: (err: any) => toast.error(err?.response?.data?.detail || "Failed to submit work plan."),
  });

  const reviewWorkPlan = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: "approved" | "rejected" }) => {
      const { data } = await api.post(`/api/v1/field-service/work-plans/${id}/review/`, {
        status,
        review_notes: reviewNotes,
      });
      return data;
    },
    onSuccess: () => {
      toast.success("Work plan review saved.");
      qc.invalidateQueries({ queryKey: ["field-service-work-plans"] });
      setReviewingId(null);
      setReviewNotes("");
    },
    onError: (err: any) => toast.error(err?.response?.data?.error || "You lack permission to review work plans."),
  });

  const projectList: any[] = Array.isArray(projects) ? projects : (projects as any)?.results || [];
  const selectedProject = projectList.find((p) => String(p.id) === form.project);
  const projectTasks: any[] = selectedProject?.tasks || [];

  const canReview = useMemo(() => {
    if (profile?.is_superuser) return true;
    const role = String(profile?.role || "").toLowerCase();
    const perms: string[] = Array.isArray(profile?.permissions) ? profile.permissions : [];
    return (
      ["admin", "super admin", "administrator", "finance", "managing director", "ceo", "project manager"].includes(role) ||
      perms.includes("accounting.can_approve_expense") ||
      perms.includes("project_management.change_taskfacilitation")
    );
  }, [profile]);

  const filtered = (workPlans as any[]).filter((w) => statusFilter === "all" || w.status === statusFilter);

  return (
    <div className="p-4 sm:p-6 md:p-8 bg-[#f1f5f9] min-h-screen font-sans space-y-6">
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100 inline-flex items-center gap-1.5">
            <ClipboardCheck className="size-3.5" /> Teams &amp; Field Governance
          </span>
          <h1 className="text-2xl font-black text-slate-900 mt-2">Project Work Plans</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Submit day-by-day execution work plans for review and approval before requesting facilitation budgets.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/field-service/facilitations"
            className="h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center"
          >
            Go to Facilitations →
          </Link>
          <button
            onClick={() => setShowCreate(true)}
            className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="size-4" /> Submit Work Plan
          </button>
        </div>
      </div>

      <div className="bg-white border border-slate-200/90 rounded-2xl p-3 shadow-2xs flex items-center gap-1.5 flex-wrap">
        {["all", "submitted", "approved", "rejected"].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={cn(
              "px-3 py-1.5 rounded-xl text-xs font-bold capitalize cursor-pointer",
              statusFilter === st ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600"
            )}
          >
            {st}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="bg-white rounded-2xl p-12 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
          <Loader2 className="size-4 animate-spin" /> Loading work plans...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center text-xs text-slate-400 border border-slate-200">
          No work plans found. Click &ldquo;Submit Work Plan&rdquo; to create one.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((wp: any) => (
            <div key={wp.id} className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-3 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-black text-sm text-slate-900">{wp.title}</span>
                    <span
                      className={cn(
                        "px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border",
                        wp.status === "approved"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : wp.status === "rejected"
                          ? "bg-rose-50 text-rose-700 border-rose-200"
                          : "bg-amber-50 text-amber-700 border-amber-200"
                      )}
                    >
                      {wp.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-3 flex-wrap">
                    <span className="font-bold text-indigo-700">{wp.project_name}</span>
                    {wp.client_name && (
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="size-3" /> {wp.client_name}
                      </span>
                    )}
                    {wp.task_title && <span>Task: {wp.task_title}</span>}
                    <span>By: {wp.submitted_by_name}</span>
                  </div>
                </div>

                {canReview && wp.status === "submitted" && (
                  <div className="flex items-center gap-2">
                    {reviewingId === wp.id ? (
                      <div className="flex items-center gap-2 flex-wrap">
                        <input
                          value={reviewNotes}
                          onChange={(e) => setReviewNotes(e.target.value)}
                          placeholder="Review notes..."
                          className="h-8 px-2.5 rounded-lg border border-slate-200 text-xs"
                        />
                        <button
                          onClick={() => reviewWorkPlan.mutate({ id: wp.id, status: "approved" })}
                          className="h-8 px-3 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer inline-flex items-center gap-1"
                        >
                          <CheckCircle2 className="size-3.5" /> Approve
                        </button>
                        <button
                          onClick={() => reviewWorkPlan.mutate({ id: wp.id, status: "rejected" })}
                          className="h-8 px-3 rounded-lg bg-rose-600 text-white font-bold cursor-pointer inline-flex items-center gap-1"
                        >
                          <XCircle className="size-3.5" /> Reject
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setReviewingId(wp.id)}
                        className="h-8 px-3.5 rounded-lg bg-slate-900 text-white font-bold cursor-pointer"
                      >
                        Review Work Plan
                      </button>
                    )}
                  </div>
                )}
              </div>

              {wp.objectives && <p className="text-slate-600">{wp.objectives}</p>}

              {Array.isArray(wp.day_by_day_plan) && wp.day_by_day_plan.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 pt-2">
                  {wp.day_by_day_plan.map((d: any, i: number) => (
                    <div key={i} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                      <div className="text-[10px] font-black text-indigo-700 flex items-center gap-1">
                        <Calendar className="size-3" /> {d.label || `Day ${d.day}`}
                      </div>
                      <div className="text-slate-700 mt-1">{d.activity || "—"}</div>
                    </div>
                  ))}
                </div>
              )}

              {wp.review_notes && (
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
                  <strong>Review Notes:</strong> {wp.review_notes}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto space-y-4 text-xs">
            <h2 className="text-base font-black text-slate-900">Submit Project Work Plan</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!form.project || !form.title.trim()) return;
                createWorkPlan.mutate();
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-600 block mb-1">Project *</label>
                  <select
                    required
                    value={form.project}
                    onChange={(e) => setForm({ ...form, project: e.target.value, task: "" })}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="">Select Project...</option>
                    {projectList.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} {p.client_name ? `(${p.client_name})` : ""}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">Assigned Task (Optional)</label>
                  <select
                    value={form.task}
                    onChange={(e) => setForm({ ...form, task: e.target.value })}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="">Entire Project</option>
                    {projectTasks.map((t: any) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-1">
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
                  <label className="font-bold text-slate-600 block mb-1">Days *</label>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    value={form.days}
                    onChange={(e) => setForm({ ...form, days: Number(e.target.value || 1) })}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-600 block mb-1">Work Plan Title *</label>
                  <input
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g., Phase 1 Fibre Rollout"
                    className="w-full h-9 px-3 rounded-xl border border-slate-200"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-600 block mb-1">Objectives &amp; Deliverables</label>
                <textarea
                  rows={2}
                  value={form.objectives}
                  onChange={(e) => setForm({ ...form, objectives: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                />
              </div>

              <div className="space-y-2">
                <label className="font-bold text-slate-700 block">Day-by-Day Activity Schedule</label>
                {Array.from({ length: Math.max(1, Math.min(30, Number(form.days || 1))) }, (_, idx) => {
                  const info = formatDayLabel(form.start_date, idx);
                  return (
                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                      <span className="font-bold text-indigo-700 text-[11px]">{info.label}</span>
                      <input
                        value={form.activities[idx] || ""}
                        onChange={(e) =>
                          setForm({ ...form, activities: { ...form.activities, [idx]: e.target.value } })
                        }
                        placeholder={`Planned activity for Day ${idx + 1}...`}
                        className="sm:col-span-2 h-8 px-2.5 rounded-lg border border-slate-200"
                      />
                    </div>
                  );
                })}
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
                  disabled={createWorkPlan.isPending}
                  className="h-9 px-5 rounded-xl bg-indigo-600 text-white font-bold cursor-pointer"
                >
                  {createWorkPlan.isPending ? "Submitting..." : "Submit for Approval"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
