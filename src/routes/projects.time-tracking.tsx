import React, { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Clock, ArrowLeft, Users, CheckCircle2, Timer, Calendar, Search } from "lucide-react";
import { useStaffOverview, useAttendanceLogs } from "@/lib/api-field-service";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/projects/time-tracking")({
  head: () => ({ meta: [{ title: "Time & Attendance Summaries — Project Management" }] }),
  component: ProjectTimeTrackingPage,
});

function parseHours(inTime?: string | null, outTime?: string | null): number {
  if (!inTime || !outTime) return 0;
  const [ih, im] = inTime.split(":").map(Number);
  const [oh, om] = outTime.split(":").map(Number);
  if ([ih, im, oh, om].some((n) => Number.isNaN(n))) return 0;
  const diff = (oh * 60 + om - (ih * 60 + im)) / 60;
  return diff > 0 ? Math.round(diff * 100) / 100 : 0;
}

function ProjectTimeTrackingPage() {
  const { data: staffOverview, isLoading: loadingStaff } = useStaffOverview();
  const { data: logs = [], isLoading: loadingLogs } = useAttendanceLogs();
  const [period, setPeriod] = useState<"all" | "week" | "month">("month");
  const [search, setSearch] = useState("");

  const staffList: any[] = staffOverview?.staff || [];
  const logList: any[] = Array.isArray(logs) ? logs : (logs as any)?.results || [];

  const filteredLogs = useMemo(() => {
    if (period === "all") return logList;
    const now = new Date();
    const cutoff = new Date(now);
    cutoff.setDate(now.getDate() - (period === "week" ? 7 : 30));
    const cutoffIso = cutoff.toISOString().slice(0, 10);
    return logList.filter((l) => (l.enterance_date || "") >= cutoffIso);
  }, [logList, period]);

  const employeeSummaries = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        name: string;
        designation: string;
        daysPresent: Set<string>;
        totalHours: number;
        completedShifts: number;
        lastDate: string;
        clockedInToday: boolean;
        activeTasks: number;
      }
    >();

    for (const m of staffList) {
      const k = String(m.employee_id || m.name);
      map.set(k, {
        key: k,
        name: m.name || "Team Member",
        designation: m.designation || "Field Staff",
        daysPresent: new Set<string>(),
        totalHours: 0,
        completedShifts: 0,
        lastDate: "",
        clockedInToday: Boolean(m.clocked_in_today),
        activeTasks: Number(m.active_tasks || 0),
      });
    }

    for (const l of filteredLogs) {
      const k = String(l.employee || l.employee_name);
      if (!map.has(k)) {
        map.set(k, {
          key: k,
          name: l.employee_name || "Staff Member",
          designation: l.designation || "Field Staff",
          daysPresent: new Set<string>(),
          totalHours: 0,
          completedShifts: 0,
          lastDate: "",
          clockedInToday: false,
          activeTasks: 0,
        });
      }
      const row = map.get(k)!;
      if (l.enterance_date) {
        row.daysPresent.add(l.enterance_date);
        if (!row.lastDate || l.enterance_date > row.lastDate) row.lastDate = l.enterance_date;
      }
      const hrs = parseHours(l.enterance_time, l.deperature_time);
      if (hrs > 0) {
        row.totalHours += hrs;
        row.completedShifts += 1;
      }
    }

    return Array.from(map.values())
      .filter((r) => !search.trim() || `${r.name} ${r.designation}`.toLowerCase().includes(search.toLowerCase()))
      .sort((a, b) => b.totalHours - a.totalHours || b.daysPresent.size - a.daysPresent.size);
  }, [staffList, filteredLogs, search]);

  const totals = useMemo(() => {
    const clockedIn = staffList.filter((m) => m.clocked_in_today).length;
    const totalHours = employeeSummaries.reduce((s, r) => s + r.totalHours, 0);
    const totalShifts = employeeSummaries.reduce((s, r) => s + r.completedShifts, 0);
    const rate = staffList.length > 0 ? Math.round((clockedIn / staffList.length) * 100) : 0;
    return {
      teamCount: staffList.length,
      clockedIn,
      rate,
      totalHours: Math.round(totalHours * 10) / 10,
      avgHours: totalShifts > 0 ? Math.round((totalHours / totalShifts) * 10) / 10 : 0,
    };
  }, [staffList, employeeSummaries]);

  const isLoading = loadingStaff || loadingLogs;

  return (
    <div className="p-4 sm:p-6 md:p-8 bg-[#f8fafc] min-h-screen font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link to="/projects" className="text-xs font-bold text-slate-500 hover:text-slate-900 inline-flex items-center gap-1">
              <ArrowLeft className="size-3.5" /> PM Dashboard
            </Link>
            <h1 className="text-2xl font-black text-slate-900 mt-1 flex items-center gap-2">
              <Clock className="size-6 text-blue-600" /> Time &amp; Attendance Summaries
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Workforce attendance rates, hours logged, and active project task load per team member.
            </p>
          </div>
          <Link to="/field-service" className="h-9 px-4 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5">
            <Users className="size-3.5 text-blue-600" /> Teams &amp; Dispatch
          </Link>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center"><Users className="size-5" /></div>
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-400">Team Size</p>
              <p className="text-2xl font-black text-slate-900 tabular-nums">{totals.teamCount}</p>
            </div>
          </div>
          <div className="bg-white border border-emerald-200/80 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><CheckCircle2 className="size-5" /></div>
            <div>
              <p className="text-[10px] font-bold uppercase text-emerald-600">Clocked In Today</p>
              <p className="text-2xl font-black text-emerald-700 tabular-nums">
                {totals.clockedIn} <span className="text-xs font-bold text-slate-400">({totals.rate}%)</span>
              </p>
            </div>
          </div>
          <div className="bg-white border border-indigo-200/80 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center"><Timer className="size-5" /></div>
            <div>
              <p className="text-[10px] font-bold uppercase text-indigo-600">Total Hours Logged</p>
              <p className="text-2xl font-black text-indigo-700 tabular-nums">{totals.totalHours}h</p>
            </div>
          </div>
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center"><Calendar className="size-5" /></div>
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-400">Avg. Shift Duration</p>
              <p className="text-2xl font-black text-slate-900 tabular-nums">{totals.avgHours}h</p>
            </div>
          </div>
        </div>

        {/* Per-Employee Attendance Summary Table */}
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-sm font-black text-slate-900">Employee Attendance &amp; Hours Summary</h2>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center bg-slate-100 p-1 rounded-xl text-xs font-bold">
                {(
                  [
                    { id: "week", label: "7 Days" },
                    { id: "month", label: "30 Days" },
                    { id: "all", label: "All Time" },
                  ] as const
                ).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPeriod(p.id)}
                    className={cn(
                      "px-3 py-1 rounded-lg cursor-pointer",
                      period === p.id ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500"
                    )}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <div className="relative w-52">
                <Search className="size-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter staff..."
                  className="w-full h-8 pl-8 pr-3 rounded-xl border border-slate-200 text-xs bg-slate-50"
                />
              </div>
            </div>
          </div>

          {isLoading ? (
            <div className="p-5 space-y-2">
              <Skeleton className="h-12 w-full rounded-xl" />
              <Skeleton className="h-12 w-full rounded-xl" />
            </div>
          ) : employeeSummaries.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-400">No attendance summary data found for this period.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-400">
                  <tr>
                    <th className="py-3 px-4">Team Member</th>
                    <th className="py-3 px-4">Today</th>
                    <th className="py-3 px-4">Days Present</th>
                    <th className="py-3 px-4">Hours Logged</th>
                    <th className="py-3 px-4">Avg / Shift</th>
                    <th className="py-3 px-4">Active Tasks</th>
                    <th className="py-3 px-4">Last Clock-In</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {employeeSummaries.map((row) => {
                    const avg = row.completedShifts > 0 ? Math.round((row.totalHours / row.completedShifts) * 10) / 10 : 0;
                    return (
                      <tr key={row.key} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900">{row.name}</div>
                          <div className="text-[11px] text-slate-400">{row.designation}</div>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={cn(
                              "px-2.5 py-0.5 rounded-full text-[10px] font-bold border",
                              row.clockedInToday
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-slate-100 text-slate-500 border-slate-200"
                            )}
                          >
                            {row.clockedInToday ? "Clocked In" : "Offline"}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-bold tabular-nums">{row.daysPresent.size}</td>
                        <td className="py-3 px-4 font-mono font-bold text-indigo-700 tabular-nums">
                          {Math.round(row.totalHours * 10) / 10}h
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-600 tabular-nums">{avg}h</td>
                        <td className="py-3 px-4 font-bold tabular-nums">{row.activeTasks}</td>
                        <td className="py-3 px-4 text-slate-500">{row.lastDate || "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
