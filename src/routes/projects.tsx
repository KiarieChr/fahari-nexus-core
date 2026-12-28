import React, { useState, useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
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
  FileText,
  Trash2,
  X,
  MapPin,
  UserCheck,
  Building2,
  Calendar,
  Send,
  Link2,
} from "lucide-react";
import {
  useProjects,
  useCreateProject,
  useUpdateProjectStatus,
  useSendOutProject,
  useLinkProjectPO,
  useProjectPurchaseOrders,
  useAddProjectMilestone,
  useSetMilestoneStatus,
  useDeleteProjectMilestone,
  useClientsDirectory,
} from "../lib/api-field-service";
import { useEmployees } from "../lib/api-hooks";
import { toast } from "sonner";
import { cn } from "../lib/utils";

export const Route = createFileRoute("/projects")({
  head: () => ({
    meta: [{ title: "Project Management — Fahari Nexus" }],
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
  const { data: projects = [], isLoading } = useProjects();
  const { data: allPOs = [] } = useProjectPurchaseOrders();
  const { data: clients = [] } = useClientsDirectory();
  const { data: employees = [] } = useEmployees();

  const createProject = useCreateProject();
  const updateStatus = useUpdateProjectStatus();
  const sendOutProject = useSendOutProject();
  const linkPO = useLinkProjectPO();
  const addMilestone = useAddProjectMilestone();
  const setMilestoneStatus = useSetMilestoneStatus();
  const deleteMilestone = useDeleteProjectMilestone();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);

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

  const [milestoneForm, setMilestoneForm] = useState({
    title: "",
    due_date: "",
    description: "",
  });
  const [selectedPoId, setSelectedPoId] = useState("");
  const [dispatchNotes, setDispatchNotes] = useState("");

  const projectList: any[] = Array.isArray(projects) ? projects : (projects as any)?.results || [];
  const clientList: any[] = Array.isArray(clients) ? clients : (clients as any)?.results || [];
  const employeeList: any[] = Array.isArray(employees) ? employees : (employees as any)?.results || [];
  const poList: any[] = Array.isArray(allPOs) ? allPOs : [];

  const selectedProject = useMemo(
    () => projectList.find((p) => p.id === selectedProjectId) || null,
    [projectList, selectedProjectId]
  );

  const filteredProjects = useMemo(() => {
    return projectList.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${p.name || ""} ${p.project_type || ""} ${p.client_name || ""} ${p.location || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [projectList, statusFilter, search]);

  const counts = useMemo(() => {
    return {
      total: projectList.length,
      onboarding: projectList.filter((p) => p.status === "onboarding").length,
      active: projectList.filter((p) => p.status === "in_progress" || p.status === "pending").length,
      dispatched: projectList.filter((p) => p.status === "dispatched" || p.status === "completed").length,
    };
  }, [projectList]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error("Project name is required.");
      return;
    }
    try {
      const created = await createProject.mutateAsync({
        name: form.name.trim(),
        project_type: form.project_type,
        status: form.status,
        location: form.location,
        client: form.client ? Number(form.client) : null,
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
      if (created?.id) setSelectedProjectId(created.id);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Failed to create project.");
    }
  };

  const handleAddMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !milestoneForm.title.trim()) return;
    try {
      await addMilestone.mutateAsync({
        projectId: selectedProject.id,
        title: milestoneForm.title.trim(),
        due_date: milestoneForm.due_date || null,
        description: milestoneForm.description,
      });
      toast.success("Custom milestone added.");
      setMilestoneForm({ title: "", due_date: "", description: "" });
    } catch {
      toast.error("Failed to add milestone.");
    }
  };

  const handleLinkPO = async () => {
    if (!selectedProject || !selectedPoId) return;
    try {
      await linkPO.mutateAsync({ projectId: selectedProject.id, purchase_id: Number(selectedPoId) });
      toast.success("Purchase order linked to project.");
      setSelectedPoId("");
    } catch {
      toast.error("Failed to link purchase order.");
    }
  };

  const handleSendOut = async () => {
    if (!selectedProject) return;
    try {
      await sendOutProject.mutateAsync({
        projectId: selectedProject.id,
        dispatch_notes: dispatchNotes || "Dispatched to site",
      });
      toast.success("Project marked as dispatched.");
      setDispatchNotes("");
    } catch {
      toast.error("Failed to dispatch project.");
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
        <button
          onClick={() => setShowCreateModal(true)}
          className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-2 shadow-2xs cursor-pointer"
        >
          <Plus className="size-4" />
          <span>New Project</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase text-slate-400">Total Projects</p>
          <p className="text-2xl font-black text-slate-900 mt-1">{counts.total}</p>
        </div>
        <div className="bg-white border border-sky-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase text-sky-600">Onboarding</p>
          <p className="text-2xl font-black text-sky-700 mt-1">{counts.onboarding}</p>
        </div>
        <div className="bg-white border border-indigo-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase text-indigo-600">Active / Pending</p>
          <p className="text-2xl font-black text-indigo-700 mt-1">{counts.active}</p>
        </div>
        <div className="bg-white border border-emerald-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase text-emerald-600">Completed / Dispatched</p>
          <p className="text-2xl font-black text-emerald-700 mt-1">{counts.dispatched}</p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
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
        <div className="relative w-full md:w-72">
          <Search className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects, clients, locations..."
            className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>
      </div>

      {/* Projects Table */}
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
                      onClick={() => setSelectedProjectId(proj.id)}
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
                            setSelectedProjectId(proj.id);
                          }}
                          className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-bold text-[11px] cursor-pointer"
                        >
                          Details &amp; Milestones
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
                      <option key={c.id} value={c.id}>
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

      {/* Project Details & Custom Milestones Modal */}
      {selectedProject && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto space-y-6">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                    {selectedProject.project_type || "General"}
                  </span>
                  {selectedProject.client_name && (
                    <span className="text-[11px] font-bold text-slate-500 inline-flex items-center gap-1">
                      <Building2 className="size-3.5" /> {selectedProject.client_name}
                    </span>
                  )}
                  {selectedProject.location && (
                    <span className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                      <MapPin className="size-3.5" /> {selectedProject.location}
                    </span>
                  )}
                </div>
                <h2 className="text-xl font-black text-slate-900 mt-1.5">{selectedProject.name}</h2>
                {selectedProject.description && (
                  <p className="text-xs text-slate-600 mt-1">{selectedProject.description}</p>
                )}
              </div>
              <button
                onClick={() => setSelectedProjectId(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer shrink-0"
              >
                <X className="size-5 text-slate-500" />
              </button>
            </div>

            {/* Status Switcher */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2">
                Project Status Lifecycle
              </p>
              <div className="flex items-center gap-2 flex-wrap">
                {Object.entries(STATUS_META).map(([key, meta]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() =>
                      updateStatus.mutate(
                        { projectId: selectedProject.id, status: key },
                        { onSuccess: () => toast.success(`Status updated to ${meta.label}`) }
                      )
                    }
                    className={cn(
                      "px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer",
                      selectedProject.status === key
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                    )}
                  >
                    {meta.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Milestones */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-slate-900">
                  Custom Project Milestones ({selectedProject.milestone_progress?.completed || 0}/
                  {selectedProject.milestone_progress?.total || 0})
                </h3>
                <span className="text-xs font-bold text-indigo-600">
                  {selectedProject.milestone_progress?.percent || 0}% Complete
                </span>
              </div>

              <div className="space-y-2">
                {(selectedProject.milestones || []).length === 0 ? (
                  <div className="p-4 rounded-2xl border border-dashed border-slate-200 text-center text-xs text-slate-400">
                    No custom milestones added yet. Define milestones below.
                  </div>
                ) : (
                  selectedProject.milestones.map((m: any) => (
                    <div
                      key={m.id}
                      className="p-3.5 rounded-2xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase",
                              m.status === "completed"
                                ? "bg-emerald-50 text-emerald-700"
                                : m.status === "in_progress"
                                ? "bg-indigo-50 text-indigo-700"
                                : "bg-slate-100 text-slate-600"
                            )}
                          >
                            {m.status.replace("_", " ")}
                          </span>
                          <span className="text-xs font-bold text-slate-900">{m.title}</span>
                        </div>
                        {m.description && <p className="text-[11px] text-slate-500 mt-1">{m.description}</p>}
                        {m.due_date && (
                          <p className="text-[10px] text-slate-400 mt-1 inline-flex items-center gap-1">
                            <Calendar className="size-3" /> Due {m.due_date}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {m.status !== "in_progress" && m.status !== "completed" && (
                          <button
                            type="button"
                            onClick={() =>
                              setMilestoneStatus.mutate({ milestoneId: m.id, status: "in_progress" })
                            }
                            className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-[11px] font-bold cursor-pointer hover:bg-indigo-100"
                          >
                            Start
                          </button>
                        )}
                        {m.status !== "completed" ? (
                          <button
                            type="button"
                            onClick={() =>
                              setMilestoneStatus.mutate({ milestoneId: m.id, status: "completed" })
                            }
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer hover:bg-emerald-700"
                          >
                            Complete
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              setMilestoneStatus.mutate({ milestoneId: m.id, status: "pending" })
                            }
                            className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 text-[11px] font-bold cursor-pointer"
                          >
                            Reopen
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => deleteMilestone.mutate(m.id)}
                          className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                          title="Delete milestone"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Add Milestone Form */}
              <form
                onSubmit={handleAddMilestone}
                className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs"
              >
                <input
                  type="text"
                  required
                  value={milestoneForm.title}
                  onChange={(e) => setMilestoneForm({ ...milestoneForm, title: e.target.value })}
                  placeholder="New milestone title (e.g. Site Survey / Handover)"
                  className="sm:col-span-5 h-9 px-3 rounded-xl border border-slate-200 bg-white"
                />
                <input
                  type="date"
                  value={milestoneForm.due_date}
                  onChange={(e) => setMilestoneForm({ ...milestoneForm, due_date: e.target.value })}
                  className="sm:col-span-3 h-9 px-3 rounded-xl border border-slate-200 bg-white"
                />
                <input
                  type="text"
                  value={milestoneForm.description}
                  onChange={(e) => setMilestoneForm({ ...milestoneForm, description: e.target.value })}
                  placeholder="Notes (optional)"
                  className="sm:col-span-2 h-9 px-3 rounded-xl border border-slate-200 bg-white"
                />
                <button
                  type="submit"
                  disabled={addMilestone.isPending}
                  className="sm:col-span-2 h-9 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
                >
                  + Add
                </button>
              </form>
            </div>

            {/* Linked Purchase Orders & Dispatch */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
              <div className="space-y-2">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <FileText className="size-3.5" /> Linked Purchase Orders
                </h3>
                <div className="space-y-1.5">
                  {(selectedProject.purchase_orders || []).length === 0 ? (
                    <p className="text-xs text-slate-400">No purchase orders linked yet.</p>
                  ) : (
                    selectedProject.purchase_orders.map((po: any) => (
                      <div key={po.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs flex justify-between">
                        <span className="font-bold text-slate-800">{po.po_number}</span>
                        <span className="text-slate-500">{po.supplier_name}</span>
                        <span className="font-mono font-bold text-slate-900">KES {Number(po.total).toLocaleString()}</span>
                      </div>
                    ))
                  )}
                </div>
                <div className="flex gap-2 pt-1">
                  <select
                    value={selectedPoId}
                    onChange={(e) => setSelectedPoId(e.target.value)}
                    className="flex-1 h-9 px-2.5 rounded-xl border border-slate-200 text-xs bg-white"
                  >
                    <option value="">Select PO to link...</option>
                    {poList
                      .filter((p) => p.project !== selectedProject.id)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.po_number} — {p.supplier_name} (KES {Number(p.total).toLocaleString()})
                        </option>
                      ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleLinkPO}
                    disabled={!selectedPoId}
                    className="h-9 px-3 rounded-xl bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Link2 className="size-3.5" /> Link
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Send className="size-3.5" /> Send Out / Site Dispatch
                </h3>
                <textarea
                  rows={2}
                  value={dispatchNotes}
                  onChange={(e) => setDispatchNotes(e.target.value)}
                  placeholder="Dispatch notes or delivery instructions..."
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs"
                />
                <button
                  type="button"
                  onClick={handleSendOut}
                  className="w-full h-9 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Truck className="size-3.5" /> Send Out Project
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
