import React, { useState, useMemo } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  FolderKanban,
  Plus,
  Search,
  CheckCircle2,
  Clock,
  Truck,
  PauseCircle,
  PlayCircle,
  Sparkles,
  X,
  MapPin,
  UserCheck,
  Building2,
  BarChart3,
  LayoutGrid,
  List,
  Kanban,
  AlertTriangle,
  Calendar,
} from "lucide-react";
import { Skeleton } from "../components/ui/skeleton";
import {
  useProjects,
  useCreateProject,
  useClientsDirectory,
} from "../lib/api-field-service";
import { useEmployees } from "../lib/api-hooks";
import { PipelineReportModal } from "../components/reports/PipelineReportModal";
import { toast } from "sonner";
import { cn } from "../lib/utils";

export const Route = createFileRoute("/projects/list")({
  head: () => ({
    meta: [{ title: "Project Management â€” Fahari Nexus" }],
  }),
  component: ProjectsPage,
});

const STATUS_META: Record<
  string,
  { label: string; badge: string; icon: React.ComponentType<{ className?: string }> }
> = {
  onboarding: {
    label: "Onboarding",
    badge: "bg-sky-50 text-sky-700 border-sky-200",
    icon: Sparkles,
  },
  pending: {
    label: "Pending",
    badge: "bg-slate-100 text-slate-700 border-slate-200",
    icon: Clock,
  },
  in_progress: {
    label: "In Progress",
    badge: "bg-indigo-50 text-indigo-700 border-indigo-200",
    icon: PlayCircle,
  },
  on_hold: {
    label: "On Hold",
    badge: "bg-amber-50 text-amber-700 border-amber-200",
    icon: PauseCircle,
  },
  completed: {
    label: "Completed",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: CheckCircle2,
  },
  dispatched: {
    label: "Dispatched",
    badge: "bg-purple-50 text-purple-700 border-purple-200",
    icon: Truck,
  },
};

function ProjectsPage() {
  const navigate = useNavigate();
  const { data: projects = [], isLoading } = useProjects();
  const { data: clients = [] } = useClientsDirectory();
  const { data: employees = [] } = useEmployees();

  const createProject = useCreateProject();
  const [viewMode, setViewMode] = useState<"cards" | "table" | "kanban">("cards");
  const [showReportModal, setShowReportModal] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [clientFilter, setClientFilter] = useState("all");
  const [pmFilter, setPmFilter] = useState("all");
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [form, setForm] = useState({
    name: "",
    project_type: "Onboarding",
    status: "onboarding",
    location: "",
    client: "",
    team_lead: "",
    estimated_cost: "",
    start_date: "",
    end_date: "",
    description: "",
  });

  const projectList: any[] = Array.isArray(projects) ? projects : (projects as any)?.results || [];
  const clientList: any[] = Array.isArray(clients) ? clients : (clients as any)?.results || [];
  const employeeList: any[] = Array.isArray(employees) ? employees : (employees as any)?.results || [];

  const filteredProjects = useMemo(() => {
    return projectList.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (clientFilter !== "all" && String(p.client || p.client_name || "") !== clientFilter) return false;
      if (pmFilter !== "all" && String(p.team_lead_name || p.project_manager_name || "") !== pmFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${p.name || ""} ${p.slug || ""} ${p.project_type || ""} ${p.client_name || ""} ${p.location || ""} ${p.team_lead_name || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [projectList, statusFilter, clientFilter, pmFilter, search]);

  const counts = useMemo(() => {
    const now = new Date();
    const delayed = projectList.filter((p) => {
      if (p.status === "on_hold") return true;
      if (p.end_date && !["completed", "dispatched"].includes(p.status)) {
        return new Date(p.end_date) < now;
      }
      return false;
    }).length;
    return {
      total: projectList.length,
      onboarding: projectList.filter((p) => p.status === "onboarding" || p.status === "pending").length,
      active: projectList.filter((p) => p.status === "in_progress").length,
      delayed,
      dispatched: projectList.filter((p) => p.status === "dispatched" || p.status === "completed").length,
    };
  }, [projectList]);

  const distinctClients = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of projectList) {
      const key = String(p.client || p.client_name || "");
      const label = p.client_name || p.customer_name;
      if (key && label) map.set(key, label);
    }
    return Array.from(map.entries());
  }, [projectList]);

  const distinctPMs = useMemo(() => {
    const set = new Set<string>();
    for (const p of projectList) {
      const pm = p.team_lead_name || p.project_manager_name;
      if (pm) set.add(String(pm));
    }
    return Array.from(set);
  }, [projectList]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error("Project name is required.");
      return;
    }
    const selectedClient = clientList.find(
      (c) => (c.key || String(c.client_id || c.id)) === form.client
    );
    try {
      const created = await createProject.mutateAsync({
        name: form.name.trim(),
        project_type: form.project_type,
        status: form.status,
        location: form.location,
        client: selectedClient?.client_id ?? null,
        customer: selectedClient?.customer_id ?? null,
        team_lead: form.team_lead ? Number(form.team_lead) : null,
        estimated_cost: form.estimated_cost || 0,
        start_date: form.start_date || null,
        end_date: form.end_date || null,
        description: form.description,
      });
      toast.success("Project created.");
      setShowCreateModal(false);
      setForm({
        name: "",
        project_type: "Onboarding",
        status: "onboarding",
        location: "",
        client: "",
        team_lead: "",
        estimated_cost: "",
        start_date: "",
        end_date: "",
        description: "",
      });
      if (created?.id || created?.slug) navigate({ to: "/projects/$projectId", params: { projectId: created.slug || String(created.id) } });
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Failed to create project.");
    }
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 bg-[#f1f5f9] min-h-screen font-sans">
      {/* Header */}
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100 inline-flex items-center gap-1.5">
            <FolderKanban className="size-3.5" /> Project Lifecycle &amp; Delivery
          </span>
          <h1 className="text-2xl font-black text-slate-900 mt-2">Project Management</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track onboarding, custom project milestones, linked purchase orders, and site dispatch.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setShowReportModal(true)}
            className="h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-2 shadow-2xs cursor-pointer"
          >
            <BarChart3 className="size-4 text-teal-700" />
            <span>Projects Report</span>
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-2 shadow-2xs cursor-pointer"
          >
            <Plus className="size-4" />
            <span>New Project</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase text-slate-400">Total Projects</p>
          <p className="text-2xl font-black text-slate-900 mt-1 tabular-nums">{counts.total}</p>
        </div>
        <div className="bg-white border border-sky-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase text-sky-600">Onboarding / Pending</p>
          <p className="text-2xl font-black text-sky-700 mt-1 tabular-nums">{counts.onboarding}</p>
        </div>
        <div className="bg-white border border-indigo-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase text-indigo-600">In Progress</p>
          <p className="text-2xl font-black text-indigo-700 mt-1 tabular-nums">{counts.active}</p>
        </div>
        <div className="bg-white border border-rose-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase text-rose-600">Delayed / Attention</p>
          <p className="text-2xl font-black text-rose-700 mt-1 tabular-nums">{counts.delayed}</p>
        </div>
        <div className="bg-white border border-emerald-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase text-emerald-600">Completed / Dispatched</p>
          <p className="text-2xl font-black text-emerald-700 mt-1 tabular-nums">{counts.dispatched}</p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {["all", "onboarding", "pending", "in_progress", "on_hold", "completed", "dispatched"].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition-colors cursor-pointer",
                  statusFilter === st
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                )}
              >
                {st === "all" ? "All" : STATUS_META[st]?.label || st}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={clientFilter}
              onChange={(e) => setClientFilter(e.target.value)}
              className="h-9 px-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50 font-semibold text-slate-700"
            >
              <option value="all">All Clients</option>
              {distinctClients.map(([id, label]) => (
                <option key={id} value={id}>{label}</option>
              ))}
            </select>
            <select
              value={pmFilter}
              onChange={(e) => setPmFilter(e.target.value)}
              className="h-9 px-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50 font-semibold text-slate-700"
            >
              <option value="all">All Managers / Leads</option>
              {distinctPMs.map((pm) => (
                <option key={pm} value={pm}>{pm}</option>
              ))}
            </select>
            <div className="flex items-center bg-slate-100 p-1 rounded-xl">
              <button
                onClick={() => setViewMode("cards")}
                className={cn(
                  "px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer",
                  viewMode === "cards" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500"
                )}
              >
                <LayoutGrid className="size-3.5" /> Cards
              </button>
              <button
                onClick={() => setViewMode("table")}
                className={cn(
                  "px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer",
                  viewMode === "table" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500"
                )}
              >
                <List className="size-3.5" /> Table
              </button>
              <button
                onClick={() => setViewMode("kanban")}
                className={cn(
                  "px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer",
                  viewMode === "kanban" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500"
                )}
              >
                <Kanban className="size-3.5" /> Board
              </button>
            </div>
            <div className="relative w-full sm:w-56">
              <Search className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search projects, ref, client..."
                className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Projects Card Grid, Kanban or Table */}
      {viewMode === "cards" ? (
        isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                <Skeleton className="h-5 w-48" />
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-2 w-full rounded-full" />
              </div>
            ))}
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-200 rounded-3xl p-12 text-center space-y-3">
            <p className="text-sm font-bold text-slate-700">No projects match your current filters</p>
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="h-9 px-4 rounded-xl bg-indigo-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="size-3.5" /> Create Project
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredProjects.map((proj) => {
              const meta = STATUS_META[proj.status] || STATUS_META.pending;
              const StatusIcon = meta.icon;
              const prog = proj.milestone_progress || { completed: 0, total: 0, percent: 0 };
              const isOverdue = Boolean(
                proj.end_date && !["completed", "dispatched"].includes(proj.status) && new Date(proj.end_date) < new Date()
              );
              const budget = Number(proj.financial_summary?.contract_value ?? proj.estimated_cost ?? 0);
              return (
                <div
                  key={proj.id}
                  onClick={() => navigate({ to: "/projects/$projectId", params: { projectId: proj.slug || String(proj.id) } })}
                  className="bg-white border border-slate-200/90 hover:border-indigo-300 rounded-2xl p-5 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">
                          {proj.slug || `PRJ-${proj.id}`}
                        </span>
                        <h3 className="font-black text-sm text-slate-900 truncate mt-0.5">{proj.name}</h3>
                      </div>
                      <span className={cn("inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border shrink-0", meta.badge)}>
                        <StatusIcon className="size-3" /> {meta.label}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                        <Building2 className="size-3 text-slate-400" /> {proj.client_name || "Internal Project"}
                      </span>
                      {(proj.team_lead_name || proj.project_manager_name) && (
                        <span className="inline-flex items-center gap-1">
                          <UserCheck className="size-3 text-slate-400" /> {proj.team_lead_name || proj.project_manager_name}
                        </span>
                      )}
                      {isOverdue && (
                        <span className="inline-flex items-center gap-1 text-rose-600 font-bold">
                          <AlertTriangle className="size-3" /> Overdue
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
                      <span>Milestones ({prog.completed}/{prog.total})</span>
                      <span className="font-bold tabular-nums">{prog.percent}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={cn("h-full rounded-full transition-all", isOverdue ? "bg-rose-500" : "bg-indigo-600")}
                        style={{ width: `${prog.percent}%` }}
                      />
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="size-3 text-slate-400" />
                      {proj.start_date || "TBD"} → {proj.end_date || "TBD"}
                    </span>
                    <span className="font-mono font-bold text-indigo-700">
                      KES {budget.toLocaleString()}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : viewMode === "kanban" ? (
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-4 gap-4">
          {Object.entries(STATUS_META).map(([stKey, meta]) => {
            const colProjs = filteredProjects.filter((p) => p.status === stKey);
            return (
              <div
                key={stKey}
                className="bg-white border border-slate-200/90 rounded-2xl p-3.5 shadow-2xs flex flex-col gap-3 min-h-[240px]"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className={cn("px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border", meta.badge)}>
                    {meta.label} ({colProjs.length})
                  </span>
                </div>
                <div className="space-y-2.5 flex-1">
                  {colProjs.length === 0 ? (
                    <p className="text-[11px] text-slate-400 text-center py-6">No projects</p>
                  ) : (
                    colProjs.map((proj) => {
                      const prog = proj.milestone_progress || { completed: 0, total: 0, percent: 0 };
                      return (
                        <div
                          key={proj.id}
                          onClick={() => navigate({ to: "/projects/$projectId", params: { projectId: proj.slug || String(proj.id) } })}
                          className="p-3 rounded-xl border border-slate-200/80 hover:border-indigo-300 bg-slate-50/50 hover:bg-white transition-all cursor-pointer space-y-2"
                        >
                          <div className="font-bold text-xs text-slate-900">{proj.name}</div>
                          {proj.client_name && (
                            <div className="text-[11px] text-slate-500 truncate">{proj.client_name}</div>
                          )}
                          <div className="space-y-1">
                            <div className="flex justify-between text-[10px] text-slate-500">
                              <span>Milestones {prog.completed}/{prog.total}</span>
                              <span className="font-bold">{prog.percent}%</span>
                            </div>
                            <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                              <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${prog.percent}%` }} />
                            </div>
                          </div>
                          <div className="flex items-center justify-between text-[11px] pt-1">
                            <span className="text-slate-400">{proj.team_lead_name || "Unassigned"}</span>
                            <span className="font-mono font-bold text-indigo-700">
                              KES {Number(proj.financial_summary?.contract_value ?? proj.estimated_cost ?? 0).toLocaleString()}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-black uppercase tracking-wider text-slate-400">
                <th className="py-3.5 px-5">Project</th>
                <th className="py-3.5 px-4">Client / Location</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Milestones</th>
                <th className="py-3.5 px-4">POs / Budget</th>
                <th className="py-3.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    Loading projects...
                  </td>
                </tr>
              ) : filteredProjects.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No projects found. Click &ldquo;New Project&rdquo; to create one.
                  </td>
                </tr>
              ) : (
                filteredProjects.map((proj) => {
                  const meta = STATUS_META[proj.status] || STATUS_META.pending;
                  const StatusIcon = meta.icon;
                  const prog = proj.milestone_progress || { completed: 0, total: 0, percent: 0 };
                  return (
                    <tr
                      key={proj.id}
                      onClick={() => navigate({ to: "/projects/$projectId", params: { projectId: proj.slug || String(proj.id) } })}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                    >
                      <td className="py-4 px-5">
                        <div className="font-bold text-slate-900">{proj.name}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-2">
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">
                            {proj.project_type || "General"}
                          </span>
                          {proj.team_lead_name && (
                            <span className="inline-flex items-center gap-1">
                              <UserCheck className="size-3 text-slate-400" /> {proj.team_lead_name}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="font-semibold text-slate-700">{proj.client_name || "Internal / General"}</div>
                        {proj.location && (
                          <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                            <MapPin className="size-3" /> {proj.location}
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <span className={cn("inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border", meta.badge)}>
                          <StatusIcon className="size-3" /> {meta.label}
                        </span>
                      </td>
                      <td className="py-4 px-4 min-w-[150px]">
                        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 mb-1">
                          <span>{prog.completed}/{prog.total} done</span>
                          <span>{prog.percent}%</span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-indigo-600 rounded-full transition-all"
                            style={{ width: `${prog.percent}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="font-mono font-bold text-slate-800">
                          KES {Number(proj.estimated_cost || 0).toLocaleString()}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {(proj.purchase_orders || []).length} PO(s) linked
                        </div>
                      </td>
                      <td className="py-4 px-5 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate({ to: "/projects/$projectId", params: { projectId: proj.slug || String(proj.id) } });
                          }}
                          className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-bold text-[11px] cursor-pointer"
                        >
                          Open Project
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* Create Project Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h2 className="text-lg font-black text-slate-900">Create New Project</h2>
              <button onClick={() => setShowCreateModal(false)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="size-4 text-slate-500" />
              </button>
            </div>
            <form onSubmit={handleCreateProject} className="space-y-4 mt-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Project Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Westlands Fibre Rollout / Client Onboarding"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Project Type</label>
                  <input
                    type="text"
                    value={form.project_type}
                    onChange={(e) => setForm({ ...form, project_type: e.target.value })}
                    placeholder="Onboarding, Implementation, Support..."
                    className="w-full h-10 px-3 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Initial Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="onboarding">Onboarding</option>
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="on_hold">On Hold</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Client</label>
                  <select
                    value={form.client}
                    onChange={(e) => setForm({ ...form, client: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="">-- Optional Client --</option>
                    {clientList.map((c) => (
                      <option key={c.key || c.id} value={c.key || String(c.client_id || c.id)}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Team Lead</label>
                  <select
                    value={form.team_lead}
                    onChange={(e) => setForm({ ...form, team_lead: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="">-- Optional Team Lead --</option>
                    {employeeList.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.full_name || `${emp.first_name || ""} ${emp.last_name || ""}`.trim()}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Location / Site</label>
                  <input
                    type="text"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="Site address"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Estimated Cost</label>
                  <input
                    type="number"
                    value={form.estimated_cost}
                    onChange={(e) => setForm({ ...form, estimated_cost: e.target.value })}
                    placeholder="0"
                    className="w-full h-10 px-3 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Start Date</label>
                  <input
                    type="date"
                    value={form.start_date}
                    onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Scope / Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Project deliverables and onboarding notes..."
                  className="w-full p-3 rounded-xl border border-slate-200"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="h-10 px-4 rounded-xl border border-slate-200 font-bold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createProject.isPending}
                  className="h-10 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
                >
                  {createProject.isPending ? "Creating..." : "Create Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <PipelineReportModal
        open={showReportModal}
        onClose={() => setShowReportModal(false)}
        reportType="project_portfolio"
        title="Project Management Portfolio & Cost Report"
      />
    </div>
  );
}
