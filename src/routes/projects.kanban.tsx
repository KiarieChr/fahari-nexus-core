import React, { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { FolderKanban, Plus, Search, ArrowLeft } from "lucide-react";
import { useProjects, useServiceTasks, useCreateServiceTask } from "@/lib/api-field-service";
import { useEmployees } from "@/lib/api-hooks";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/projects/kanban")({
  head: () => ({ meta: [{ title: "Kanban Board — Project Management" }] }),
  component: ProjectKanbanPage,
});

const COLUMNS = [
  { key: "assigned", label: "To Do / Assigned", tint: "bg-slate-50 border-slate-200", badge: "bg-slate-200 text-slate-700" },
  { key: "in_progress", label: "In Progress", tint: "bg-blue-50/60 border-blue-200/80", badge: "bg-blue-100 text-blue-700" },
  { key: "completed", label: "Completed / Review", tint: "bg-amber-50/60 border-amber-200/80", badge: "bg-amber-100 text-amber-700" },
  { key: "verified", label: "Verified", tint: "bg-emerald-50/60 border-emerald-200/80", badge: "bg-emerald-100 text-emerald-700" },
  { key: "escalated", label: "Blocked / Escalated", tint: "bg-rose-50/60 border-rose-200/80", badge: "bg-rose-100 text-rose-700" },
];

function ProjectKanbanPage() {
  const qc = useQueryClient();
  const { data: tasks = [], isLoading } = useServiceTasks();
  const { data: projects = [] } = useProjects();
  const { data: employees = [] } = useEmployees();
  const createTask = useCreateServiceTask();

  const [projectFilter, setProjectFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [addCol, setAddCol] = useState<string | null>(null);
  const [form, setForm] = useState({ title: "", project: "", assigned_to: "", start_date: "", schedule_cadence: "one_off" });

  const taskList: any[] = Array.isArray(tasks) ? tasks : (tasks as any)?.results || [];
  const projectList: any[] = Array.isArray(projects) ? projects : (projects as any)?.results || [];
  const empList: any[] = Array.isArray(employees) ? employees : (employees as any)?.results || [];

  const filtered = useMemo(() => {
    return taskList.filter((t) => {
      if (projectFilter !== "all" && String(t.project || "") !== projectFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${t.title || ""} ${t.description || ""} ${t.technician_name || ""} ${t.customer_name || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [taskList, projectFilter, search]);

  const moveTaskStatus = async (taskId: number, status: string) => {
    try {
      await api.patch(`/api/v1/field-service/tasks/${taskId}/`, { status });
      qc.invalidateQueries({ queryKey: ["field-service", "tasks"] });
      toast.success(`Task moved to ${status.replace("_", " ")}`);
      if (selectedTask?.id === taskId) {
        setSelectedTask({ ...selectedTask, status });
      }
    } catch {
      toast.error("Failed to update task status.");
    }
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    try {
      await createTask.mutateAsync({
        title: form.title.trim(),
        project: form.project ? Number(form.project) : null,
        assigned_to: form.assigned_to ? Number(form.assigned_to) : null,
        start_date: form.start_date || null,
        schedule_cadence: form.schedule_cadence,
        status: addCol || "assigned",
      });
      toast.success("Task created.");
      setAddCol(null);
      setForm({ title: "", project: "", assigned_to: "", start_date: "", schedule_cadence: "one_off" });
    } catch {
      toast.error("Failed to create task.");
    }
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 bg-[#f8fafc] min-h-screen font-sans space-y-5">
      <div className="max-w-7xl mx-auto space-y-5">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <Link to="/projects" className="text-xs font-bold text-slate-500 hover:text-slate-900 inline-flex items-center gap-1">
              <ArrowLeft className="size-3.5" /> PM Dashboard
            </Link>
            <h1 className="text-2xl font-black text-slate-900 mt-1 flex items-center gap-2">
              <FolderKanban className="size-6 text-blue-600" /> Project Kanban Board
            </h1>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              className="h-9 px-3 rounded-xl border border-slate-200 text-xs bg-slate-50 font-semibold"
            >
              <option value="all">All Projects</option>
              {projectList.map((p: any) => (
                <option key={p.id} value={String(p.id)}>{p.name}</option>
              ))}
            </select>
            <div className="relative w-56">
              <Search className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search tasks..."
                className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs bg-slate-50"
              />
            </div>
            <button
              type="button"
              onClick={() => setAddCol("assigned")}
              className="h-9 px-4 rounded-xl bg-blue-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="size-3.5" /> New Task
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-64 rounded-2xl" />)}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4">
            {COLUMNS.map((col) => {
              const colTasks = filtered.filter((t) => String(t.status || "").toLowerCase() === col.key);
              return (
                <div key={col.key} className={cn("rounded-2xl border p-3.5 space-y-3 min-h-[420px] flex flex-col justify-between", col.tint)}>
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-black text-slate-800">
                      <span>{col.label}</span>
                      <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-bold", col.badge)}>{colTasks.length}</span>
                    </div>
                    {colTasks.map((t: any) => (
                      <div
                        key={t.id}
                        onClick={() => setSelectedTask(t)}
                        className="p-3 rounded-xl bg-white border border-slate-200/90 hover:border-blue-400 shadow-2xs cursor-pointer space-y-2 text-xs transition-all"
                      >
                        <div className="font-bold text-slate-900">{t.title}</div>
                        {t.customer_name && <div className="text-[11px] text-slate-500 truncate">{t.customer_name}</div>}
                        <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
                          <span className="px-2 py-0.5 rounded bg-slate-100 uppercase font-semibold">{t.schedule_cadence}</span>
                          <span>{t.technician_name || "Unassigned"}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setAddCol(col.key)}
                    className="w-full py-2 rounded-xl border border-dashed border-slate-300 hover:border-blue-400 hover:bg-white text-[11px] font-bold text-slate-600 inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Plus className="size-3.5" /> Add Task
                  </button>
                </div>
              );
            })}
          </div>
        )}

        <Sheet open={Boolean(selectedTask)} onOpenChange={(o) => !o && setSelectedTask(null)}>
          <SheetContent className="sm:max-w-md overflow-y-auto">
            {selectedTask && (
              <div className="space-y-4 text-xs">
                <SheetHeader>
                  <SheetTitle className="text-base font-black">{selectedTask.title}</SheetTitle>
                  <SheetDescription>{selectedTask.technician_name || "Unassigned"} · {selectedTask.schedule_cadence}</SheetDescription>
                </SheetHeader>
                <div className="space-y-2">
                  <p className="text-[10px] font-bold uppercase text-slate-400">Move Status</p>
                  <div className="flex flex-wrap gap-1.5">
                    {COLUMNS.map((c) => (
                      <button
                        key={c.key}
                        type="button"
                        onClick={() => moveTaskStatus(selectedTask.id, c.key)}
                        className={cn(
                          "px-2.5 py-1 rounded-lg border font-bold text-[11px] cursor-pointer",
                          selectedTask.status === c.key ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-600 border-slate-200"
                        )}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>
                {selectedTask.description && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-[10px] font-bold uppercase text-slate-400 mb-1">Description</p>
                    <p className="text-slate-700">{selectedTask.description}</p>
                  </div>
                )}
              </div>
            )}
          </SheetContent>
        </Sheet>

        {addCol && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-xs">
              <h2 className="text-base font-black text-slate-900">Create Task</h2>
              <form onSubmit={handleAdd} className="space-y-3">
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Task title..."
                  className="w-full h-9 px-3 rounded-xl border border-slate-200"
                />
                <select
                  value={form.project}
                  onChange={(e) => setForm({ ...form, project: e.target.value })}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
                >
                  <option value="">Project (Optional)</option>
                  {projectList.map((p: any) => (
                    <option key={p.id} value={String(p.id)}>{p.name}</option>
                  ))}
                </select>
                <select
                  value={form.assigned_to}
                  onChange={(e) => setForm({ ...form, assigned_to: e.target.value })}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
                >
                  <option value="">Assign Technician...</option>
                  {empList.map((emp: any) => (
                    <option key={emp.id} value={String(emp.id)}>
                      {emp.full_name || `${emp.first_name || ""} ${emp.last_name || ""}`.trim()}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={form.start_date}
                  onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                  className="w-full h-9 px-3 rounded-xl border border-slate-200"
                />
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setAddCol(null)} className="h-9 px-4 rounded-xl border border-slate-200 font-bold text-slate-600 cursor-pointer">Cancel</button>
                  <button type="submit" disabled={createTask.isPending} className="h-9 px-4 rounded-xl bg-blue-600 text-white font-bold cursor-pointer">Create</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
