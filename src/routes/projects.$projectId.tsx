import React, { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  Building2,
  MapPin,
  UserCheck,
  FileDown,
  Loader2,
  CheckCircle2,
  Clock,
  PlayCircle,
  PauseCircle,
  Truck,
  Sparkles,
  Trash2,
  Link2,
  Send,
  FolderKanban,
  ListChecks,
  Wrench,
  Receipt,
  ScanText,
  ClipboardList,
  Wallet,
  DollarSign,
  Users,
  FileText,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import {
  useProject,
  useUpdateProjectStatus,
  useSendOutProject,
  useLinkProjectPO,
  useProjectPurchaseOrders,
  useAddProjectMilestone,
  useSetMilestoneStatus,
  useDeleteProjectMilestone,
  useAddProjectTask,
  useAssignProjectManager,
  useTaskFacilitations,
} from "../lib/api-field-service";
import { useEmployees } from "../lib/api-hooks";
import { api } from "../lib/api";
import { ProjectMethodologyWorkspace } from "../components/projects/ProjectMethodologyWorkspace";
import { toast } from "sonner";
import { cn } from "../lib/utils";

export const Route = createFileRoute("/projects/$projectId")({
  head: () => ({
    meta: [{ title: "Project Details — Fahari Nexus" }],
  }),
  component: ProjectDetailsPage,
});

const STATUS_META: Record<
  string,
  { label: string; badge: string; icon: React.ComponentType<{ className?: string }> }
> = {
  onboarding: { label: "Onboarding", badge: "bg-sky-50 text-sky-700 border-sky-200", icon: Sparkles },
  pending: { label: "Pending", badge: "bg-slate-100 text-slate-700 border-slate-200", icon: Clock },
  in_progress: { label: "In Progress", badge: "bg-indigo-50 text-indigo-700 border-indigo-200", icon: PlayCircle },
  on_hold: { label: "On Hold", badge: "bg-amber-50 text-amber-700 border-amber-200", icon: PauseCircle },
  completed: { label: "Completed", badge: "bg-emerald-50 text-emerald-700 border-emerald-200", icon: CheckCircle2 },
  dispatched: { label: "Dispatched", badge: "bg-purple-50 text-purple-700 border-purple-200", icon: Truck },
};

function ProjectDetailsPage() {
  const { projectId } = Route.useParams();
  const { data: project, isLoading } = useProject(projectId);
  const { data: allPOs = [] } = useProjectPurchaseOrders();
  const { data: employees = [] } = useEmployees();

  const updateStatus = useUpdateProjectStatus();
  const sendOutProject = useSendOutProject();
  const linkPO = useLinkProjectPO();
  const addMilestone = useAddProjectMilestone();
  const setMilestoneStatus = useSetMilestoneStatus();
  const deleteMilestone = useDeleteProjectMilestone();
  const addProjectTask = useAddProjectTask();
  const assignManager = useAssignProjectManager();

  const [activeTab, setActiveTab] = useState<
    "overview" | "milestones" | "tasks" | "work_plans" | "facilitations" | "updates" | "financials" | "dispatch"
  >("overview");
  const [taskView, setTaskView] = useState<"list" | "kanban">("list");
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const { data: allFacilitations = [] } = useTaskFacilitations();
  const { data: projectWorkPlans = [] } = useQuery<any[]>({
    queryKey: ["field-service", "work-plans", "project", project?.id],
    queryFn: async () => {
      const res = await api.get<any>(`/api/v1/field-service/work-plans/?project=${project.id}`);
      const d = res?.data ?? res;
      return Array.isArray(d) ? d : d?.results || [];
    },
    enabled: Boolean(project?.id),
  });
  const { data: projectUpdates = [] } = useQuery<any[]>({
    queryKey: ["field-service", "project-updates", project?.id],
    queryFn: async () => {
      const res = await api.get<any>(`/api/v1/field-service/projects/${project.slug || project.id}/updates/`);
      const d = res?.data ?? res;
      return Array.isArray(d) ? d : d?.results || [];
    },
    enabled: Boolean(project?.id),
  });
  const [selectedPoId, setSelectedPoId] = useState("");
  const [dispatchNotes, setDispatchNotes] = useState("");
  const [milestoneForm, setMilestoneForm] = useState({ title: "", description: "", due_date: "" });
  const [taskForm, setTaskForm] = useState({
    title: "",
    assigned_to: "",
    schedule_cadence: "one_off",
    start_date: "",
  });

  const employeeList: any[] = Array.isArray(employees) ? employees : (employees as any)?.results || [];
  const poList: any[] = Array.isArray(allPOs) ? allPOs : [];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f1f5f9] flex items-center justify-center p-8 text-xs text-slate-500 gap-2">
        <Loader2 className="size-5 animate-spin text-indigo-600" /> Loading project workspace...
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-[#f1f5f9] p-8">
        <div className="max-w-3xl mx-auto bg-white rounded-3xl p-8 border border-slate-200 text-center space-y-4">
          <p className="text-sm font-bold text-slate-800">Project not found.</p>
          <Link to="/projects" className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:underline">
            <ArrowLeft className="size-3.5" /> Back to Projects
          </Link>
        </div>
      </div>
    );
  }

  const fin = project.financial_summary || {};
  const prog = project.milestone_progress || { completed: 0, total: 0, percent: 0 };
  const stMeta = STATUS_META[project.status] || STATUS_META.pending;
  const projectTaskIds = new Set((project.tasks || []).map((t: any) => t.id));
  const facList: any[] = Array.isArray(allFacilitations) ? allFacilitations : (allFacilitations as any)?.results || [];
  const projectFacilitations = facList.filter(
    (f: any) => projectTaskIds.has(f.task) || f.project_id === project.id || f.project_name === project.name
  );

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      const resp = await api.get(`/api/v1/field-service/projects/${project.slug || project.id}/pdf/`, { responseType: "blob" });
      const url = URL.createObjectURL(new Blob([resp.data], { type: "application/pdf" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `Project_${project.slug || project.id}_Report.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Failed to download branded project PDF.");
    } finally {
      setDownloadingPdf(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 bg-[#f1f5f9] min-h-screen font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Header */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/projects"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900"
            >
              <ArrowLeft className="size-3.5" /> Back to Projects
            </Link>
            <div className="flex items-center gap-2 flex-wrap">
              <Link
                to="/projects/$projectId/updates"
                params={{ projectId }}
                className="h-9 px-4 rounded-xl border border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-bold inline-flex items-center gap-1.5"
              >
                <ScanText className="size-3.5" /> Team Lead Updates &amp; OCR
              </Link>
              <button
                type="button"
                disabled={downloadingPdf}
                onClick={handleDownloadPdf}
                className="h-9 px-4 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {downloadingPdf ? <Loader2 className="size-3.5 animate-spin" /> : <FileDown className="size-3.5" />}
                <span>{downloadingPdf ? "Generating PDF..." : "Branded Project PDF"}</span>
              </button>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200">
                  {project.project_type || "General"}
                </span>
                <span className={cn("px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border", stMeta.badge)}>
                  {stMeta.label}
                </span>
                {project.client_name && (
                  <span className="text-xs font-bold text-slate-600 inline-flex items-center gap-1">
                    <Building2 className="size-3.5 text-slate-400" /> {project.client_name}
                  </span>
                )}
                {project.location && (
                  <span className="text-xs text-slate-400 inline-flex items-center gap-1">
                    <MapPin className="size-3.5" /> {project.location}
                  </span>
                )}
              </div>
              <h1 className="text-2xl font-black text-slate-900 mt-2">{project.name}</h1>
              {project.description && <p className="text-xs text-slate-500 mt-1 max-w-3xl">{project.description}</p>}
            </div>

            {/* Lead Selector */}
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs shrink-0">
              <UserCheck className="size-4 text-indigo-600" />
              <span className="font-bold text-slate-700">{project.team_lead_name || "Unassigned"}</span>
              <select
                defaultValue=""
                onChange={(e) => {
                  if (!e.target.value) return;
                  assignManager.mutate(
                    { projectId: project.id, employee_id: Number(e.target.value) },
                    { onSuccess: () => toast.success("Project lead updated.") }
                  );
                }}
                className="h-7 px-2 rounded-lg border border-slate-200 bg-white text-xs"
              >
                <option value="">Change Lead...</option>
                {employeeList.map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.full_name || `${emp.first_name || ""} ${emp.last_name || ""}`.trim()}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Status Lifecycle Bar */}
          <div className="pt-3 border-t border-slate-100 flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 mr-2">Lifecycle:</span>
            {Object.entries(STATUS_META).map(([key, meta]) => (
              <button
                key={key}
                type="button"
                onClick={() =>
                  updateStatus.mutate(
                    { projectId: project.id, status: key },
                    { onSuccess: () => toast.success(`Status updated to ${meta.label}`) }
                  )
                }
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer",
                  project.status === key
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                )}
              >
                {meta.label}
              </button>
            ))}
          </div>
        </div>

        {/* 4 Financial Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
            <p className="text-[10px] font-bold uppercase text-slate-400">Contract Value</p>
            <p className="text-xl font-black text-slate-900 mt-1 tabular-nums">
              KES {Number(fin.contract_value ?? project.estimated_cost ?? 0).toLocaleString()}
            </p>
          </div>
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
            <p className="text-[10px] font-bold uppercase text-slate-400">Actual Cost</p>
            <p className="text-xl font-black text-slate-900 mt-1 tabular-nums">
              KES {Number(fin.actual_cost ?? 0).toLocaleString()}
            </p>
          </div>
          <div className="bg-white border border-indigo-200/80 rounded-2xl p-4 shadow-2xs">
            <p className="text-[10px] font-bold uppercase text-indigo-600">Invoiced Total</p>
            <p className="text-xl font-black text-indigo-700 mt-1 tabular-nums">
              KES {Number(fin.invoiced_total ?? 0).toLocaleString()}
            </p>
          </div>
          <div className="bg-white border border-emerald-200/80 rounded-2xl p-4 shadow-2xs">
            <p className="text-[10px] font-bold uppercase text-emerald-600">Project Margin</p>
            <p className="text-xl font-black text-emerald-700 mt-1 tabular-nums">
              KES {Number(fin.margin ?? 0).toLocaleString()} ({fin.margin_percent ?? 0}%)
            </p>
          </div>
        </div>

        {/* Workspace Tabs */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-2xs overflow-hidden">
          <div className="px-6 pt-4 border-b border-slate-100 flex items-center gap-1.5 overflow-x-auto">
            {[
              { id: "overview", label: "Overview & POs", icon: Receipt },
              { id: "methodology", label: "Methodology & Scope", icon: FolderKanban },
              { id: "milestones", label: `Milestones (${prog.completed}/${prog.total})`, icon: ListChecks },
              { id: "tasks", label: `Tasks (${(project.tasks || []).length})`, icon: Wrench },
              { id: "work_plans", label: `Work Plans (${projectWorkPlans.length})`, icon: ClipboardList },
              { id: "facilitations", label: `Facilitations (${projectFacilitations.length})`, icon: Wallet },
              { id: "updates", label: `Updates (${projectUpdates.length})`, icon: FileText },
              { id: "financials", label: "Financials", icon: DollarSign },
              { id: "dispatch", label: "Dispatch", icon: Truck },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={cn(
                    "px-3.5 py-2.5 text-xs font-bold border-b-2 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors",
                    activeTab === tab.id
                      ? "border-indigo-600 text-indigo-700"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  )}
                >
                  <Icon className="size-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="p-6 text-xs">
            {activeTab === "overview" && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="space-y-3">
                  <h3 className="font-black text-slate-800 uppercase text-[10px] tracking-wider">
                    Linked Customer LPOs ({(project.customer_pos || []).length})
                  </h3>
                  {(project.customer_pos || []).length === 0 ? (
                    <div className="p-4 rounded-2xl border border-dashed border-slate-200 text-slate-400">
                      No Customer LPOs linked to this project.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {project.customer_pos.map((lpo: any) => (
                        <div key={lpo.id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                          <div>
                            <div className="font-bold text-slate-900">LPO: {lpo.customer_po_number}</div>
                            <div className="text-[11px] text-slate-400">{lpo.internal_ref} · {lpo.received_date}</div>
                          </div>
                          <div className="text-right">
                            <div className="font-mono font-bold text-slate-900">KES {Number(lpo.total || 0).toLocaleString()}</div>
                            <span className="text-[10px] uppercase font-bold text-indigo-600">{lpo.status}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-3">
                  <h3 className="font-black text-slate-800 uppercase text-[10px] tracking-wider flex items-center gap-1.5">
                    <Link2 className="size-3.5" /> Linked Supplier Purchase Orders ({(project.purchase_orders || []).length})
                  </h3>
                  <div className="space-y-2">
                    {(project.purchase_orders || []).map((po: any) => (
                      <div key={po.id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                        <div>
                          <div className="font-bold text-slate-900">{po.po_number}</div>
                          <div className="text-[11px] text-slate-400">{po.supplier_name || "Supplier"}</div>
                        </div>
                        <div className="font-mono font-bold text-slate-900">KES {Number(po.total || 0).toLocaleString()}</div>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2 pt-2">
                    <select
                      value={selectedPoId}
                      onChange={(e) => setSelectedPoId(e.target.value)}
                      className="flex-1 h-9 px-3 rounded-xl border border-slate-200 bg-white"
                    >
                      <option value="">Select supplier PO to link...</option>
                      {poList.map((po) => (
                        <option key={po.id} value={po.id}>
                          {po.po_number} — {po.supplier_name} (KES {Number(po.total).toLocaleString()})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        if (!selectedPoId) return;
                        linkPO.mutate(
                          { projectId: project.id, purchase_id: Number(selectedPoId) },
                          {
                            onSuccess: () => {
                              toast.success("Purchase order linked.");
                              setSelectedPoId("");
                            },
                          }
                        );
                      }}
                      className="h-9 px-4 rounded-xl bg-slate-900 text-white font-bold cursor-pointer"
                    >
                      Link PO
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "methodology" && (
              <ProjectMethodologyWorkspace projectId={project.id} projectName={project.name} />
            )}

            {activeTab === "milestones" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex-1 max-w-md space-y-1">
                    <div className="flex justify-between font-bold text-slate-700">
                      <span>Milestone Progress</span>
                      <span>{prog.percent}% ({prog.completed}/{prog.total})</span>
                    </div>
                    <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-600 rounded-full transition-all" style={{ width: `${prog.percent}%` }} />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  {(project.milestones || []).length === 0 ? (
                    <div className="p-6 rounded-2xl border border-dashed border-slate-200 text-center text-slate-400">
                      No milestones defined yet. Add one below.
                    </div>
                  ) : (
                    project.milestones.map((m: any) => (
                      <div
                        key={m.id}
                        className="p-3.5 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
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
                            <span className="font-bold text-slate-900">{m.title}</span>
                          </div>
                          {m.due_date && <div className="text-[11px] text-slate-400 mt-0.5">Due: {m.due_date}</div>}
                        </div>
                        <div className="flex items-center gap-1.5">
                          {(["pending", "in_progress", "completed"] as const).map((st) => (
                            <button
                              key={st}
                              type="button"
                              onClick={() =>
                                setMilestoneStatus.mutate(
                                  { milestoneId: m.id, status: st },
                                  { onSuccess: () => toast.success("Milestone updated.") }
                                )
                              }
                              className={cn(
                                "px-2.5 py-1 rounded-lg text-[10px] font-bold capitalize border cursor-pointer",
                                m.status === st
                                  ? "bg-slate-900 text-white border-slate-900"
                                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                              )}
                            >
                              {st.replace("_", " ")}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() =>
                              deleteMilestone.mutate(m.id, { onSuccess: () => toast.success("Milestone deleted.") })
                            }
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!milestoneForm.title.trim()) return;
                    addMilestone.mutate(
                      {
                        projectId: project.id,
                        title: milestoneForm.title.trim(),
                        description: milestoneForm.description,
                        due_date: milestoneForm.due_date || null,
                      },
                      {
                        onSuccess: () => {
                          toast.success("Milestone added.");
                          setMilestoneForm({ title: "", description: "", due_date: "" });
                        },
                      }
                    );
                  }}
                  className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-100"
                >
                  <input
                    value={milestoneForm.title}
                    onChange={(e) => setMilestoneForm({ ...milestoneForm, title: e.target.value })}
                    placeholder="Milestone title..."
                    className="sm:col-span-2 h-9 px-3 rounded-xl border border-slate-200"
                  />
                  <input
                    type="date"
                    value={milestoneForm.due_date}
                    onChange={(e) => setMilestoneForm({ ...milestoneForm, due_date: e.target.value })}
                    className="h-9 px-3 rounded-xl border border-slate-200"
                  />
                  <button
                    type="submit"
                    disabled={addMilestone.isPending}
                    className="h-9 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
                  >
                    + Add Milestone
                  </button>
                </form>
              </div>
            )}

            {activeTab === "tasks" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-500">
                    {(project.tasks || []).length} task(s) assigned to this project
                  </span>
                  <div className="flex items-center bg-slate-100 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setTaskView("list")}
                      className={cn(
                        "px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer",
                        taskView === "list" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500"
                      )}
                    >
                      Table / List
                    </button>
                    <button
                      type="button"
                      onClick={() => setTaskView("kanban")}
                      className={cn(
                        "px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer",
                        taskView === "kanban" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500"
                      )}
                    >
                      Kanban Board
                    </button>
                  </div>
                </div>

                {(project.tasks || []).length === 0 ? (
                  <div className="p-6 rounded-2xl border border-dashed border-slate-200 text-center text-slate-400">
                    No tasks assigned to this project yet.
                  </div>
                ) : taskView === "kanban" ? (
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    {["assigned", "in_progress", "completed", "verified"].map((st) => {
                      const colTasks = (project.tasks || []).filter(
                        (t: any) => String(t.status || "").toLowerCase() === st
                      );
                      return (
                        <div key={st} className="p-3 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 min-h-[180px]">
                          <div className="text-[10px] font-black uppercase text-slate-500 flex items-center justify-between">
                            <span>{st.replace("_", " ")}</span>
                            <span>{colTasks.length}</span>
                          </div>
                          {colTasks.map((t: any) => (
                            <div key={t.id} className="p-2.5 rounded-xl bg-white border border-slate-200 space-y-1">
                              <div className="font-bold text-slate-900">{t.title}</div>
                              <div className="text-[11px] text-slate-500">{t.technician_name || "Unassigned"}</div>
                              <div className="text-[10px] text-slate-400">{t.schedule_cadence} · {t.report_count || 0} reports</div>
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
                    {project.tasks.map((t: any) => (
                      <div key={t.id} className="px-4 py-3 flex items-center justify-between">
                        <div>
                          <div className="font-bold text-slate-900">{t.title}</div>
                          <div className="text-[11px] text-slate-400">
                            Technician: {t.technician_name || "Unassigned"} · {t.schedule_cadence} · {t.report_count || 0} report(s)
                          </div>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px] uppercase">
                          {t.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!taskForm.title.trim()) return;
                    addProjectTask.mutate(
                      {
                        projectId: project.id,
                        title: taskForm.title.trim(),
                        assigned_to: taskForm.assigned_to ? Number(taskForm.assigned_to) : null,
                        schedule_cadence: taskForm.schedule_cadence,
                        start_date: taskForm.start_date || null,
                      },
                      {
                        onSuccess: () => {
                          toast.success("Task assigned to project.");
                          setTaskForm({ title: "", assigned_to: "", schedule_cadence: "one_off", start_date: "" });
                        },
                      }
                    );
                  }}
                  className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-100"
                >
                  <input
                    value={taskForm.title}
                    onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                    placeholder="New task title..."
                    className="sm:col-span-2 h-9 px-3 rounded-xl border border-slate-200"
                  />
                  <select
                    value={taskForm.assigned_to}
                    onChange={(e) => setTaskForm({ ...taskForm, assigned_to: e.target.value })}
                    className="h-9 px-3 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="">Technician...</option>
                    {employeeList.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.full_name || `${emp.first_name || ""} ${emp.last_name || ""}`.trim()}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    disabled={addProjectTask.isPending}
                    className="h-9 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
                  >
                    + Assign Task
                  </button>
                </form>
              </div>
            )}

            {activeTab === "work_plans" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-black text-slate-800 uppercase text-[10px] tracking-wider">
                    Project Work Plans ({projectWorkPlans.length})
                  </h3>
                  <Link
                    to="/field-service/work-plans"
                    className="h-8 px-3 rounded-xl bg-indigo-600 text-white font-bold inline-flex items-center gap-1.5"
                  >
                    Manage Work Plans
                  </Link>
                </div>
                {projectWorkPlans.length === 0 ? (
                  <div className="p-6 rounded-2xl border border-dashed border-slate-200 text-center text-slate-400">
                    No work plans submitted for this project yet.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {projectWorkPlans.map((wp: any) => (
                      <div key={wp.id} className="p-4 rounded-2xl border border-slate-200 flex items-center justify-between gap-3">
                        <div>
                          <div className="font-bold text-slate-900">{wp.title}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {wp.start_date} → {wp.end_date} · {(wp.day_by_day_plan || []).length} planned day(s)
                          </div>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold text-[10px] uppercase">
                          {wp.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "facilitations" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-black text-slate-800 uppercase text-[10px] tracking-wider">
                    Project Facilitation Requests ({projectFacilitations.length})
                  </h3>
                  <Link
                    to="/field-service/facilitations"
                    className="h-8 px-3 rounded-xl bg-emerald-600 text-white font-bold inline-flex items-center gap-1.5"
                  >
                    Open Facilitation Centre
                  </Link>
                </div>
                {projectFacilitations.length === 0 ? (
                  <div className="p-6 rounded-2xl border border-dashed border-slate-200 text-center text-slate-400">
                    No facilitation requests linked to this project&apos;s tasks yet.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
                    {projectFacilitations.map((f: any) => (
                      <div key={f.id} className="px-4 py-3 flex items-center justify-between gap-3">
                        <div>
                          <div className="font-bold text-slate-900">
                            {f.budget_type_name} — {f.employee_name}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {f.start_date} · {f.days_assigned} day(s) @ KES {Number(f.daily_rate || 0).toLocaleString()}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-mono font-bold text-slate-900">
                            KES {Number(f.total_amount || 0).toLocaleString()}
                          </div>
                          <span className="text-[10px] font-bold uppercase text-indigo-700">{f.status}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "updates" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-black text-slate-800 uppercase text-[10px] tracking-wider">
                    Team Lead Updates &amp; Field Reports ({projectUpdates.length})
                  </h3>
                  <Link
                    to="/projects/$projectId/updates"
                    params={{ projectId }}
                    className="h-8 px-3 rounded-xl bg-teal-700 text-white font-bold inline-flex items-center gap-1.5"
                  >
                    <ScanText className="size-3.5" /> Submit Update / OCR
                  </Link>
                </div>
                {projectUpdates.length === 0 ? (
                  <div className="p-6 rounded-2xl border border-dashed border-slate-200 text-center text-slate-400">
                    No project update reports submitted yet.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {projectUpdates.slice(0, 8).map((u: any) => (
                      <div key={u.id} className="p-4 rounded-2xl border border-slate-200 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900">{u.title}</span>
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                            {u.status}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500">{u.report_date} · {u.submitted_by_name || "Team Lead"}</div>
                        {u.work_summary && <p className="text-slate-700 mt-1">{u.work_summary}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "financials" && (
              <div className="space-y-4">
                <h3 className="font-black text-slate-800 uppercase text-[10px] tracking-wider">
                  Budget vs. Actual Financial Analysis
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {[
                    { label: "Contract / LPO Value", val: fin.contract_value ?? project.estimated_cost ?? 0 },
                    { label: "Estimated Project Budget", val: fin.estimated_cost ?? project.estimated_cost ?? 0 },
                    { label: "Supplier PO Costs", val: fin.supplier_po_cost ?? 0 },
                    { label: "Facilitation Expenditure", val: fin.facilitation_cost ?? 0 },
                    { label: "Total Actual Cost", val: fin.actual_cost ?? 0 },
                    { label: "Customer Invoiced Total", val: fin.invoiced_total ?? 0 },
                    { label: "Amount Collected", val: fin.collected_total ?? 0 },
                    {
                      label: "Outstanding Balance",
                      val: Math.max(0, Number(fin.invoiced_total ?? 0) - Number(fin.collected_total ?? 0)),
                    },
                    { label: "Project Margin", val: fin.margin ?? 0 },
                  ].map((row) => (
                    <div key={row.label} className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/70">
                      <div className="text-[10px] font-bold uppercase text-slate-400">{row.label}</div>
                      <div className="text-lg font-black text-slate-900 mt-1 tabular-nums">
                        KES {Number(row.val || 0).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "dispatch" && (
              <div className="max-w-xl space-y-3">
                <h3 className="font-black text-slate-800 uppercase text-[10px] tracking-wider flex items-center gap-1.5">
                  <Send className="size-3.5" /> Send Out / Site Dispatch
                </h3>
                {project.dispatched_at && (
                  <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 text-purple-800">
                    Dispatched at: <strong>{String(project.dispatched_at).slice(0, 16)}</strong>
                    {project.dispatch_notes && <div className="mt-1">{project.dispatch_notes}</div>}
                  </div>
                )}
                <textarea
                  rows={3}
                  value={dispatchNotes}
                  onChange={(e) => setDispatchNotes(e.target.value)}
                  placeholder="Dispatch notes or delivery instructions..."
                  className="w-full p-3 rounded-xl border border-slate-200"
                />
                <button
                  type="button"
                  onClick={() =>
                    sendOutProject.mutate(
                      { projectId: project.id, dispatch_notes: dispatchNotes || "Dispatched to site" },
                      {
                        onSuccess: () => {
                          toast.success("Project marked as dispatched.");
                          setDispatchNotes("");
                        },
                      }
                    )
                  }
                  className="h-10 px-5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Truck className="size-4" /> Send Out Project
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
