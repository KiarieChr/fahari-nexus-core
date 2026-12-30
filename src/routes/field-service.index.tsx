import React, { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Users,
  Wrench,
  Clock,
  ClipboardCheck,
  ChevronRight,
  ArrowUpRight,
  Calendar as CalendarIcon,
  FileText,
  Wallet,
  ClipboardList,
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
  useServiceTeams,
  useServiceTasks,
  useFieldReports,
  useStaffOverview,
  useTaskFacilitations,
} from "@/lib/api-field-service";
import { useUserProfile } from "@/lib/api-hooks";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/field-service/")({
  head: () => ({ meta: [{ title: "Teams & Field Dispatch Overview — Fahari Nexus" }] }),
  component: FieldServiceOverviewPage,
});

function getWeekDays(anchor = new Date()) {
  const start = new Date(anchor);
  const day = start.getDay();
  const diff = day === 0 ? -6 : 1 - day;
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

function FieldServiceOverviewPage() {
  const { data: profile } = useUserProfile();
  const { data: teams = [], isLoading: loadingTeams } = useServiceTeams();
  const { data: tasks = [], isLoading: loadingTasks } = useServiceTasks();
  const { data: reports = [], isLoading: loadingReports } = useFieldReports();
  const { data: staffOverview, isLoading: loadingStaff } = useStaffOverview();
  const { data: facilitations = [] } = useTaskFacilitations();

  const weekDays = useMemo(() => getWeekDays(), []);
  const [selectedDay, setSelectedDay] = useState(() => new Date().toISOString().slice(0, 10));

  const teamList: any[] = Array.isArray(teams) ? teams : (teams as any)?.results || [];
  const taskList: any[] = Array.isArray(tasks) ? tasks : (tasks as any)?.results || [];
  const reportList: any[] = Array.isArray(reports) ? reports : (reports as any)?.results || [];
  const facList: any[] = Array.isArray(facilitations) ? facilitations : (facilitations as any)?.results || [];
  const staffList: any[] = staffOverview?.staff || [];

  const greetingName = profile?.first_name || profile?.username || "Operations Lead";

  const openTasks = taskList.filter((t) => !["completed", "verified"].includes(String(t.status || "").toLowerCase()));
  const completedTasks = taskList.filter((t) => ["completed", "verified"].includes(String(t.status || "").toLowerCase()));
  const inProgressTasks = taskList.filter((t) => String(t.status || "").toLowerCase() === "in_progress");
  const assignedTasks = taskList.filter((t) => String(t.status || "").toLowerCase() === "assigned");
  const escalatedTasks = taskList.filter((t) => String(t.status || "").toLowerCase() === "escalated");
  const pendingFacs = facList.filter((f) => f.status === "Pending");

  const donutData = [
    { name: "Assigned", value: assignedTasks.length, color: "#94a3b8" },
    { name: "In Progress", value: inProgressTasks.length, color: "#2563eb" },
    { name: "Completed", value: completedTasks.length, color: "#10b981" },
    { name: "Escalated", value: escalatedTasks.length, color: "#ef4444" },
  ];

  const cadenceChartData = useMemo(() => {
    return weekDays.map((wd) => {
      const dayTasks = taskList.filter(
        (t) => String(t.start_date || t.created_on || "").slice(0, 10) === wd.iso
      );
      return {
        name: wd.dayShort,
        Daily: dayTasks.filter((t) => t.schedule_cadence === "daily").length,
        Weekly: dayTasks.filter((t) => t.schedule_cadence === "weekly").length,
        "One-Off": dayTasks.filter((t) => t.schedule_cadence === "one_off").length,
      };
    });
  }, [weekDays, taskList]);

  const daySchedule = useMemo(() => {
    return taskList.filter(
      (t) => t.start_date === selectedDay || t.end_date === selectedDay
    );
  }, [taskList, selectedDay]);

  return (
    <div className="p-4 sm:p-6 md:p-8 bg-[#f8fafc] min-h-screen font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Teams &amp; Field Dispatch
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Welcome, {greetingName} — live technician availability, team workload, and dispatch activity.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Link
              to="/field-service/work-plans"
              className="h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 shadow-2xs"
            >
              <ClipboardList className="size-3.5 text-indigo-600" /> Work Plans
            </Link>
            <Link
              to="/field-service/facilitations"
              className="h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 shadow-2xs"
            >
              <Wallet className="size-3.5 text-emerald-600" /> Facilitations ({pendingFacs.length})
            </Link>
            <Link
              to="/field-service/dispatch"
              className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs"
            >
              <Wrench className="size-3.5" /> Open Dispatch Board
            </Link>
          </div>
        </div>

        {/* 4 Circular-Icon KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Link to="/field-service/teams" className="bg-white border border-slate-200/90 hover:border-blue-300 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5 transition-all">
            <div className="size-11 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <Users className="size-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Service Teams</p>
              <p className="text-2xl font-black text-slate-900 tabular-nums">
                {loadingTeams ? "—" : teamList.length}
              </p>
              <p className="text-[10px] text-slate-400">{staffList.length} field personnel</p>
            </div>
          </Link>

          <Link to="/field-service/dispatch" className="bg-white border border-slate-200/90 hover:border-amber-300 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5 transition-all">
            <div className="size-11 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Wrench className="size-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Open Dispatch Tasks</p>
              <p className="text-2xl font-black text-slate-900 tabular-nums">
                {loadingTasks ? "—" : openTasks.length}
              </p>
              <p className="text-[10px] text-slate-400">{completedTasks.length} completed</p>
            </div>
          </Link>

          <Link to="/field-service/teams" className="bg-white border border-slate-200/90 hover:border-emerald-300 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5 transition-all">
            <div className="size-11 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <Clock className="size-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Clocked In Today</p>
              <p className="text-2xl font-black text-slate-900 tabular-nums">
                {loadingStaff ? "—" : staffOverview?.summary?.clocked_in_today ?? 0}
              </p>
              <p className="text-[10px] text-emerald-600 font-semibold">Live attendance</p>
            </div>
          </Link>

          <Link to="/field-service/dispatch" className="bg-white border border-slate-200/90 hover:border-purple-300 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5 transition-all">
            <div className="size-11 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
              <ClipboardCheck className="size-5" />
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-500">Field Reports</p>
              <p className="text-2xl font-black text-slate-900 tabular-nums">
                {loadingReports ? "—" : reportList.length}
              </p>
              <p className="text-[10px] text-slate-400">{pendingFacs.length} pending facilitations</p>
            </div>
          </Link>
        </div>

        {/* Middle 3-Column Row: Team Workload | Dispatch Status Donut | This Week's Schedule */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Team Workload */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-slate-900">Team Workload</h2>
              <Link to="/field-service/teams" className="text-xs font-bold text-blue-600 hover:underline inline-flex items-center gap-0.5">
                View All <ChevronRight className="size-3.5" />
              </Link>
            </div>
            {loadingTeams ? (
              <Skeleton className="h-36 w-full rounded-xl" />
            ) : teamList.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">No service teams created yet.</div>
            ) : (
              <div className="space-y-3.5">
                {teamList.slice(0, 4).map((tm: any) => {
                  const tmTasks = taskList.filter((t) => t.team === tm.id);
                  const tmDone = tmTasks.filter((t) => ["completed", "verified"].includes(t.status)).length;
                  const pct = tmTasks.length > 0 ? Math.round((tmDone / tmTasks.length) * 100) : 0;
                  return (
                    <div key={tm.id} className="space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-bold text-slate-900">{tm.name}</div>
                          <div className="text-[10px] text-slate-400">
                            {tm.specialty || "General Field"} · {tm.member_count ?? (tm.members?.length || 0)} members
                          </div>
                        </div>
                        <span className="font-bold text-slate-700 tabular-nums">
                          {tmTasks.length} task(s)
                        </span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-600 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Dispatch Status Donut */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col justify-between">
            <h2 className="text-sm font-black text-slate-900">Dispatch Status</h2>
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
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
              {donutData.map((d) => (
                <div key={d.name} className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-slate-600">
                    <span className="size-2 rounded-full" style={{ backgroundColor: d.color }} />
                    {d.name}
                  </span>
                  <span className="font-bold text-slate-900 tabular-nums">{d.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* This Week's Dispatch Strip */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                <CalendarIcon className="size-4 text-blue-600" /> This Week&apos;s Dispatch
              </h2>
              <Link to="/field-service/dispatch" className="text-xs font-bold text-blue-600 hover:underline inline-flex items-center gap-0.5">
                Board <ChevronRight className="size-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center">
              {weekDays.map((wd) => {
                const active = wd.iso === selectedDay;
                return (
                  <button
                    key={wd.iso}
                    type="button"
                    onClick={() => setSelectedDay(wd.iso)}
                    className={cn(
                      "py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer",
                      active ? "bg-blue-600 text-white" : "hover:bg-slate-100 text-slate-700"
                    )}
                  >
                    <div className={cn("text-[10px] font-semibold", active ? "text-blue-100" : "text-slate-400")}>
                      {wd.dayShort}
                    </div>
                    <div className="mt-0.5 tabular-nums">{wd.dayNum}</div>
                  </button>
                );
              })}
            </div>
            <div className="space-y-2 text-xs">
              {daySchedule.length === 0 ? (
                <div className="py-6 text-center text-slate-400 border border-dashed border-slate-200 rounded-xl">
                  No tasks scheduled for {selectedDay}.
                </div>
              ) : (
                daySchedule.slice(0, 4).map((t: any) => (
                  <div key={t.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">{t.title}</div>
                      <div className="text-[10px] text-slate-500 truncate">{t.technician_name || "Unassigned"} · {t.team_name || "Field"}</div>
                    </div>
                    <span className="text-[10px] font-bold uppercase text-blue-600">{t.status}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Lower 2-Column Row: Personnel Availability | Cadence Activity Bar */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-slate-900">Field Personnel Availability</h2>
              <Link to="/field-service/teams" className="text-xs font-bold text-blue-600 hover:underline inline-flex items-center gap-0.5">
                All Staff <ChevronRight className="size-3.5" />
              </Link>
            </div>
            {loadingStaff ? (
              <Skeleton className="h-36 w-full rounded-xl" />
            ) : staffList.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">No field personnel found.</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {staffList.slice(0, 5).map((m: any) => {
                  const initials = String(m.name || "ST").split(" ").map((w: string) => w[0]).join("").slice(0, 2).toUpperCase();
                  return (
                    <div key={m.employee_id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="size-8 rounded-full bg-indigo-100 text-indigo-700 font-black text-[11px] flex items-center justify-center shrink-0">
                          {initials}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 truncate">{m.name}</div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {m.designation || "Technician"} · {m.active_tasks || 0} active tasks
                          </div>
                        </div>
                      </div>
                      <span
                        className={cn(
                          "px-2.5 py-0.5 rounded-full text-[10px] font-bold border shrink-0",
                          m.clocked_in_today
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-slate-100 text-slate-500 border-slate-200"
                        )}
                      >
                        {m.clocked_in_today ? "● Clocked In" : "● Offline"}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-slate-900">Task Cadence Activity</h2>
              <span className="text-[11px] font-semibold text-slate-400">This Week</span>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cadenceChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#64748b" }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} width={28} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  <Bar dataKey="Daily" stackId="a" fill="#2563eb" />
                  <Bar dataKey="Weekly" stackId="a" fill="#60a5fa" />
                  <Bar dataKey="One-Off" stackId="a" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Recent Field Reports Strip */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <FileText className="size-4 text-blue-600" /> Recent Field Reports
            </h2>
            <Link to="/field-service/dispatch" className="text-xs font-bold text-blue-600 hover:underline inline-flex items-center gap-1">
              Manage Dispatch <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
          {reportList.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-400">No field reports submitted yet.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              {reportList.slice(0, 3).map((r: any) => (
                <div key={r.id} className="p-3.5 rounded-xl border border-slate-200 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 truncate">{r.task_title || `Task #${r.task}`}</span>
                    <span className="text-[10px] font-bold uppercase text-emerald-700">{r.status}</span>
                  </div>
                  <p className="text-slate-600 line-clamp-2">{r.work_summary}</p>
                  <div className="text-[10px] text-slate-400">{r.technician_name || "Technician"}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
