import React, { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Users,
  Clock,
  CalendarOff,
  Coins,
  MapPin,
  Briefcase,
  Smartphone,
  ArrowRight,
  Building2,
  TrendingUp,
  Loader2,
  UserPlus,
} from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/hr/")({
  head: () => ({
    meta: [{ title: "HR Analytics & Workforce Overview — Fahari Nexus" }],
  }),
  component: HROverviewDashboard,
});

function HROverviewDashboard() {
  const [locationFilter, setLocationFilter] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["hr-analytics", locationFilter],
    queryFn: async () => {
      const params = locationFilter ? `?location=${encodeURIComponent(locationFilter)}` : "";
      const { data } = await api.get(`/api/v1/hr/employees/analytics/${params}`);
      return data;
    },
  });

  const summary = data?.summary || {};
  const byType: any[] = data?.by_employment_type || [];
  const byDept: any[] = data?.by_department || [];
  const byLoc: any[] = data?.by_location || [];
  const trend: any[] = data?.monthly_labour_trend || [];
  const pendingLeaves: any[] = data?.pending_leaves_list || [];
  const pendingCasuals: any[] = data?.pending_casuals_list || [];

  const maxTrend = Math.max(
    1,
    ...trend.map((t) => Number(t.payroll_total || 0) + Number(t.casual_total || 0))
  );
  const maxType = Math.max(1, ...byType.map((t) => Number(t.count || 0)));

  return (
    <div className="min-h-screen bg-[#f8fafc] p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200">
            <Users className="size-3" /> Human Resources • Workforce Analytics
          </span>
          <h1 className="text-2xl font-black text-slate-900 mt-2">HR &amp; Casuals Overview</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time headcount, site/place deployment, attendance, leave queues, and payroll + casual B2C spend.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white text-slate-700"
          >
            <option value="">All Sites / Places</option>
            {byLoc
              .filter((l) => l.location && l.location !== "Unassigned Site")
              .map((l) => (
                <option key={l.location} value={l.location}>
                  {l.location}
                </option>
              ))}
          </select>
          <Link
            to="/hr/employees"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <UserPlus className="size-3.5" /> Employees
          </Link>
          <Link
            to="/hr/casuals"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 shadow-sm"
          >
            <Smartphone className="size-3.5" /> Casuals &amp; B2C
          </Link>
        </div>
      </div>

      {isLoading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-16 text-center text-slate-400">
          <Loader2 className="size-6 animate-spin mx-auto mb-2" />
          Loading HR analytics...
        </div>
      ) : (
        <>
          {/* KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase text-slate-400">Active Workforce</span>
                <div className="size-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Users className="size-4" />
                </div>
              </div>
              <div className="text-2xl font-black text-slate-900 mt-2">{summary.total_active ?? 0}</div>
              <div className="text-xs text-slate-500 mt-1">
                <span className="font-bold text-slate-700">{summary.permanent_count ?? 0}</span> Staff •{" "}
                <span className="font-bold text-emerald-700">{summary.casual_count ?? 0}</span> Casuals •{" "}
                <span className="text-blue-600">+{summary.new_hires_30d ?? 0}</span> (30d)
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase text-slate-400">Attendance Today</span>
                <div className="size-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <Clock className="size-4" />
                </div>
              </div>
              <div className="text-2xl font-black text-slate-900 mt-2">
                {summary.attendance_rate ?? 0}%
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {summary.clocked_in_today ?? 0} currently clocked in • {summary.attendance_today ?? 0} logged today
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase text-slate-400">Leave &amp; Absence</span>
                <div className="size-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                  <CalendarOff className="size-4" />
                </div>
              </div>
              <div className="text-2xl font-black text-slate-900 mt-2">{summary.pending_leaves ?? 0} Pending</div>
              <div className="text-xs text-slate-500 mt-1">
                {summary.on_leave_today ?? 0} employee(s) on approved leave today
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase text-slate-400">Labour &amp; Casual Spend</span>
                <div className="size-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Coins className="size-4" />
                </div>
              </div>
              <div className="text-2xl font-black text-slate-900 mt-2">
                KES {Number((summary.latest_payroll_total || 0) + (summary.casual_paid_total || 0)).toLocaleString()}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                Payroll ({summary.latest_payroll_period || "N/A"}): KES{" "}
                {Number(summary.latest_payroll_total || 0).toLocaleString()} • Casuals Paid: KES{" "}
                {Number(summary.casual_paid_total || 0).toLocaleString()}
              </div>
            </div>
          </div>

          {/* Middle Grid: Workforce by Place/Site + 6-Month Spend Trend */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Workforce & Casuals by Place / Site */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <MapPin className="size-4 text-blue-600" /> Workforce &amp; Casuals by Place / Site
                  </h2>
                  <p className="text-xs text-slate-500">
                    Headcount and approved/paid casual wages grouped by assigned site or branch.
                  </p>
                </div>
              </div>
              {byLoc.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  No site/location data recorded yet. Assign a Work Location on Employees or Casual Schedules.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-[11px] font-bold uppercase text-slate-400">
                        <th className="py-2 pr-3">Place / Site</th>
                        <th className="py-2 px-3 text-right">Staff</th>
                        <th className="py-2 px-3 text-right">Casuals</th>
                        <th className="py-2 px-3 text-right">Total</th>
                        <th className="py-2 pl-3 text-right">Casual Spend (KES)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {byLoc.map((row) => (
                        <tr key={row.location} className="hover:bg-slate-50/70">
                          <td className="py-2.5 pr-3 font-bold text-slate-800">{row.location}</td>
                          <td className="py-2.5 px-3 text-right text-slate-600">{row.permanent}</td>
                          <td className="py-2.5 px-3 text-right font-semibold text-emerald-700">{row.casual}</td>
                          <td className="py-2.5 px-3 text-right font-bold text-slate-900">{row.total}</td>
                          <td className="py-2.5 pl-3 text-right font-bold text-slate-900">
                            {Number(row.casual_spend || 0).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* 6-Month Labour Spend Trend */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-4">
              <div>
                <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <TrendingUp className="size-4 text-emerald-600" /> 6-Month Labour Spend Trend
                </h2>
                <p className="text-xs text-slate-500">Monthly regular payroll vs casual M-Pesa payouts.</p>
              </div>
              <div className="space-y-3">
                {trend.map((m) => {
                  const total = Number(m.payroll_total || 0) + Number(m.casual_total || 0);
                  const payrollPct = Math.round((Number(m.payroll_total || 0) / maxTrend) * 100);
                  const casualPct = Math.round((Number(m.casual_total || 0) / maxTrend) * 100);
                  return (
                    <div key={m.month} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-700">{m.label}</span>
                        <span className="font-bold text-slate-900">KES {total.toLocaleString()}</span>
                      </div>
                      <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden flex">
                        <div className="bg-blue-600 h-full" style={{ width: `${payrollPct}%` }} title={`Payroll: KES ${Number(m.payroll_total || 0).toLocaleString()}`} />
                        <div className="bg-emerald-500 h-full" style={{ width: `${casualPct}%` }} title={`Casuals: KES ${Number(m.casual_total || 0).toLocaleString()}`} />
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center gap-4 text-[11px] text-slate-500 pt-1">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-blue-600" /> Regular Payroll
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 rounded-full bg-emerald-500" /> Casuals Wages
                </span>
              </div>
            </div>
          </div>

          {/* Bottom Grid: Employment Type + Department + Actionable Queues */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Employment Type & Department */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-5">
              <div>
                <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <Briefcase className="size-4 text-indigo-600" /> Employment Mix
                </h2>
                <div className="space-y-2.5 mt-3">
                  {byType.map((t) => (
                    <div key={t.type} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-semibold text-slate-700">{t.label}</span>
                        <span className="font-bold text-slate-900">{t.count}</span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={cn(
                            "h-full rounded-full",
                            t.type === "casual" ? "bg-emerald-500" : "bg-indigo-600"
                          )}
                          style={{ width: `${Math.round((Number(t.count || 0) / maxType) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <h3 className="text-xs font-black uppercase text-slate-500 flex items-center gap-1.5 mb-2.5">
                  <Building2 className="size-3.5" /> By Department
                </h3>
                <div className="space-y-2 max-h-44 overflow-y-auto">
                  {byDept.map((d) => (
                    <div key={d.department} className="flex items-center justify-between text-xs bg-slate-50 rounded-xl px-3 py-2">
                      <span className="font-bold text-slate-800">{d.department}</span>
                      <span className="text-slate-500">
                        {d.permanent} staff • <span className="text-emerald-700 font-bold">{d.casual} casual</span>
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Actionable Queues */}
            <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Pending Casuals */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-black text-slate-900">Casuals Action Queue</h2>
                    <Link to="/hr/casuals" className="text-xs font-bold text-blue-600 hover:underline inline-flex items-center gap-1">
                      Open <ArrowRight className="size-3" />
                    </Link>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-amber-50 rounded-xl p-2.5">
                      <div className="text-[10px] font-bold uppercase text-amber-700">Pending Approval</div>
                      <div className="font-black text-slate-900 mt-0.5">
                        KES {Number(summary.casual_pending_total || 0).toLocaleString()}
                      </div>
                    </div>
                    <div className="bg-blue-50 rounded-xl p-2.5">
                      <div className="text-[10px] font-bold uppercase text-blue-700">Ready for B2C</div>
                      <div className="font-black text-slate-900 mt-0.5">
                        KES {Number(summary.casual_approved_total || 0).toLocaleString()}
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    {pendingCasuals.length === 0 ? (
                      <div className="text-xs text-slate-400 py-4 text-center">No pending casual payouts.</div>
                    ) : (
                      pendingCasuals.map((cp) => (
                        <div key={cp.id} className="flex items-center justify-between text-xs border-b border-slate-100 pb-2">
                          <div>
                            <div className="font-bold text-slate-800">{cp.worker_name}</div>
                            <div className="text-[11px] text-slate-400">
                              {cp.work_location || cp.schedule_ref}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-bold text-slate-900">KES {Number(cp.total_amount || 0).toLocaleString()}</div>
                            <div className="text-[10px] font-bold uppercase text-amber-600">{cp.status}</div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Pending Leave */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-black text-slate-900">Pending Leave Requests</h2>
                    <Link to="/hr/leave" className="text-xs font-bold text-blue-600 hover:underline inline-flex items-center gap-1">
                      Review <ArrowRight className="size-3" />
                    </Link>
                  </div>
                  <div className="space-y-2">
                    {pendingLeaves.length === 0 ? (
                      <div className="text-xs text-slate-400 py-8 text-center">No pending leave applications.</div>
                    ) : (
                      pendingLeaves.map((lv) => (
                        <div key={lv.id} className="flex items-center justify-between text-xs border-b border-slate-100 pb-2">
                          <div>
                            <div className="font-bold text-slate-800">{lv.employee_name}</div>
                            <div className="text-[11px] text-slate-500">{lv.subject}</div>
                          </div>
                          <div className="text-[11px] text-slate-500 text-right">
                            {lv.date_from} → {lv.end_date}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
