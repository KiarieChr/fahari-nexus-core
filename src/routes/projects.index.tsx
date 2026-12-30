import React, { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  FolderKanban,
  CheckCircle2,
  Clock,
  Users,
  Plus,
  Calendar as CalendarIcon,
  ArrowUpRight,
  ChevronRight,
  Briefcase,
} from "lucide-react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import {
  useProjects,
  useServiceTasks,
  useStaffOverview,
  useCreateServiceTask,
} from "@/lib/api-field-service";
import { useUserProfile } from "@/lib/api-hooks";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/projects/")({
  head: () => ({ meta: [{ title: "Project Management Dashboard — Fahari Nexus" }] }),
  component: ProjectManagementDashboardPage,
});

const PROGRESS_BAR_COLORS = [
  "bg-blue-600",
  "bg-indigo-600",
  "bg-emerald-500",
  "bg-amber-500",
];

function getWeekDays(anchor = new Date()) {
  const start = new Date(anchor);
  const day = start.getDay(); // 0=Sun..6=Sat
  const diff = day === 0 ? -6 : 1 - day; // Monday
  start.setDate(start.getDate() + diff);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return {
      iso: d.toISOString().slice(0, 10),
      dayShort: d.toLocaleDateString("en-US", { weekday: "short" }),
      dayNum: d.getDate(),
    };
  });
}

function ProjectManagementDashboardPage() {
  const { data: profile } = useUserProfile();
  const { data: projects = [], isLoading: loadingProjects } = useProjects();
  const { data: tasks = [], isLoading: loadingTasks } = useServiceTasks();
  const { data: staffOverview, isLoading: loadingStaff } = useStaffOverview();
  const createTask = useCreateServiceTask();

  const weekDays = useMemo(() => getWeekDays(), []);
  const todayIso = new Date().toISOString().slice(0, 10);
  const [selectedDay, setSelectedDay] = useState(todayIso);
  const [quickTaskCol, setQuickTaskCol] = useState<string | null>(null);
  const [quickTitle, setQuickTitle] = useState("");
  const [quickProject, setQuickProject] = useState("");

  const projectList: any[] = Array.isArray(projects) ? projects : (projects as any)?.results || [];
  const taskList: any[] = Array.isArray(tasks) ? tasks : (tasks as any)?.results || [];
  const staffList: any[] = staffOverview?.staff || [];

  const greetingName = profile?.first_name || profile?.username || "Project Manager";

  const activeProjects = projectList.filter((p) =>
    ["onboarding", "pending", "in_progress"].includes(String(p.status || "").toLowerCase())
  );
  const completedTasks = taskList.filter((t) =>
    ["completed", "verified"].includes(String(t.status || "").toLowerCase())
  );
  const pendingTasks = taskList.filter(
    (t) => !["completed", "verified"].includes(String(t.status || "").toLowerCase())
  );
  const inProgressTasks = taskList.filter(
    (t) => String(t.status || "").toLowerCase() === "in_progress"
  );
  const todoTasks = taskList.filter(
    (t) => String(t.status || "").toLowerCase() === "assigned"
  );

  const donutData = [
    { name: "Completed", value: completedTasks.length, color: "#2563eb" },
    { name: "In Progress", value: inProgressTasks.length, color: "#60a5fa" },
    { name: "To Do", value: todoTasks.length, color: "#cbd5e1" },
  ];

  // 7-day stacked activity computed from real task created_on / start_date
  const activityData = useMemo(() => {
    return weekDays.map((wd) => {
      const dayTasks = taskList.filter(
        (t) => String(t.created_on || t.start_date || "").slice(0, 10) === wd.iso
      );
      return {
        name: wd.dayShort,
        Completed: dayTasks.filter((t) => ["completed", "verified"].includes(t.status)).length,
        "In Progress": dayTasks.filter((t) => t.status === "in_progress").length,
        Created: dayTasks.filter((t) => t.status === "assigned").length,
      };
    });
  }, [weekDays, taskList]);

  // Events for selected day in "This Week"
  const dayEvents = useMemo(() => {
    const items: { id: string; title: string; sub: string; dot: string }[] = [];
    for (const p of projectList) {
      for (const m of p.milestones || []) {
        if (m.due_date === selectedDay) {
          items.push({
            id: `ms-${m.id}`,
            title: m.title,
            sub: `${p.name} · Milestone`,
            dot: "bg-blue-600",
          });
        }
      }
      if (p.end_date === selectedDay) {
        items.push({
          id: `prj-${p.id}`,
          title: `Deadline: ${p.name}`,
          sub: p.client_name || "Project Delivery",
          dot: "bg-rose-500",
        });
      }
    }
    for (const t of taskList) {
      if (t.start_date === selectedDay || t.end_date === selectedDay) {
        items.push({
          id: `tsk-${t.id}`,
          title: t.title,
          sub: `${t.technician_name || "Unassigned"} · ${t.schedule_cadence}`,
          dot: "bg-amber-500",
        });
      }
    }
    return items;
  }, [projectList, taskList, selectedDay]);

  const handleQuickAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    try {
      await createTask.mutateAsync({
        title: quickTitle.trim(),
        project: quickProject ? Number(quickProject) : null,
        status: quickTaskCol || "assigned",
        schedule_cadence: "one_off",
      });
      toast.success("Task added.");
      setQuickTaskCol(null);
      setQuickTitle("");
      setQuickProject("");
    } catch {
      toast.error("Failed to create task.");
    }
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 bg-[#f8fafc] min-h-screen font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Greeting Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Good day, {greetingName}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Here&apos;s what&apos;s happening across your projects, milestones, and field teams today.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Link
              to="/projects/calendar"
              className="h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 shadow-2xs"
            >
              <CalendarIcon className="size-3.5 text-slate-500" />
              {new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
            </Link>
            <Link
              to="/projects/list"
              className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs"
            >
              <Plus className="size-3.5" /> Manage Projects
            </Link>
          </div>
        </div>

        {/* 4 Circular-Icon KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Link to="/projects/list" className="bg-white border border-slate-200/90 hover:border-blue-300 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5 transition-all">
            <div className="size-11 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <FolderKanban className="size-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Active Projects</p>
              <p className="text-2xl font-black text-slate-900 tabular-nums">
                {loadingProjects ? "—" : activeProjects.length}
              </p>
              <p className="text-[10px] text-slate-400">{projectList.length} total portfolio</p>
            </div>
          </Link>

          <Link to="/projects/kanban" className="bg-white border border-slate-200/90 hover:border-emerald-300 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5 transition-all">
            <div className="size-11 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="size-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Tasks Completed</p>
              <p className="text-2xl font-black text-slate-900 tabular-nums">
                {loadingTasks ? "—" : completedTasks.length}
              </p>
              <p className="text-[10px] text-emerald-600 font-semibold">Verified &amp; done</p>
            </div>
          </Link>

          <Link to="/projects/kanban" className="bg-white border border-slate-200/90 hover:border-amber-300 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5 transition-all">
            <div className="size-11 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Clock className="size-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Pending Tasks</p>
              <p className="text-2xl font-black text-slate-900 tabular-nums">
                {loadingTasks ? "—" : pendingTasks.length}
              </p>
              <p className="text-[10px] text-slate-400">{inProgressTasks.length} in progress</p>
            </div>
          </Link>

          <Link to="/projects/time-tracking" className="bg-white border border-slate-200/90 hover:border-purple-300 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5 transition-all">
            <div className="size-11 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
              <Users className="size-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Team Members</p>
              <p className="text-2xl font-black text-slate-900 tabular-nums">
                {loadingStaff ? "—" : staffList.length}
              </p>
              <p className="text-[10px] text-purple-600 font-semibold">
                {staffOverview?.summary?.clocked_in_today ?? 0} clocked in today
              </p>
            </div>
          </Link>
        </div>

        {/* Middle 3-Column Row: Project Progress | Tasks Overview Donut | This Week */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Project Progress */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-slate-900">Project Progress</h2>
              <Link to="/projects/list" className="text-xs font-bold text-blue-600 hover:underline inline-flex items-center gap-0.5">
                View All <ChevronRight className="size-3.5" />
              </Link>
            </div>
            {loadingProjects ? (
              <div className="space-y-3">
                <Skeleton className="h-10 w-full rounded-xl" />
                <Skeleton className="h-10 w-full rounded-xl" />
              </div>
            ) : projectList.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">No projects created yet.</div>
            ) : (
              <div className="space-y-3.5">
                {projectList.slice(0, 4).map((p: any, idx: number) => {
                  const pct = Number(p.milestone_progress?.percent ?? 0);
                  return (
                    <Link
                      key={p.id}
                      to="/projects/$projectId"
                      params={{ projectId: p.slug || String(p.id) }}
                      className="block group"
                    >
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="size-7 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                            <Briefcase className="size-3.5" />
                          </span>
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 group-hover:text-blue-600 truncate">{p.name}</div>
                            <div className="text-[10px] text-slate-400 truncate">{p.client_name || "Internal"}</div>
                          </div>
                        </div>
                        <span className="font-bold text-slate-700 tabular-nums ml-2">{pct}%</span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={cn("h-full rounded-full transition-all", PROGRESS_BAR_COLORS[idx % PROGRESS_BAR_COLORS.length])}
                          style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                        />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Tasks Overview Donut */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col justify-between">
            <h2 className="text-sm font-black text-slate-900">Tasks Overview</h2>
            <div className="relative h-44 w-full my-2">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={taskList.length > 0 ? donutData : [{ name: "Empty", value: 1, color: "#e2e8f0" }]}
                    dataKey="value"
                    innerRadius={52}
                    outerRadius={72}
                    paddingAngle={2}
                  >
                    {(taskList.length > 0 ? donutData : [{ name: "Empty", value: 1, color: "#e2e8f0" }]).map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-2xl font-black text-slate-900 tabular-nums">{taskList.length}</span>
                <span className="text-[10px] font-semibold text-slate-400">Total Tasks</span>
              </div>
            </div>
            <div className="space-y-1.5 text-xs">
              {donutData.map((d) => (
                <div key={d.name} className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-slate-600">
                    <span className="size-2 rounded-full" style={{ backgroundColor: d.color }} />
                    {d.name}
                  </span>
                  <span className="font-bold text-slate-900 tabular-nums">{d.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* This Week Strip */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-slate-900">This Week</h2>
              <Link to="/projects/calendar" className="text-xs font-bold text-blue-600 hover:underline inline-flex items-center gap-0.5">
                View Calendar <ChevronRight className="size-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center">
              {weekDays.map((wd) => {
                const isSelected = wd.iso === selectedDay;
                return (
                  <button
                    key={wd.iso}
                    type="button"
                    onClick={() => setSelectedDay(wd.iso)}
                    className={cn(
                      "py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer",
                      isSelected ? "bg-blue-600 text-white" : "hover:bg-slate-100 text-slate-700"
                    )}
                  >
                    <div className={cn("text-[10px] font-semibold", isSelected ? "text-blue-100" : "text-slate-400")}>
                      {wd.dayShort}
                    </div>
                    <div className="mt-0.5 tabular-nums">{wd.dayNum}</div>
                  </button>
                );
              })}
            </div>
            <div className="space-y-2 text-xs pt-1">
              {dayEvents.length === 0 ? (
                <div className="py-6 text-center text-slate-400 border border-dashed border-slate-200 rounded-xl">
                  No milestones or tasks scheduled for {selectedDay}.
                </div>
              ) : (
                dayEvents.slice(0, 4).map((ev) => (
                  <div key={ev.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center gap-2.5">
                    <span className={cn("size-2 rounded-full shrink-0", ev.dot)} />
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">{ev.title}</div>
                      <div className="text-[10px] text-slate-500 truncate">{ev.sub}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Lower 2-Column Row: Team Members | Tasks Activity Stacked Bar */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Team Members */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-slate-900">Team Members</h2>
              <Link to="/projects/time-tracking" className="text-xs font-bold text-blue-600 hover:underline inline-flex items-center gap-0.5">
                View All <ChevronRight className="size-3.5" />
              </Link>
            </div>
            {loadingStaff ? (
              <Skeleton className="h-40 w-full rounded-xl" />
            ) : staffList.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">No service team members configured yet.</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {staffList.slice(0, 5).map((m: any) => {
                  const initials = String(m.name || "ST")
                    .split(" ")
                    .map((w: string) => w[0])
                    .join("")
                    .slice(0, 2)
                    .toUpperCase();
                  const isIn = Boolean(m.clocked_in_today);
                  return (
                    <div key={m.employee_id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="size-8 rounded-full bg-indigo-100 text-indigo-700 font-black text-[11px] flex items-center justify-center shrink-0">
                          {initials}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 truncate">{m.name}</div>
                          <div className="text-[11px] text-slate-400 truncate">{m.designation || "Field Staff"}</div>
                        </div>
                      </div>
                      <span
                        className={cn(
                          "px-2.5 py-0.5 rounded-full text-[10px] font-bold border shrink-0",
                          isIn
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-slate-100 text-slate-500 border-slate-200"
                        )}
                      >
                        {isIn ? "● Clocked In" : "● Offline"}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Tasks Activity Stacked Bar */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-slate-900">Tasks Activity</h2>
              <span className="text-[11px] font-semibold text-slate-400">This Week</span>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={activityData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b" }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} width={28} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  <Bar dataKey="Completed" stackId="a" fill="#2563eb" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="In Progress" stackId="a" fill="#60a5fa" />
                  <Bar dataKey="Created" stackId="a" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Bottom Kanban Board Preview */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <FolderKanban className="size-4 text-blue-600" /> Kanban Board
            </h2>
            <Link to="/projects/kanban" className="text-xs font-bold text-blue-600 hover:underline inline-flex items-center gap-1">
              View Full Board <ArrowUpRight className="size-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {[
              { key: "assigned", label: "To Do", tint: "bg-slate-50 border-slate-200", pill: "bg-slate-200 text-slate-700" },
              { key: "in_progress", label: "In Progress", tint: "bg-blue-50/60 border-blue-200/80", pill: "bg-blue-100 text-blue-700" },
              { key: "completed", label: "Review / Completed", tint: "bg-amber-50/60 border-amber-200/80", pill: "bg-amber-100 text-amber-700" },
              { key: "verified", label: "Verified", tint: "bg-emerald-50/60 border-emerald-200/80", pill: "bg-emerald-100 text-emerald-700" },
            ].map((col) => {
              const colTasks = taskList.filter((t) => String(t.status || "").toLowerCase() === col.key);
              return (
                <div key={col.key} className={cn("rounded-2xl border p-3.5 space-y-2.5 min-h-[210px] flex flex-col justify-between", col.tint)}>
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-black text-slate-800">
                      <span>{col.label}</span>
                      <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-bold", col.pill)}>
                        {colTasks.length}
                      </span>
                    </div>
                    {colTasks.slice(0, 3).map((t: any) => (
                      <div key={t.id} className="p-3 rounded-xl bg-white border border-slate-200/80 shadow-2xs space-y-1.5 text-xs">
                        <div className="font-bold text-slate-900">{t.title}</div>
                        <div className="flex items-center justify-between text-[10px] text-slate-500">
                          <span className="px-2 py-0.5 rounded bg-slate-100 font-semibold uppercase">{t.schedule_cadence}</span>
                          <span>{t.technician_name || "Unassigned"}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => setQuickTaskCol(col.key)}
                    className="w-full py-2 rounded-xl border border-dashed border-slate-300 hover:border-blue-400 hover:bg-white text-[11px] font-bold text-slate-600 inline-flex items-center justify-center gap-1 cursor-pointer transition-colors"
                  >
                    <Plus className="size-3.5" /> Add Task
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Quick Add Task Modal */}
        {quickTaskCol && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-xs">
              <h2 className="text-base font-black text-slate-900">Add Task ({quickTaskCol.replace("_", " ")})</h2>
              <form onSubmit={handleQuickAddTask} className="space-y-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Task Title *</label>
                  <input
                    required
                    value={quickTitle}
                    onChange={(e) => setQuickTitle(e.target.value)}
                    placeholder="e.g. Site Survey & Cabinet Mounting"
                    className="w-full h-9 px-3 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Project (Optional)</label>
                  <select
                    value={quickProject}
                    onChange={(e) => setQuickProject(e.target.value)}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="">General / Unlinked</option>
                    {projectList.map((p: any) => (
                      <option key={p.id} value={String(p.id)}>{p.name}</option>
                    ))}
                  </select>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setQuickTaskCol(null)}
                    className="h-9 px-4 rounded-xl border border-slate-200 font-bold text-slate-600 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={createTask.isPending}
                    className="h-9 px-4 rounded-xl bg-blue-600 text-white font-bold cursor-pointer"
                  >
                    {createTask.isPending ? "Saving..." : "Add Task"}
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
