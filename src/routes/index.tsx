import React, { useState } from "react";
import { createFileRoute, Link, Navigate } from "@tanstack/react-router";
import {
  TrendingUp,
  ShoppingCart,
  DollarSign,
  Activity,
  PieChart as PieIcon,
  BarChart3,
  ArrowUpRight,
  Clock,
  CreditCard,
  Zap,
  Smartphone,
  Banknote,
  Boxes,
  Utensils,
  Receipt,
  UserCheck,
  ShieldCheck,
  Building2,
  PackagePlus,
  RefreshCcw,
  Sparkles,
  Briefcase,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from "recharts";
import { useDashboardStats, useCompany, useUserProfile, useBatchAnalytics } from "@/lib/api-hooks";
import { useMyFieldOverview, useClockIn, useClockOut } from "@/lib/api-field-service";
import { WORKSPACES, getWorkspacePolicy, isServiceBusinessCompany, useWorkspaceStore } from "@/lib/workspaces";
import { ServiceOperationsDashboard } from "@/components/dashboard/ServiceOperationsDashboard";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Executive Overview — Fahari Nexus" },
      { name: "description", content: "Executive operations command center and live enterprise telemetry." },
    ],
  }),
  component: ExecutiveOverviewPage,
});

const MODERN_COLORS = ["#4f46e5", "#10b981", "#f59e0b", "#0284c7", "#8b5cf6", "#ec4899"];

function ExecutiveOverviewPage() {
  const [timeRange, setTimeRange] = useState<"today" | "week" | "month">("month");
  const { data: stats, isLoading: statsLoading, refetch } = useDashboardStats();
  const { data: company } = useCompany();
  const { data: profile } = useUserProfile();
  const isConsultationOrg = Boolean(
    company?.enable_consultation_mode ||
      company?.enable_project_management ||
      company?.enable_teams_dispatch ||
      company?.business_profile === "consultation"
  );
  const { data: myFieldOverview } = useMyFieldOverview(isConsultationOrg);
  const clockIn = useClockIn();
  const clockOut = useClockOut();
  const selectedWorkspace = useWorkspaceStore((s) => s.selectedWorkspace);
  const policy = getWorkspacePolicy(profile, selectedWorkspace, company);
  const { data: batchAnalytics } = useBatchAnalytics();

  if (!policy.isUnrestricted && policy.activeIds[0] === "my-workspace" && isServiceBusinessCompany(company)) {
    return <Navigate to="/my-workspace" />;
  }

  if (isServiceBusinessCompany(company)) {
    return (
      <ServiceOperationsDashboard
        company={company}
        profile={profile}
        policy={policy}
        stats={stats}
        onRefresh={() => refetch()}
      />
    );
  }

  const canViewSalesMetrics =
    policy.isUnrestricted ||
    policy.allowedSections.has("pos") ||
    policy.allowedSections.has("sales") ||
    policy.allowedSections.has("financials") ||
    policy.allowedSections.has("reports");

  const companyName = company?.name || "Landmark Stores";
  const userGreeting = profile?.first_name || profile?.username || "Executive";

  const kpis = [
    {
      label: "Today's Revenue",
      value: `KES ${(stats?.kpis.total_sales || 0).toLocaleString()}`,
      change: `+${stats?.kpis.sales_growth_pct || 0}%`,
      isPositive: (stats?.kpis.sales_growth_pct ?? 0) >= 0,
      icon: DollarSign,
      desc: "Daily net collections",
      wash: "from-indigo-500/10 via-indigo-500/5 to-transparent",
      accent: "text-indigo-600 bg-indigo-50 border-indigo-200",
    },
    {
      label: "Sales Velocity",
      value: `${stats?.recent_sales?.length || 0}`,
      change: "Receipts",
      isPositive: true,
      icon: Zap,
      desc: "Real-time transactions",
      wash: "from-emerald-500/10 via-emerald-500/5 to-transparent",
      accent: "text-emerald-600 bg-emerald-50 border-emerald-200",
    },
    {
      label: "Avg. Ticket Size",
      value: `KES ${(stats?.kpis.avg_sale_value || 0).toLocaleString()}`,
      change: "Basket Avg",
      isPositive: true,
      icon: ShoppingCart,
      desc: "Average spend per receipt",
      wash: "from-sky-500/10 via-sky-500/5 to-transparent",
      accent: "text-sky-600 bg-sky-50 border-sky-200",
    },
    {
      label: "Growth Velocity",
      value: `${stats?.kpis.sales_growth_pct || 0}%`,
      change: "30D Trajectory",
      isPositive: (stats?.kpis.sales_growth_pct ?? 0) >= 0,
      icon: TrendingUp,
      desc: "Compared to previous cycle",
      wash: "from-purple-500/10 via-purple-500/5 to-transparent",
      accent: "text-purple-600 bg-purple-50 border-purple-200",
    },
  ];

  const trendData =
    stats?.trends.daily_sales.map((d) => ({
      name: d.label,
      revenue: Number(d.total) || 0,
    })) || [];

  const categoryData = stats?.trends.category_sales || [];

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 bg-[#f1f5f9] min-h-screen font-sans animate-in fade-in duration-300">
      {/* Executive Welcome & Command Center Header */}
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100 flex items-center gap-1.5">
              <Building2 className="size-3.5" />
              {companyName}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Live Telemetry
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
            Enterprise overview across point of sale, active inventory, kitchen operations, and financial cashflow.
          </p>
        </div>

        {/* Workstation Quick Launchers */}
        <div className="flex items-center gap-2 flex-wrap">
          {(policy.isUnrestricted || policy.allowedSections.has("pos")) && (Boolean(company?.enable_retail_mode) || Boolean(company?.enable_wholesale_mode)) && (
            <Link
              to="/pos"
              className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-2 shadow-2xs transition-colors"
            >
              <ShoppingCart className="size-4" />
              <span>Launch POS</span>
            </Link>
          )}
          {(policy.isUnrestricted || policy.allowedSections.has("restaurant-pro")) && Boolean(company?.enable_restaurant_mode) && (
            <Link
              to="/restaurant"
              className="h-10 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-2 shadow-2xs transition-colors"
            >
              <Utensils className="size-4 text-amber-600" />
              <span>Restaurant / KDS</span>
            </Link>
          )}
          {(policy.isUnrestricted || policy.allowedSections.has("projects")) && Boolean(company?.enable_project_management) && (
            <Link
              to="/projects"
              className="h-10 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-2 shadow-2xs transition-colors"
            >
              <Briefcase className="size-4 text-indigo-600" />
              <span>Projects</span>
            </Link>
          )}
          {(policy.isUnrestricted || policy.allowedSections.has("inventory")) && (Boolean(company?.enable_retail_mode) || Boolean(company?.enable_wholesale_mode) || Boolean(company?.enable_restaurant_mode) || Boolean(company?.enable_bar_mode)) && (
            <Link
              to="/inventory/products"
              className="h-10 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-2 shadow-2xs transition-colors"
            >
              <Boxes className="size-4 text-emerald-600" />
              <span>Inventory</span>
            </Link>
          )}
          {(policy.isUnrestricted || policy.allowedSections.has("financials")) && (
            <Link
              to="/financials"
              className="h-10 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-2 shadow-2xs transition-colors"
            >
              <Receipt className="size-4 text-blue-600" />
              <span>Financials</span>
            </Link>
          )}
          <button
            onClick={() => refetch()}
            className="h-10 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 font-bold text-xs flex items-center justify-center shadow-2xs transition-colors cursor-pointer"
            title="Refresh overview metrics"
          >
            <RefreshCcw className="size-4" />
          </button>
        </div>
      </div>

      {/* Staff-Specific Field & Service Overview (Consultation / Service Provision Mode) */}
      {isConsultationOrg && myFieldOverview && (
        <div className="bg-white border border-indigo-200/80 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                My Service Provision Workspace
              </span>
              <h2 className="text-base font-black text-slate-900 mt-1">
                {myFieldOverview.employee?.name || userGreeting} — Assignments, Clock-In &amp; Facilitations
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
              <Link to="/field-service" className="h-9 px-3.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 flex items-center hover:bg-slate-50">
                Field Dispatch
              </Link>
              <Link to="/field-service/work-plans" className="h-9 px-3.5 rounded-xl border border-indigo-200 bg-indigo-50 text-xs font-bold text-indigo-700 flex items-center hover:bg-indigo-100">
                Work Plans
              </Link>
              <Link to="/field-service/facilitations" className="h-9 px-3.5 rounded-xl border border-emerald-200 bg-emerald-50 text-xs font-bold text-emerald-700 flex items-center hover:bg-emerald-100">
                Facilitations
              </Link>
              <Link to="/consultations" className="h-9 px-3.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 flex items-center hover:bg-slate-50">
                Consultations &amp; Bills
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
                    <span key={t.team_id} className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold text-[11px]">
                      {t.team_name} ({t.role_title})
                    </span>
                  ))
                )}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <p className="text-[10px] font-bold uppercase text-slate-400">My Active Tasks ({(myFieldOverview.tasks || []).length})</p>
              <div className="mt-1.5 space-y-1">
                {(myFieldOverview.tasks || []).slice(0, 3).map((t: any) => (
                  <div key={t.id} className="flex items-center justify-between font-semibold text-slate-800">
                    <span className="truncate">{t.title || t.description}</span>
                    <span className="text-[10px] uppercase text-amber-700 font-bold ml-2">{t.status}</span>
                  </div>
                ))}
                {(myFieldOverview.tasks || []).length === 0 && <span className="text-slate-400">No tasks assigned yet.</span>}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <p className="text-[10px] font-bold uppercase text-slate-400">My Facilitations / Budgets ({(myFieldOverview.facilitations || []).length})</p>
              <div className="mt-1.5 space-y-1">
                {(myFieldOverview.facilitations || []).slice(0, 3).map((f: any) => (
                  <div key={f.id} className="flex items-center justify-between font-semibold text-slate-800">
                    <span className="truncate">{f.budget_type_name} ({f.days_assigned}d)</span>
                    <span className="font-mono font-bold text-emerald-700">KES {Number(f.total_amount).toLocaleString()}</span>
                  </div>
                ))}
                {(myFieldOverview.facilitations || []).length === 0 && <span className="text-slate-400">No facilitation budgets yet.</span>}
              </div>
            </div>
          </div>

          {myFieldOverview.project_overview && (
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200/80">
                  <p className="text-[10px] font-bold uppercase text-indigo-600">Projects Assigned</p>
                  <p className="text-xl font-black text-indigo-900 mt-0.5">
                    {myFieldOverview.project_overview.projects_assigned_count ?? 0}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/80">
                  <p className="text-[10px] font-bold uppercase text-emerald-600">Projects Completed</p>
                  <p className="text-xl font-black text-emerald-900 mt-0.5">
                    {myFieldOverview.project_overview.projects_completed_count ?? 0}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200/80">
                  <p className="text-[10px] font-bold uppercase text-amber-700">Budgets Facilitated</p>
                  <p className="text-lg font-black text-amber-900 mt-0.5 tabular-nums">
                    KES {Number(myFieldOverview.project_overview.budgets_facilitated_total || 0).toLocaleString()}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-teal-50/70 border border-teal-200/80">
                  <p className="text-[10px] font-bold uppercase text-teal-700">Approved / Disbursed</p>
                  <p className="text-lg font-black text-teal-900 mt-0.5 tabular-nums">
                    KES {Number(myFieldOverview.project_overview.budgets_approved_total || 0).toLocaleString()}
                  </p>
                </div>
              </div>

              {(myFieldOverview.work_plans || []).length > 0 && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase text-slate-500">
                      Recent Work Plans ({myFieldOverview.work_plans.length})
                    </span>
                    <Link to="/field-service/work-plans" className="text-[11px] font-bold text-indigo-600 hover:underline">
                      Manage Work Plans →
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {myFieldOverview.work_plans.slice(0, 3).map((wp: any) => (
                      <div key={wp.id} className="p-2.5 rounded-lg bg-white border border-slate-200 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-bold text-slate-800 truncate">{wp.title}</div>
                          <div className="text-[10px] text-slate-400 truncate">{wp.project_name}</div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[9px] font-bold uppercase shrink-0">
                          {wp.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {(myFieldOverview.project_overview.assigned_projects || []).length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                  {myFieldOverview.project_overview.assigned_projects.map((p: any) => (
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
                          <span>Milestones {p.milestone_progress?.completed || 0}/{p.milestone_progress?.total || 0}</span>
                          <span className="font-bold">{p.milestone_progress?.percent || 0}%</span>
                        </div>
                        <div className="h-1.5 bg-slate-200 rounded-full overflow-hidden">
                          <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${p.milestone_progress?.percent || 0}%` }} />
                        </div>
                      </div>
                      <div className="flex items-center gap-2 pt-1">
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
              )}
            </div>
          )}
        </div>
      )}

      {/* Inventory Low-Stock & Batch Expiry Alert Banner (Inventory Manager & Admin) */}
      {policy.receivesInventoryAlerts && (Boolean(company?.enable_retail_mode) || Boolean(company?.enable_wholesale_mode) || Boolean(company?.enable_restaurant_mode) || Boolean(company?.enable_bar_mode)) && (batchAnalytics?.summary?.total_alerts || 0) > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <Boxes className="size-5" />
            </div>
            <div>
              <h3 className="text-xs font-black text-amber-900 uppercase tracking-wider">
                Inventory &amp; Batch Alerts ({batchAnalytics.summary.total_alerts} Active)
              </h3>
              <p className="text-xs text-amber-800 mt-0.5">
                {batchAnalytics.alerts?.[0]?.message || "Items require attention for low stock or upcoming batch expiry."}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/inventory/batches"
              className="px-3 py-1.5 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 transition-colors"
            >
              Review Batches
            </Link>
            <Link
              to="/inventory/products"
              className="px-3 py-1.5 rounded-xl bg-white border border-amber-300 text-amber-900 text-xs font-bold hover:bg-amber-100 transition-colors"
            >
              Low Stock Items
            </Link>
          </div>
        </div>
      )}

      {/* Active Role Workspaces Strip */}
      {!policy.isUnrestricted && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {policy.activeIds.map((wsId) => {
            const ws = WORKSPACES[wsId];
            return (
              <Link
                key={wsId}
                to={ws.defaultRoute as any}
                className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs hover:shadow-md hover:border-indigo-300 transition-all flex items-start justify-between gap-3 group"
              >
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                    Active Workspace
                  </span>
                  <h3 className="text-base font-black text-slate-900 mt-2 group-hover:text-indigo-600 transition-colors">
                    {ws.label}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">{ws.description}</p>
                </div>
                <ArrowUpRight className="size-4 text-slate-400 group-hover:text-indigo-600 shrink-0 mt-1" />
              </Link>
            );
          })}
        </div>
      )}

      {canViewSalesMetrics && (
      <>
      {/* 4 Aurora Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className={cn(
              "relative overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/90 bg-white p-5 shadow-2xs hover:shadow-lg transition-all flex flex-col justify-between min-h-[145px]"
            )}
          >
            <div className={cn("absolute inset-0 bg-gradient-to-br opacity-50 pointer-events-none", kpi.wash)} />

            <div className="relative z-10 flex items-start justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {kpi.label}
              </span>
              <span
                className={cn(
                  "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border",
                  kpi.accent
                )}
              >
                {kpi.change}
              </span>
            </div>

            <div className="relative z-10 mt-3">
              <div className="text-2xl font-black text-slate-900 tabular-nums tracking-tight">
                {kpi.value}
              </div>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">{kpi.desc}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row 1: Main Revenue Curve & Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Revenue Trajectory */}
        <div className="lg:col-span-2 bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Activity className="size-4 text-indigo-600" />
                Revenue Performance Curve
              </h3>
              <p className="text-xs text-slate-400 font-medium mt-0.5">
                Gross sales volume and revenue trajectory over the active period
              </p>
            </div>
            <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200/80">
              {(["today", "week", "month"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTimeRange(t)}
                  className={cn(
                    "px-2.5 py-0.5 rounded-lg text-xs font-bold capitalize transition-all cursor-pointer",
                    timeRange === t ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-800"
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="h-[320px] w-full">
            {statsLoading ? (
              <div className="w-full h-full flex items-center justify-center animate-pulse bg-slate-50 rounded-2xl">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600" />
              </div>
            ) : trendData.length === 0 ? (
              <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 text-xs">
                <Activity className="size-8 opacity-20 mb-2" />
                <span>No revenue trajectory points available yet</span>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "#64748b", fontWeight: 600 }}
                    dy={8}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: "#64748b", fontWeight: 600 }}
                    tickFormatter={(val) => (val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val)}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      border: "none",
                      borderRadius: "14px",
                      color: "#fff",
                      fontSize: "12px",
                      boxShadow: "0 10px 25px -5px rgba(0, 0, 0, 0.3)",
                    }}
                    formatter={(val: any) => [`KES ${Number(val).toLocaleString()}`, "Revenue"]}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#4f46e5"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#salesGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Category Share Donut */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs flex flex-col justify-between">
          <div>
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <PieIcon className="size-4 text-emerald-600" />
              Category Mix
            </h3>
            <p className="text-xs text-slate-400 font-medium mt-0.5">
              Product category revenue contribution
            </p>
          </div>

          <div className="h-[260px] w-full my-auto">
            {statsLoading ? (
              <div className="w-full h-full flex items-center justify-center animate-pulse bg-slate-50 rounded-2xl" />
            ) : categoryData.length === 0 ? (
              <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 text-xs">
                <PieIcon className="size-8 opacity-20 mb-2" />
                <span>No category distribution data</span>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    innerRadius={65}
                    outerRadius={88}
                    paddingAngle={5}
                    dataKey="value"
                    nameKey="name"
                  >
                    {categoryData.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={MODERN_COLORS[index % MODERN_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      border: "none",
                      borderRadius: "12px",
                      color: "#fff",
                      fontSize: "12px",
                    }}
                    formatter={(val: any) => [`KES ${Number(val).toLocaleString()}`, "Share"]}
                  />
                  <Legend
                    verticalAlign="bottom"
                    iconType="circle"
                    formatter={(val) => <span className="text-xs font-semibold text-slate-600">{val}</span>}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Row 2: Recent Sales Stream & Fast Module Navigation */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Transactions Feed */}
        <div className="lg:col-span-2 bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xs flex flex-col">
          <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="size-2 rounded-full bg-emerald-500 animate-pulse" />
              <h3 className="font-bold text-sm text-slate-900">Recent Transactions</h3>
            </div>
            <Link
              to="/sales"
              className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
            >
              <span>View Full Ledger</span>
              <ArrowUpRight className="size-3" />
            </Link>
          </div>

          <div className="p-0 flex-1 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400 font-black uppercase tracking-wider text-[10px]">
                  <th className="py-3 px-6">Receipt #</th>
                  <th className="py-3 px-6">Customer / Note</th>
                  <th className="py-3 px-6">Payment Method</th>
                  <th className="py-3 px-6 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stats?.recent_sales?.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-slate-400 font-medium">
                      No sales transactions recorded yet for this tenant.
                    </td>
                  </tr>
                ) : (
                  stats?.recent_sales?.slice(0, 6).map((sale: any) => (
                    <tr key={sale.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-3 px-6 font-bold text-indigo-600 flex items-center gap-2">
                        <Receipt className="size-3.5 text-slate-400" />
                        {sale.sale_number || `REC-${sale.id}`}
                      </td>
                      <td className="py-3 px-6 text-slate-700 font-medium">
                        {sale.customer_name || "Walk-in Customer"}
                      </td>
                      <td className="py-3 px-6">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border",
                            sale.payment_method?.toLowerCase() === "mpesa"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-slate-50 text-slate-700 border-slate-200"
                          )}
                        >
                          {sale.payment_method?.toLowerCase() === "mpesa" ? (
                            <Smartphone className="size-3" />
                          ) : (
                            <Banknote className="size-3" />
                          )}
                          {sale.payment_method || "Cash"}
                        </span>
                      </td>
                      <td className="py-3 px-6 text-right font-black tabular-nums text-slate-900">
                        KES {Number(sale.total || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Operational Modules Fast Launch Pad */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs flex flex-col justify-between">
          <div>
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Sparkles className="size-4 text-indigo-600" />
              Operations Center
            </h3>
            <p className="text-xs text-slate-400 font-medium mt-0.5">
              Direct access to key enterprise modules
            </p>

            <div className="grid grid-cols-1 gap-2.5 mt-4">
              {(Boolean(company?.enable_retail_mode) || Boolean(company?.enable_wholesale_mode) || Boolean(company?.enable_restaurant_mode) || Boolean(company?.enable_bar_mode)) && (
                <Link
                  to="/inventory/transfers"
                  className="p-3 rounded-2xl border border-slate-100 bg-slate-50/60 hover:bg-slate-100/80 transition-colors flex items-center justify-between group"
                >
                  <div className="flex items-center gap-3">
                    <div className="size-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100">
                      <Boxes className="size-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-800">Stock Transfers</div>
                      <div className="text-[11px] text-slate-400">Inter-branch shipments</div>
                    </div>
                  </div>
                  <ArrowUpRight className="size-4 text-slate-400 group-hover:text-slate-700 transition-colors" />
                </Link>
              )}

              {(company?.enable_retail_mode !== false || company?.enable_wholesale_mode || company?.enable_restaurant_mode || company?.enable_bar_mode || company?.enable_accommodation_module || company?.enable_consultation_mode) && (
                <Link
                  to="/sales/mpesa"
                  className="p-3 rounded-2xl border border-slate-100 bg-slate-50/60 hover:bg-slate-100/80 transition-colors flex items-center justify-between group"
                >
                  <div className="flex items-center gap-3">
                    <div className="size-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
                      <Smartphone className="size-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-800">M-Pesa Reconciliation</div>
                      <div className="text-[11px] text-slate-400">C2B & STK push ledger</div>
                    </div>
                  </div>
                  <ArrowUpRight className="size-4 text-slate-400 group-hover:text-slate-700 transition-colors" />
                </Link>
              )}

              {Boolean(company?.enable_project_management) && (
                <Link
                  to="/projects"
                  className="p-3 rounded-2xl border border-slate-100 bg-slate-50/60 hover:bg-slate-100/80 transition-colors flex items-center justify-between group"
                >
                  <div className="flex items-center gap-3">
                    <div className="size-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100">
                      <Briefcase className="size-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-800">Project Management</div>
                      <div className="text-[11px] text-slate-400">Milestones, onboarding &amp; POs</div>
                    </div>
                  </div>
                  <ArrowUpRight className="size-4 text-slate-400 group-hover:text-slate-700 transition-colors" />
                </Link>
              )}

              <Link
                to="/financials/profit-and-loss"
                className="p-3 rounded-2xl border border-slate-100 bg-slate-50/60 hover:bg-slate-100/80 transition-colors flex items-center justify-between group"
              >
                <div className="flex items-center gap-3">
                  <div className="size-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center border border-purple-100">
                    <TrendingUp className="size-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-800">Profit & Loss Report</div>
                    <div className="text-[11px] text-slate-400">YTD Revenue vs Expenditure</div>
                  </div>
                </div>
                <ArrowUpRight className="size-4 text-slate-400 group-hover:text-slate-700 transition-colors" />
              </Link>

              <Link
                to="/settings/users"
                className="p-3 rounded-2xl border border-slate-100 bg-slate-50/60 hover:bg-slate-100/80 transition-colors flex items-center justify-between group"
              >
                <div className="flex items-center gap-3">
                  <div className="size-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100">
                    <UserCheck className="size-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-800">Staff & Roles Access</div>
                    <div className="text-[11px] text-slate-400">Security & privileges matrix</div>
                  </div>
                </div>
                <ArrowUpRight className="size-4 text-slate-400 group-hover:text-slate-700 transition-colors" />
              </Link>
            </div>
          </div>
        </div>
      </div>
      </>
      )}
    </div>
  );
}
