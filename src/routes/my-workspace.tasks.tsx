import React, { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckSquare, Calendar, FileText, Search } from "lucide-react";
import { useMyTasksList, useMyFieldReportsList } from "@/lib/api-my-workspace";
import { useSubmitFieldReport } from "@/lib/api-field-service";
import { api } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/my-workspace/tasks")({
  head: () => ({ meta: [{ title: "My Tasks — My Workspace" }] }),
  component: MyTasksPage,
});

function MyTasksPage() {
  const qc = useQueryClient();
  const { data: tasks = [], isLoading } = useMyTasksList();
  const { data: reports = [] } = useMyFieldReportsList();
  const submitReport = useSubmitFieldReport();

  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [activeTask, setActiveTask] = useState<any>(null);
  const [form, setForm] = useState({
    work_summary: "",
    readings_notes: "",
    parts_used_notes: "",
    customer_signoff: "",
    comments: "",
    task_status: "completed",
  });

  const filtered = (tasks as any[]).filter((t) => {
    if (statusFilter !== "all" && String(t.status || "").toLowerCase() !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const hay = `${t.title || ""} ${t.description || ""} ${t.customer_name || ""} ${t.site_address || ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTask || !form.work_summary.trim()) {
      toast.error("Please enter a work summary.");
      return;
    }
    try {
      await submitReport.mutateAsync({
        taskId: activeTask.id,
        work_summary: form.work_summary.trim(),
        readings_notes: form.readings_notes,
        parts_used_notes: form.parts_used_notes,
        customer_signoff: form.customer_signoff,
        comments: form.comments,
        task_status: form.task_status,
      });
      toast.success("Task progress report submitted.");
      setActiveTask(null);
      setForm({
        work_summary: "",
        readings_notes: "",
        parts_used_notes: "",
        customer_signoff: "",
        comments: "",
        task_status: "completed",
      });
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Failed to submit report.");
    }
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 bg-[#f1f5f9] min-h-screen font-sans">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100 inline-flex items-center gap-1.5">
              <CheckSquare className="size-3.5" /> My Workspace
            </span>
            <h1 className="text-2xl font-black text-slate-900 mt-2">My Assigned Tasks</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              View your assigned field &amp; project tasks, update progress, and submit completion reports.
            </p>
          </div>
          <Link
            to="/my-workspace/reports"
            className="h-9 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5"
          >
            <FileText className="size-3.5 text-indigo-600" /> Submitted Reports ({(reports as any[]).length})
          </Link>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {["all", "assigned", "in_progress", "completed", "verified", "escalated"].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-bold capitalize cursor-pointer",
                  statusFilter === st ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600"
                )}
              >
                {st.replace("_", " ")}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search my tasks..."
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs bg-slate-50"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-12 text-center text-xs text-slate-400">
            No tasks match your filter.
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((t: any) => (
              <div key={t.id} className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-black text-sm text-slate-900">{t.title || t.description}</span>
                    <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold uppercase">
                      {t.status}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-bold uppercase">
                      {t.schedule_cadence}{t.iso_week_label ? ` • ${t.iso_week_label}` : ""}
                    </span>
                    {t.acknowledged_at && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold uppercase">
                        Acknowledged
                      </span>
                    )}
                  </div>
                  {t.responsibilities && (
                    <p className="text-slate-700 bg-slate-50 border-l-2 border-indigo-500 px-2.5 py-1.5 rounded">
                      <strong>Responsibilities:</strong> {t.responsibilities}
                    </p>
                  )}
                  {t.description && <p className="text-slate-600">{t.description}</p>}
                  <div className="text-[11px] text-slate-500 flex items-center gap-3 flex-wrap pt-1">
                    {t.team_name && <span>Team: <strong>{t.team_name}</strong></span>}
                    {t.customer_name && <span>Client: <strong>{t.customer_name}</strong></span>}
                    {t.site_address && <span>Site: {t.site_address}</span>}
                    {(t.start_date || t.end_date) && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="size-3" /> {t.start_date || "TBD"} → {t.end_date || "TBD"}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {!t.acknowledged_at && t.status === "assigned" && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await api.post(`/api/v1/field-service/tasks/${t.id}/acknowledge/`);
                          qc.invalidateQueries({ queryKey: ["my-workspace"] });
                          toast.success("Task acknowledged & started.");
                        } catch {
                          toast.error("Failed to acknowledge task.");
                        }
                      }}
                      className="h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                    >
                      Acknowledge &amp; Start
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveTask(t)}
                    className="h-9 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
                  >
                    Update / Submit Report
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTask && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-xs">
              <h2 className="text-base font-black text-slate-900">
                Submit Task Report — {activeTask.title}
              </h2>
              <form onSubmit={handleSubmitReport} className="space-y-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Task Status</label>
                  <select
                    value={form.task_status}
                    onChange={(e) => setForm({ ...form, task_status: e.target.value })}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="in_progress">In Progress</option>
                    <option value="completed">Completed</option>
                    <option value="escalated">Blocked / Escalated</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Work Summary *</label>
                  <textarea
                    required
                    rows={3}
                    value={form.work_summary}
                    onChange={(e) => setForm({ ...form, work_summary: e.target.value })}
                    placeholder="Describe work completed or progress made..."
                    className="w-full p-3 rounded-xl border border-slate-200"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Readings / Measurements</label>
                    <input
                      value={form.readings_notes}
                      onChange={(e) => setForm({ ...form, readings_notes: e.target.value })}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Parts / Materials Used</label>
                    <input
                      value={form.parts_used_notes}
                      onChange={(e) => setForm({ ...form, parts_used_notes: e.target.value })}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Challenges / Blockers</label>
                  <input
                    value={form.comments}
                    onChange={(e) => setForm({ ...form, comments: e.target.value })}
                    placeholder="Any site blockers or challenges..."
                    className="w-full h-9 px-3 rounded-xl border border-slate-200"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveTask(null)}
                    className="h-9 px-4 rounded-xl border border-slate-200 font-bold text-slate-600 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitReport.isPending}
                    className="h-9 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
                  >
                    {submitReport.isPending ? "Submitting..." : "Submit Report"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
