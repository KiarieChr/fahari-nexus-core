import React from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  ClipboardList,
  DollarSign,
  FolderKanban,
  Receipt,
  RefreshCcw,
  Users,
  Wallet,
  Wrench,
  AlertTriangle,
  ArrowUpRight,
  CalendarClock,
  FileText,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { api } from "@/lib/api";
import {
  useProjects,
  useServiceTasks,
  useTaskFacilitations,
  useServiceTeams,
  useMyFieldOverview,
  useClockIn,
  useClockOut,
} from "@/lib/api-field-service";
import type { MergedWorkspacePolicy } from "@/lib/workspaces";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface ServiceOperationsDashboardProps {
  company: any;
  profile: any;
  policy: MergedWorkspacePolicy;
  stats: any;
  onRefresh: () => void;
}

export function ServiceOperationsDashboard({
  company,
  profile,
  policy,
  stats,
  onRefresh,
}: ServiceOperationsDashboardProps) {
  const companyName = company?.name || "Service Organization";
  const userGreeting = profile?.first_name || profile?.username || "Team Member";

  const canManageProjects =
    policy.isUnrestricted || policy.allowedSections.has("projects");
  const canManageField =
    policy.isUnrestricted || policy.allowedSections.has("field-service");
  const canViewFinancials =
    policy.isUnrestricted ||
    policy.allowedSections.has("financials") ||
    policy.allowedSections.has("reports") ||
    policy.allowedSections.has("sales");

  const { data: myFieldOverview, isLoading: myOverviewLoading } = useMyFieldOverview(true);
  const { data: projects = [], isLoading: projectsLoading, refetch: refetchProjects } = useProjects();
  const { data: tasks = [], isLoading: tasksLoading } = useServiceTasks();
  const { data: facilitations = [], isLoading: facLoading } = useTaskFacilitations();
  const { data: teams = [], isLoading: teamsLoading } = useServiceTeams();
  const { data: workPlans = [] } = useQuery<any[]>({
    queryKey: ["field-service", "work-plans", "dashboard"],
    queryFn: async () => {
      const res = await api.get<any>("/api/v1/field-service/work-plans/");
      const data = res?.data ?? res;
      return Array.isArray(data) ? data : data?.results || [];
    },
    enabled: canManageField || canManageProjects,
  });

  const clockIn = useClockIn();
  const clockOut = useClockOut();

  const projectList: any[] = Array.isArray(projects) ? projects : (projects as any)?.results || [];
  const taskList: any[] = Array.isArray(tasks) ? tasks : (tasks as any)?.results || [];
  const facList: any[] = Array.isArray(facilitations) ? facilitations : (facilitations as any)?.results || [];
  const teamList: any[] = Array.isArray(teams) ? teams : (teams as any)?.results || [];
  const workPlanList: any[] = Array.isArray(workPlans) ? workPlans : [];

  const activeProjects = projectList.filter((p) =>
    ["onboarding", "pending", "in_progress"].includes(String(p.status || "").toLowerCase())
  );
  const completedProjects = projectList.filter((p) =>
    ["completed", "dispatched"].includes(String(p.status || "").toLowerCase())
  );
  const attentionProjects = projectList.filter((p) => {
    const st = String(p.status || "").toLowerCase();
    if (st === "on_hold") return true;
    if (p.end_date && !["completed", "dispatched"].includes(st)) {
      return new Date(p.end_date) < new Date();
    }
    return false;
  });

  const openTasks = taskList.filter(
    (t) => !["completed", "verified"].includes(String(t.status || "").toLowerCase())
  );
  const escalatedTasks = taskList.filter(
    (t) => String(t.status || "").toLowerCase() === "escalated"
  );

  const pendingWorkPlans = workPlanList.filter(
    (w) => String(w.status || "").toLowerCase() === "submitted"
  );
  const pendingFacilitations = facList.filter(
    (f) => String(f.status || "") === "Pending"
  );
  const approvedAwaitingDisbursement = facList.filter(
    (f) => String(f.status || "") === "Approved"
  );
  const pendingFacTotal = pendingFacilitations.reduce(
    (sum, f) => sum + Number(f.total_amount || 0),
    0
  );
  const awaitingDisbursementTotal = approvedAwaitingDisbursement.reduce(
    (sum, f) => sum + Number(f.total_amount || 0),
    0
  );

  const trendData =
    stats?.trends?.daily_sales?.map((d: any) => ({
      name: d.label,
      revenue: Number(d.total) || 0,
    })) || [];

  const handleRefreshAll = () => {
    onRefresh();
    refetchProjects();
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 bg-[#f1f5f9] min-h-screen font-sans animate-in fade-in duration-300">
      {/* Service Operations Header */}
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100 flex items-center gap-1.5">
              <Building2 className="size-3.5" />
              {companyName}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-sky-50 text-sky-700 border border-sky-200">
              <Wrench className="size-3" /> Service &amp; Project Operations
            </span>
            {company?.tax_id && (
              <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                KRA PIN: {company.tax_id}
              </span>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-2">
            Welcome back, {userGreeting}
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-1">
            Operations command center across active projects, field dispatch, work plans, facilitations, and client billing.
          </p>
        </div>

        {/* Service Quick Launchers */}
        <div className="flex items-center gap-2 flex-wrap">
          {Boolean(company?.enable_project_management) && canManageProjects && (
            <Link
              to="/projects"
              className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-2 shadow-2xs transition-colors"
            >
              <FolderKanban className="size-4" />
              <span>Projects</span>
            </Link>
          )}
          {Boolean(company?.enable_teams_dispatch) && canManageField && (
            <>
              <Link
                to="/field-service"
                className="h-10 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-2 shadow-2xs transition-colors"
              >
                <Users className="size-4 text-sky-600" />
                <span>Teams &amp; Dispatch</span>
              </Link>
              <Link
                to="/field-service/work-plans"
                className="h-10 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-2 shadow-2xs transition-colors"
              >
                <ClipboardList className="size-4 text-indigo-600" />
                <span>Work Plans</span>
              </Link>
              <Link
                to="/field-service/facilitations"
                className="h-10 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-2 shadow-2xs transition-colors"
              >
                <Wallet className="size-4 text-emerald-600" />
                <span>Facilitations</span>
              </Link>
            </>
          )}
          {canViewFinancials && (
            <Link
              to="/sales/invoices"
              className="h-10 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-2 shadow-2xs transition-colors"
            >
              <Receipt className="size-4 text-blue-600" />
              <span>Invoices</span>
            </Link>
          )}
          <button
            type="button"
            onClick={handleRefreshAll}
            className="h-10 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 font-bold text-xs flex items-center justify-center shadow-2xs transition-colors cursor-pointer"
            title="Refresh service telemetry"
          >
            <RefreshCcw className="size-4" />
          </button>
        </div>
      </div>

      {/* Operations KPI Strip (Real Backend Counts) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs flex flex-col justify-between min-h-[136px]">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Active Projects
            </span>
            <span className="size-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Briefcase className="size-4" />
            </span>
          </div>
          {projectsLoading ? (
            <Skeleton className="h-8 w-24 mt-3" />
          ) : (
            <div className="mt-3">
              <div className="text-2xl font-black text-slate-900 tabular-nums">
                {activeProjects.length}
                <span className="text-xs font-bold text-slate-400 ml-1.5">
                  / {projectList.length} total
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {completedProjects.length} completed • {attentionProjects.length} need attention
              </p>
            </div>
          )}
        </div>

        <div className="rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs flex flex-col justify-between min-h-[136px]">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Field Tasks &amp; Teams
            </span>
            <span className="size-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <Wrench className="size-4" />
            </span>
          </div>
          {tasksLoading || teamsLoading ? (
            <Skeleton className="h-8 w-24 mt-3" />
          ) : (
            <div className="mt-3">
              <div className="text-2xl font-black text-slate-900 tabular-nums">
                {openTasks.length}
                <span className="text-xs font-bold text-slate-400 ml-1.5">open tasks</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {teamList.length} active teams • {escalatedTasks.length} escalated
              </p>
            </div>
          )}
        </div>

        <div className="rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs flex flex-col justify-between min-h-[136px]">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Approval Queue
            </span>
            <span className="size-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <CalendarClock className="size-4" />
            </span>
          </div>
          {facLoading ? (
            <Skeleton className="h-8 w-28 mt-3" />
          ) : (
            <div className="mt-3">
              <div className="text-2xl font-black text-slate-900 tabular-nums">
                {pendingWorkPlans.length + pendingFacilitations.length}
                <span className="text-xs font-bold text-slate-400 ml-1.5">pending</span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {pendingWorkPlans.length} work plans • {pendingFacilitations.length} facilitations (KES{" "}
                {pendingFacTotal.toLocaleString()})
              </p>
            </div>
          )}
        </div>

        <div className="rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs flex flex-col justify-between min-h-[136px]">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Ready for Disbursement
            </span>
            <span className="size-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <DollarSign className="size-4" />
            </span>
          </div>
          {facLoading ? (
            <Skeleton className="h-8 w-28 mt-3" />
          ) : (
            <div className="mt-3">
              <div className="text-2xl font-black text-slate-900 tabular-nums">
                KES {awaitingDisbursementTotal.toLocaleString()}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {approvedAwaitingDisbursement.length} approved facilitation requests
              </p>
            </div>
          )}
        </div>
      </div>

      {/* My Service Provision Workspace (Employee / Team Lead / Technician) */}
      {myOverviewLoading ? (
        <div className="bg-white border border-slate-200 rounded-2xl sm:rounded-3xl p-6 space-y-4">
          <Skeleton className="h-6 w-64" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
            <Skeleton className="h-24 w-full rounded-2xl" />
          </div>
        </div>
      ) : myFieldOverview ? (
        <div className="bg-white border border-indigo-200/80 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                My Service Provision Workspace
              </span>
              <h2 className="text-base font-black text-slate-900 mt-1">
                {myFieldOverview.employee?.name || userGreeting} — Assignments, Attendance &amp; Facilitations
              </h2>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {myFieldOverview.attendance_today?.is_clocked_in ? (
                <button
                  type="button"
                  onClick={() => clockOut.mutate("Overview Clock-Out")}
                  className="h-9 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                >
                  Clock Out (In @ {myFieldOverview.attendance_today.clock_in_time})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => clockIn.mutate("Field Overview Check-In")}
                  className="h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                >
                  Clock In Now
                </button>
              )}
              <Link
                to="/field-service/work-plans"
                className="h-9 px-3.5 rounded-xl border border-indigo-200 bg-indigo-50 text-xs font-bold text-indigo-700 flex items-center hover:bg-indigo-100"
              >
                My Work Plans
              </Link>
              <Link
                to="/field-service/facilitations"
                className="h-9 px-3.5 rounded-xl border border-emerald-200 bg-emerald-50 text-xs font-bold text-emerald-700 flex items-center hover:bg-emerald-100"
              >
                My Facilitations
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <p className="text-[10px] font-bold uppercase text-slate-400">My Teams</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {(myFieldOverview.teams || []).length === 0 ? (
                  <span className="text-slate-400">No team assigned</span>
                ) : (
                  myFieldOverview.teams.map((t: any) => (
                    <Badge key={t.team_id} variant="secondary" className="bg-indigo-50 text-indigo-700 border-indigo-200">
                      {t.team_name} ({t.role_title})
                    </Badge>
                  ))
                )}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <p className="text-[10px] font-bold uppercase text-slate-400">
                My Active Tasks ({(myFieldOverview.tasks || []).length})
              </p>
              <div className="mt-1.5 space-y-1">
                {(myFieldOverview.tasks || []).slice(0, 3).map((t: any) => (
                  <div key={t.id} className="flex items-center justify-between font-semibold text-slate-800">
                    <span className="truncate">{t.title || t.description}</span>
                    <span className="text-[10px] uppercase text-amber-700 font-bold ml-2">{t.status}</span>
                  </div>
                ))}
                {(myFieldOverview.tasks || []).length === 0 && (
                  <span className="text-slate-400">No tasks assigned yet.</span>
                )}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <p className="text-[10px] font-bold uppercase text-slate-400">
                My Facilitations ({(myFieldOverview.facilitations || []).length})
              </p>
              <div className="mt-1.5 space-y-1">
                {(myFieldOverview.facilitations || []).slice(0, 3).map((f: any) => (
                  <div key={f.id} className="flex items-center justify-between font-semibold text-slate-800">
                    <span className="truncate">
                      {f.budget_type_name} ({f.days_assigned}d)
                    </span>
                    <span className="font-mono font-bold text-emerald-700">
                      KES {Number(f.total_amount).toLocaleString()}
                    </span>
                  </div>
                ))}
                {(myFieldOverview.facilitations || []).length === 0 && (
                  <span className="text-slate-400">No facilitation budgets yet.</span>
                )}
              </div>
            </div>
          </div>

          {myFieldOverview.project_overview && (
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                {(myFieldOverview.project_overview.assigned_projects || []).map((p: any) => (
                  <div key={p.id} className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-slate-900">{p.name}</div>
                        {p.client_name && <div className="text-[11px] text-slate-500">{p.client_name}</div>}
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold uppercase">
                        {String(p.status || "").replace("_", " ")}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] text-slate-500">
                        <span>
                          Milestones {p.milestone_progress?.completed || 0}/{p.milestone_progress?.total || 0}
                        </span>
                        <span className="font-bold">{p.milestone_progress?.percent || 0}%</span>
                      </div>
                      <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-600 rounded-full"
                          style={{ width: `${p.milestone_progress?.percent || 0}%` }}
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-3 pt-1">
                      <Link
                        to="/projects/$projectId"
                        params={{ projectId: p.slug || String(p.id) }}
                        className="text-[11px] font-bold text-indigo-600 hover:underline"
                      >
                        Workspace →
                      </Link>
                      <Link
                        to="/projects/$projectId/updates"
                        params={{ projectId: p.slug || String(p.id) }}
                        className="text-[11px] font-bold text-teal-700 hover:underline"
                      >
                        Post Update / OCR →
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : null}

      {/* Two-Column Operations Grid: Active Projects Portfolio & Action Queues */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Active Projects List */}
        <div className="lg:col-span-2 bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <FolderKanban className="size-4 text-indigo-600" />
                Active Projects &amp; Delivery Health
              </h3>
              <p className="text-xs text-slate-400 font-medium mt-0.5">
                Live milestone completion across ongoing client engagements
              </p>
            </div>
            <Link
              to="/projects"
              className="text-xs font-bold text-indigo-600 hover:underline flex items-center gap-1"
            >
              View Portfolio <ArrowUpRight className="size-3.5" />
            </Link>
          </div>

          {projectsLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-14 w-full rounded-xl" />
              <Skeleton className="h-14 w-full rounded-xl" />
              <Skeleton className="h-14 w-full rounded-xl" />
            </div>
          ) : activeProjects.length === 0 ? (
            <div className="py-10 text-center border border-dashed border-slate-200 rounded-2xl text-xs text-slate-400">
              No active projects in progress. Create one from Project Management or convert a Customer LPO.
            </div>
          ) : (
            <div className="space-y-3">
              {activeProjects.slice(0, 6).map((p: any) => {
                const pct = Number(p.milestone_progress?.percent ?? p.percent_completion ?? 0);
                const isOverdue = Boolean(
                  p.end_date && new Date(p.end_date) < new Date()
                );
                return (
                  <Link
                    key={p.id}
                    to="/projects/$projectId"
                    params={{ projectId: p.slug || String(p.id) }}
                    className="block p-3.5 rounded-2xl border border-slate-200/80 hover:border-indigo-300 hover:bg-indigo-50/20 transition-all"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-slate-900 truncate">{p.name}</span>
                          {isOverdue && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                              <AlertTriangle className="size-3" /> Overdue
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                          {p.client_name || p.customer_name || "Internal / Unlinked Client"} •{" "}
                          {p.project_manager_name || "Unassigned PM"}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                          {String(p.status || "").replace("_", " ")}
                        </span>
                        <div className="text-[11px] font-bold text-slate-600 mt-1 tabular-nums">
                          {pct}%
                        </div>
                      </div>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden mt-2.5">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all",
                          isOverdue ? "bg-rose-500" : "bg-indigo-600"
                        )}
                        style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Pending Operational Approvals */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs space-y-4">
          <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
            <FileText className="size-4 text-amber-600" />
            Pending Operational Reviews
          </h3>
          <div className="space-y-2.5 text-xs">
            <Link
              to="/field-service/work-plans"
              className="flex items-center justify-between p-3 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-slate-50 transition-colors"
            >
              <div>
                <div className="font-bold text-slate-900">Work Plans Awaiting Review</div>
                <div className="text-[11px] text-slate-500">Submitted execution schedules</div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 font-black tabular-nums">
                {pendingWorkPlans.length}
              </span>
            </Link>

            <Link
              to="/field-service/facilitations"
              className="flex items-center justify-between p-3 rounded-xl border border-slate-200 hover:border-amber-300 hover:bg-slate-50 transition-colors"
            >
              <div>
                <div className="font-bold text-slate-900">Facilitation Approvals</div>
                <div className="text-[11px] text-slate-500">
                  KES {pendingFacTotal.toLocaleString()} requested
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 font-black tabular-nums">
                {pendingFacilitations.length}
              </span>
            </Link>

            <Link
              to="/field-service/facilitations"
              className="flex items-center justify-between p-3 rounded-xl border border-slate-200 hover:border-emerald-300 hover:bg-slate-50 transition-colors"
            >
              <div>
                <div className="font-bold text-slate-900">Approved &amp; Unpaid</div>
                <div className="text-[11px] text-slate-500">
                  KES {awaitingDisbursementTotal.toLocaleString()} ready
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 font-black tabular-nums">
                {approvedAwaitingDisbursement.length}
              </span>
            </Link>
          </div>

          {canViewFinancials && trendData.length > 0 && (
            <div className="pt-3 border-t border-slate-100">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                Invoiced &amp; Collected Trend
              </p>
              <div className="h-36 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData}>
                    <defs>
                      <linearGradient id="svcRevGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#94a3b8" }} />
                    <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} width={42} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="revenue"
                      stroke="#4f46e5"
                      strokeWidth={2}
                      fill="url(#svcRevGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
