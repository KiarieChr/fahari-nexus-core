import React, { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Users, Plus, Search, Eye, ArrowLeft, UserPlus, X } from "lucide-react";
import {
  useServiceTeams,
  useCreateServiceTeam,
  useAddTeamMember,
  useStaffOverview,
  useStaffDrilldown,
} from "@/lib/api-field-service";
import { useEmployees } from "@/lib/api-hooks";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/field-service/teams")({
  head: () => ({ meta: [{ title: "Teams & Personnel — Field Dispatch" }] }),
  component: FieldServiceTeamsPage,
});

function FieldServiceTeamsPage() {
  const { data: teams = [], isLoading: loadingTeams } = useServiceTeams();
  const { data: staffOverview, isLoading: loadingStaff } = useStaffOverview();
  const { data: employees = [] } = useEmployees();
  const createTeam = useCreateServiceTeam();
  const addMember = useAddTeamMember();

  const [tab, setTab] = useState<"teams" | "personnel">("teams");
  const [search, setSearch] = useState("");
  const [drilldownEmpId, setDrilldownEmpId] = useState<number | null>(null);
  const { data: staffDetail } = useStaffDrilldown(drilldownEmpId);

  const [showNewTeam, setShowNewTeam] = useState(false);
  const [teamForm, setTeamForm] = useState({ name: "", specialty: "", lead: "" });
  const [memberModalTeam, setMemberModalTeam] = useState<any>(null);
  const [memberForm, setMemberForm] = useState({ employee: "", role_title: "Technician" });

  const teamList: any[] = Array.isArray(teams) ? teams : (teams as any)?.results || [];
  const empList: any[] = Array.isArray(employees) ? employees : (employees as any)?.results || [];
  const staffList: any[] = useMemo(() => {
    const raw = staffOverview?.staff || [];
    if (!search.trim()) return raw;
    const q = search.toLowerCase();
    return raw.filter((s: any) => `${s.name || ""} ${s.designation || ""}`.toLowerCase().includes(q));
  }, [staffOverview, search]);

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamForm.name.trim()) return;
    try {
      await createTeam.mutateAsync({
        name: teamForm.name.trim(),
        specialty: teamForm.specialty,
        lead: teamForm.lead ? Number(teamForm.lead) : null,
      });
      toast.success("Service team created.");
      setShowNewTeam(false);
      setTeamForm({ name: "", specialty: "", lead: "" });
    } catch {
      toast.error("Failed to create service team.");
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberModalTeam || !memberForm.employee) return;
    try {
      await addMember.mutateAsync({
        team: memberModalTeam.id,
        employee: Number(memberForm.employee),
        role_title: memberForm.role_title || "Technician",
      });
      toast.success("Team member added.");
      setMemberModalTeam(null);
      setMemberForm({ employee: "", role_title: "Technician" });
    } catch {
      toast.error("Failed to add team member.");
    }
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 bg-[#f8fafc] min-h-screen font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link to="/field-service" className="text-xs font-bold text-slate-500 hover:text-slate-900 inline-flex items-center gap-1">
              <ArrowLeft className="size-3.5" /> Field Overview
            </Link>
            <h1 className="text-2xl font-black text-slate-900 mt-1 flex items-center gap-2">
              <Users className="size-6 text-blue-600" /> Teams &amp; Field Personnel
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setShowNewTeam(true)}
            className="h-9 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="size-3.5" /> New Team
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="inline-flex bg-white border border-slate-200 p-1 rounded-xl gap-1">
            <button
              type="button"
              onClick={() => setTab("teams")}
              className={cn("px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer", tab === "teams" ? "bg-slate-900 text-white" : "text-slate-600")}
            >
              Service Teams ({teamList.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("personnel")}
              className={cn("px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer", tab === "personnel" ? "bg-slate-900 text-white" : "text-slate-600")}
            >
              Personnel &amp; Activity ({staffOverview?.summary?.total_staff ?? 0})
            </button>
          </div>
          {tab === "personnel" && (
            <div className="relative w-full sm:w-64">
              <Search className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search personnel..."
                className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs bg-white"
              />
            </div>
          )}
        </div>

        {tab === "teams" ? (
          loadingTeams ? (
            <Skeleton className="h-40 w-full rounded-2xl" />
          ) : teamList.length === 0 ? (
            <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-12 text-center text-xs text-slate-400">
              No service teams configured yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {teamList.map((tm: any) => (
                <div key={tm.id} className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-3 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-black text-slate-900">{tm.name}</h3>
                      <p className="text-[11px] text-slate-500">{tm.specialty || "General Field Operations"}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMemberModalTeam(tm)}
                      className="h-7 px-2.5 rounded-lg border border-slate-200 hover:bg-slate-50 font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <UserPlus className="size-3" /> Add
                    </button>
                  </div>
                  <div className="text-[11px] text-slate-600">
                    Lead: <strong>{tm.lead_name || "Unassigned"}</strong>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {(tm.members || []).length === 0 ? (
                      <span className="text-[11px] text-slate-400">No members added</span>
                    ) : (
                      tm.members.map((mb: any) => (
                        <span key={mb.id} className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">
                          {mb.employee_name} ({mb.role_title})
                        </span>
                      ))
                    )}
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
            {loadingStaff ? (
              <div className="p-6"><Skeleton className="h-32 w-full rounded-xl" /></div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-400">
                    <tr>
                      <th className="py-3 px-4">Staff Member</th>
                      <th className="py-3 px-4">Attendance Today</th>
                      <th className="py-3 px-4">Active Tasks</th>
                      <th className="py-3 px-4">Completed</th>
                      <th className="py-3 px-4 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {staffList.map((s: any) => (
                      <tr key={s.employee_id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900">{s.name}</div>
                          <div className="text-[11px] text-slate-400">{s.designation || "Technician"}</div>
                        </td>
                        <td className="py-3 px-4">
                          <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-bold border", s.clocked_in_today ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-slate-100 text-slate-500 border-slate-200")}>
                            {s.clocked_in_today ? "Clocked In" : "Offline"}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-bold">{s.active_tasks || 0}</td>
                        <td className="py-3 px-4 font-bold text-emerald-700">{s.completed_tasks || 0}</td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => setDrilldownEmpId(s.employee_id)}
                            className="h-7 px-2.5 rounded-lg border border-slate-200 hover:bg-slate-100 font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="size-3" /> Profile
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {showNewTeam && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-black text-slate-900">Create Service Team</h2>
                <button type="button" onClick={() => setShowNewTeam(false)} className="p-1 cursor-pointer"><X className="size-4" /></button>
              </div>
              <form onSubmit={handleCreateTeam} className="space-y-3">
                <input required value={teamForm.name} onChange={(e) => setTeamForm({ ...teamForm, name: e.target.value })} placeholder="Team name (e.g. Fibre Crew A)..." className="w-full h-9 px-3 rounded-xl border border-slate-200" />
                <input value={teamForm.specialty} onChange={(e) => setTeamForm({ ...teamForm, specialty: e.target.value })} placeholder="Technical specialty (e.g. PLC Automation, HVAC)..." className="w-full h-9 px-3 rounded-xl border border-slate-200" />
                <select value={teamForm.lead} onChange={(e) => setTeamForm({ ...teamForm, lead: e.target.value })} className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white">
                  <option value="">Select Team Lead...</option>
                  {empList.map((emp: any) => (
                    <option key={emp.id} value={emp.id}>{emp.full_name || `${emp.first_name || ""} ${emp.last_name || ""}`.trim()}</option>
                  ))}
                </select>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setShowNewTeam(false)} className="h-9 px-4 rounded-xl border border-slate-200 font-bold text-slate-600 cursor-pointer">Cancel</button>
                  <button type="submit" className="h-9 px-4 rounded-xl bg-blue-600 text-white font-bold cursor-pointer">Create Team</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {memberModalTeam && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-xs">
              <h2 className="text-base font-black text-slate-900">Add Member to {memberModalTeam.name}</h2>
              <form onSubmit={handleAddMember} className="space-y-3">
                <select required value={memberForm.employee} onChange={(e) => setMemberForm({ ...memberForm, employee: e.target.value })} className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white">
                  <option value="">Select Employee...</option>
                  {empList.map((emp: any) => (
                    <option key={emp.id} value={emp.id}>{emp.full_name || `${emp.first_name || ""} ${emp.last_name || ""}`.trim()}</option>
                  ))}
                </select>
                <input value={memberForm.role_title} onChange={(e) => setMemberForm({ ...memberForm, role_title: e.target.value })} placeholder="Role title..." className="w-full h-9 px-3 rounded-xl border border-slate-200" />
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setMemberModalTeam(null)} className="h-9 px-4 rounded-xl border border-slate-200 font-bold text-slate-600 cursor-pointer">Cancel</button>
                  <button type="submit" className="h-9 px-4 rounded-xl bg-blue-600 text-white font-bold cursor-pointer">Add Member</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {drilldownEmpId && staffDetail && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-black text-slate-900">{staffDetail.employee?.name} — Activity Profile</h2>
                <button type="button" onClick={() => setDrilldownEmpId(null)} className="p-1 cursor-pointer"><X className="size-4" /></button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Tasks</div>
                  <div className="text-lg font-black text-slate-900">{(staffDetail.tasks || []).length}</div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Facilitations</div>
                  <div className="text-lg font-black text-slate-900">{(staffDetail.facilitations || []).length}</div>
                </div>
              </div>
              <div className="flex justify-end">
                <button type="button" onClick={() => setDrilldownEmpId(null)} className="h-9 px-4 rounded-xl bg-slate-900 text-white font-bold cursor-pointer">Close</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
