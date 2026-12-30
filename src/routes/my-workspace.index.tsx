import React from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  CheckSquare,
  FolderKanban,
  Wallet,
  Clock,
  CalendarOff,
  FileText,
  ArrowUpRight,
  AlertCircle,
  CheckCircle2,
  UserCheck,
} from "lucide-react";
import { useUserProfile, useCompany } from "@/lib/api-hooks";
import { useMyFieldOverview, useClockIn, useClockOut } from "@/lib/api-field-service";
import {
  useMyTasksList,
  useMyProjectsList,
  useMyFacilitationsList,
  useMyLeaveSummary,
  useMyLeaves,
  useMyFieldReportsList,
} from "@/lib/api-my-workspace";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/my-workspace/")({
  head: () => ({ meta: [{ title: "My Workspace — Fahari Nexus" }] }),
  component: MyWorkspaceDashboardPage,
});

function MyWorkspaceDashboardPage() {
  const { data: profile } = useUserProfile();
  const { data: company } = useCompany();
  const { data: overview, isLoading: loadingOverview } = useMyFieldOverview(true);
  const { data: myTasks = [] } = useMyTasksList();
  const { data: myProjects = [] } = useMyProjectsList();
  const { data: myFacilitations = [] } = useMyFacilitationsList();
  const { data: leaveSummary } = useMyLeaveSummary();
  const { data: myLeaves = [] } = useMyLeaves(true);
  const { data: myReports = [] } = useMyFieldReportsList();

  const clockIn = useClockIn();
  const clockOut = useClockOut();

  const userName = profile?.employee_name || profile?.first_name || profile?.username || "Team Member";
  const hasEmployee = overview?.has_employee !== false && Boolean(profile?.employee_id || overview?.employee);
  const isInactive = profile?.employee_status && profile.employee_status !== "active";

  const openTasks = (myTasks as any[]).filter((t) => !["completed", "verified"].includes(String(t.status || "").toLowerCase()));
  const overdueTasks = openTasks.filter((t) => t.end_date && new Date(t.end_date) < new Date());
  const pendingFacilitations = (myFacilitations as any[]).filter((f) => f.status === "Pending");
  const awaitingDisbursement = (myFacilitations as any[]).filter((f) => f.status === "Approved");
  const pendingReports = (myReports as any[]).filter((r) => String(r.status || "").toLowerCase() === "pending");

  return (
    <div className="p-4 sm:p-6 md:p-8 bg-[#f1f5f9] min-h-screen font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Welcome Header */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100 inline-flex items-center gap-1.5">
              <UserCheck className="size-3.5" /> My Workspace • {company?.name || "Fahari Nexus"}
            </span>
            <h1 className="text-2xl font-black text-slate-900 mt-2">Welcome, {userName}</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Your daily tasks, assigned projects, facilitation requests, attendance, and leave in one place.
            </p>
          </div>

          {company?.enable_hr_module !== false && (
            <div className="flex items-center gap-2 flex-wrap">
              {overview?.attendance_today?.is_clocked_in ? (
                <button
                  type="button"
                  onClick={() => clockOut.mutate("My Workspace Clock-Out")}
                  disabled={clockOut.isPending}
                  className="h-10 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Clock className="size-4" />
                  Clock Out (In @ {overview.attendance_today.clock_in_time})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => clockIn.mutate("My Workspace Clock-In")}
                  disabled={clockIn.isPending}
                  className="h-10 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Clock className="size-4" />
                  Clock In Now
                </button>
              )}
            </div>
          )}
        </div>

        {/* Missing / Inactive Employee Banner */}
        {(!hasEmployee || isInactive) && !loadingOverview && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center gap-3 text-xs text-amber-900">
            <AlertCircle className="size-5 text-amber-600 shrink-0" />
            <div>
              <strong>{isInactive ? "Employee Profile Inactive" : "No Employee Profile Linked"}</strong> — Some HR or task assignments may be unavailable until an administrator activates or links your Employee profile.
            </div>
          </div>
        )}

        {/* Summary Indicators */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Link to="/my-workspace/tasks" className="bg-white border border-slate-200/90 hover:border-indigo-300 rounded-2xl p-4 shadow-2xs transition-all">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-400">
              <span>Assigned Tasks</span>
              <CheckSquare className="size-4 text-indigo-600" />
            </div>
            <div className="text-2xl font-black text-slate-900 mt-2 tabular-nums">{openTasks.length}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {overdueTasks.length > 0 ? `${overdueTasks.length} overdue` : `${myTasks.length} total`} • {pendingReports.length} pending reports
            </div>
          </Link>

          <Link to="/my-workspace/projects" className="bg-white border border-slate-200/90 hover:border-indigo-300 rounded-2xl p-4 shadow-2xs transition-all">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-400">
              <span>Active Projects</span>
              <FolderKanban className="size-4 text-sky-600" />
            </div>
            <div className="text-2xl font-black text-slate-900 mt-2 tabular-nums">{myProjects.length}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Authorized project engagements</div>
          </Link>

          <Link to="/my-workspace/facilitations" className="bg-white border border-slate-200/90 hover:border-indigo-300 rounded-2xl p-4 shadow-2xs transition-all">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-400">
              <span>Facilitations</span>
              <Wallet className="size-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-black text-slate-900 mt-2 tabular-nums">{pendingFacilitations.length}</div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              Pending • {awaitingDisbursement.length} approved awaiting payout
            </div>
          </Link>

          <Link to="/my-workspace/leave" className="bg-white border border-slate-200/90 hover:border-indigo-300 rounded-2xl p-4 shadow-2xs transition-all">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase text-slate-400">
              <span>Leave Balance</span>
              <CalendarOff className="size-4 text-amber-600" />
            </div>
            <div className="text-2xl font-black text-slate-900 mt-2 tabular-nums">
              {leaveSummary?.remaining_days ?? "—"} <span className="text-xs font-bold text-slate-400">days</span>
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {leaveSummary?.pending_count ?? 0} pending leave request(s)
            </div>
          </Link>
        </div>

        {/* Main Workspace Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* My Tasks */}
          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <CheckSquare className="size-4 text-indigo-600" /> My Tasks
              </h2>
              <Link to="/my-workspace/tasks" className="text-xs font-bold text-indigo-600 hover:underline inline-flex items-center gap-1">
                View All <ArrowUpRight className="size-3.5" />
              </Link>
            </div>
            {loadingOverview ? (
              <Skeleton className="h-28 w-full rounded-xl" />
            ) : openTasks.length === 0 ? (
              <div className="p-6 rounded-2xl border border-dashed border-slate-200 text-center text-xs text-slate-400">
                No active tasks assigned to you right now.
              </div>
            ) : (
              <div className="space-y-2 text-xs">
                {openTasks.slice(0, 5).map((t: any) => (
                  <div key={t.id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">{t.title || t.description}</div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {t.team_name || "Field Task"} {t.end_date ? `· Due ${t.end_date}` : ""}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-bold uppercase shrink-0">
                      {t.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* My Projects */}
          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <FolderKanban className="size-4 text-sky-600" /> My Projects
              </h2>
              <Link to="/my-workspace/projects" className="text-xs font-bold text-indigo-600 hover:underline inline-flex items-center gap-1">
                View All <ArrowUpRight className="size-3.5" />
              </Link>
            </div>
            {(myProjects as any[]).length === 0 ? (
              <div className="p-6 rounded-2xl border border-dashed border-slate-200 text-center text-xs text-slate-400">
                You are not currently assigned to any projects.
              </div>
            ) : (
              <div className="space-y-2.5 text-xs">
                {(myProjects as any[]).slice(0, 4).map((p: any) => {
                  const pct = p.milestone_progress?.percent ?? 0;
                  return (
                    <div key={p.id} className="p-3 rounded-xl border border-slate-200 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900 truncate">{p.name}</span>
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold uppercase">
                          {String(p.status || "").replace("_", " ")}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        PM: {p.team_lead_name || "Unassigned"} · {p.client_name || "Internal"}
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* My Requests (Facilitations) */}
          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Wallet className="size-4 text-emerald-600" /> My Facilitation Requests
              </h2>
              <Link to="/my-workspace/facilitations" className="text-xs font-bold text-indigo-600 hover:underline inline-flex items-center gap-1">
                Manage <ArrowUpRight className="size-3.5" />
              </Link>
            </div>
            {(myFacilitations as any[]).length === 0 ? (
              <div className="p-6 rounded-2xl border border-dashed border-slate-200 text-center text-xs text-slate-400">
                No facilitation requests submitted yet.
              </div>
            ) : (
              <div className="space-y-2 text-xs">
                {(myFacilitations as any[]).slice(0, 4).map((f: any) => (
                  <div key={f.id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">{f.budget_type_name}</div>
                      <div className="text-[11px] text-slate-500 truncate">{f.project_name || f.task_title}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono font-bold text-slate-900">KES {Number(f.total_amount || 0).toLocaleString()}</div>
                      <span className={cn("text-[10px] font-bold uppercase", f.status === "Disbursed" ? "text-emerald-700" : f.status === "Rejected" ? "text-rose-600" : "text-amber-700")}>
                        {f.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Leave & Recent Activity */}
          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <FileText className="size-4 text-amber-600" /> Leave &amp; Recent Activity
              </h2>
              <Link to="/my-workspace/leave" className="text-xs font-bold text-indigo-600 hover:underline inline-flex items-center gap-1">
                Leave Portal <ArrowUpRight className="size-3.5" />
              </Link>
            </div>
            {(myLeaves as any[]).length === 0 && (myReports as any[]).length === 0 ? (
              <div className="p-6 rounded-2xl border border-dashed border-slate-200 text-center text-xs text-slate-400">
                No recent leave applications or field reports yet.
              </div>
            ) : (
              <div className="space-y-2 text-xs">
                {(myLeaves as any[]).slice(0, 3).map((lv: any) => (
                  <div key={`lv-${lv.id}`} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                    <div>
                      <div className="font-bold text-slate-900">{lv.subject || "Leave Request"}</div>
                      <div className="text-[11px] text-slate-500">{lv.date_from} → {lv.end_date}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold uppercase">
                      {lv.status_label}
                    </span>
                  </div>
                ))}
                {(myReports as any[]).slice(0, 2).map((rp: any) => (
                  <div key={`rp-${rp.id}`} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate flex items-center gap-1.5">
                        <CheckCircle2 className="size-3.5 text-emerald-600 shrink-0" /> Report: {rp.work_summary}
                      </div>
                      <div className="text-[11px] text-slate-500">{String(rp.submitted_at || "").slice(0, 10)}</div>
                    </div>
                    <span className="text-[10px] font-bold uppercase text-indigo-700">{rp.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
