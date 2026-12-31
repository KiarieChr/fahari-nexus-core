import React, { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Wrench,
  Users,
  Calendar,
  ClipboardCheck,
  Plus,
  X,
  FileText,
  Wifi,
  Wind,
  CheckCircle2,
  Loader2,
  UserPlus,
  Clock,
  Eye,
  Search,
  LayoutGrid,
  List,
  FolderKanban,
  ClipboardList,
  Wallet,
} from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useServiceTeams,
  useCreateServiceTeam,
  useAddTeamMember,
  useServiceTaskCategories,
  useCreateServiceTaskCategory,
  useDeleteServiceTaskCategory,
  useServiceTasks,
  useCreateServiceTask,
  useSubmitFieldReport,
  useFieldReports,
  useServiceContracts,
  useCreateServiceContract,
  useGenerateContractInvoice,
  useStaffOverview,
  useStaffDrilldown,
  useBudgetTypes,
  useCreateBudgetType,
  useDeleteBudgetType,
  useTaskFacilitations,
  useCreateTaskFacilitation,
  useApproveFacilitation,
  useClientsDirectory,
  useProjects,
  useProjectPurchaseOrders,
  useUpdateProjectStatus,
  useSendOutProject,
  useLinkProjectPO,
} from "@/lib/api-field-service";
import { useEmployees } from "@/lib/api-hooks";
import { api } from "@/lib/api";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/field-service/dispatch")({
  head: () => ({ meta: [{ title: "Teams & Field Dispatch — Fahari Nexus" }] }),
  component: FieldServicePage,
});

function FieldServicePage() {
  const [activeTab, setActiveTab] = useState<"tasks" | "projects" | "teams" | "members" | "facilitations" | "reports" | "contracts">("tasks");
  const [cadenceFilter, setCadenceFilter] = useState<string>("all");
  const [taskView, setTaskView] = useState<"table" | "schedule">("table");
  const [taskTeamFilter, setTaskTeamFilter] = useState<string>("all");
  const [taskSearch, setTaskSearch] = useState("");
  const [selectedTaskDrawer, setSelectedTaskDrawer] = useState<any>(null);
  const [memberSearch, setMemberSearch] = useState("");
  const [clockFilter, setClockFilter] = useState<"all" | "clocked_in" | "not_clocked_in">("all");
  const [drilldownEmpId, setDrilldownEmpId] = useState<number | null>(null);

  const { data: teams = [], isLoading: loadingTeams } = useServiceTeams();
  const { data: categories = [] } = useServiceTaskCategories();
  const { data: tasks = [], isLoading: loadingTasks } = useServiceTasks();
  const { data: reports = [] } = useFieldReports();
  const { data: contracts = [] } = useServiceContracts();
  const { data: clientsDirectory = [] } = useClientsDirectory();
  const { data: projects = [] } = useProjects();
  const { data: purchaseOrders = [] } = useProjectPurchaseOrders();
  const updateProjectStatus = useUpdateProjectStatus();
  const sendOutProject = useSendOutProject();
  const linkProjectPO = useLinkProjectPO();

  const [dispatchProject, setDispatchProject] = useState<any>(null);
  const [dispatchNotes, setDispatchNotes] = useState("");
  const [selectedPOIds, setSelectedPOIds] = useState<number[]>([]);
  const { data: staffOverview, isLoading: loadingStaff } = useStaffOverview();
  const { data: staffDetail, isLoading: loadingStaffDetail } = useStaffDrilldown(drilldownEmpId);
  const { data: budgetTypes = [] } = useBudgetTypes();
  const createBudgetType = useCreateBudgetType();
  const deleteBudgetType = useDeleteBudgetType();
  const { data: facilitations = [] } = useTaskFacilitations();
  const createFacilitation = useCreateTaskFacilitation();
  const approveFacilitation = useApproveFacilitation();

  const [isBudgetTypeModal, setIsBudgetTypeModal] = useState(false);
  const [btForm, setBtForm] = useState({ name: "", rate_mode: "per_day" as "per_day" | "flat", default_rate: "" });
  const [isFacModal, setIsFacModal] = useState(false);
  const [facForm, setFacForm] = useState({ task: "", employee: "", budget_type: "", days_assigned: 1, daily_rate: "", notes: "" });
  const { data: empData } = useEmployees();
  const employees = Array.isArray(empData) ? empData : empData?.results || [];

  const createTeam = useCreateServiceTeam();
  const addMember = useAddTeamMember();
  const createCategory = useCreateServiceTaskCategory();
  const deleteCategory = useDeleteServiceTaskCategory();
  const createTask = useCreateServiceTask();
  const submitReport = useSubmitFieldReport();
  const createContract = useCreateServiceContract();
  const generateContractInvoice = useGenerateContractInvoice();

  const [isContractModal, setIsContractModal] = useState(false);
  const [contractForm, setContractForm] = useState({
    client_key: "",
    client_name: "",
    service_plan_name: "",
    category_label: "",
    billing_cycle: "monthly" as "one_off" | "monthly" | "quarterly" | "annual",
    recurring_amount: "",
    installation_fee: "",
    team: "",
    team_lead: "",
    assigned_to: "",
  });

  const [isCatModal, setIsCatModal] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatDesc, setNewCatDesc] = useState("");

  const [isTeamModal, setIsTeamModal] = useState(false);
  const qc = useQueryClient();
  const [teamForm, setTeamForm] = useState({ name: "", specialty: "", lead: "" });

  const [isTaskModal, setIsTaskModal] = useState(false);
  const [taskForm, setTaskForm] = useState({
    title: "",
    project: "",
    team: "",
    assigned_to: "",
    client_key: "",
    customer_name: "",
    site_address: "",
    task_category: "",
    service_category: "",
    schedule_cadence: "daily" as "daily" | "weekly" | "monthly" | "one_off",
    start_date: "",
    end_date: "",
    description: "",
    responsibilities: "",
    require_approval: false,
    notify_email: true,
  });

  const [reportTask, setReportTask] = useState<any>(null);
  const [reportForm, setReportForm] = useState({
    work_summary: "",
    readings_notes: "",
    parts_used_notes: "",
    customer_signoff: "",
  });

  const [memberTeamId, setMemberTeamId] = useState<number | null>(null);
  const [memberEmpId, setMemberEmpId] = useState<string>("");
  const [memberRole, setMemberRole] = useState<string>("Field Technician");

  const filteredTasks = useMemo(() => {
    if (cadenceFilter === "all") return tasks;
    return tasks.filter((t: any) => t.schedule_cadence === cadenceFilter);
  }, [tasks, cadenceFilter]);

  const filteredMembers = useMemo(() => {
    const list = staffOverview?.members || [];
    const q = memberSearch.trim().toLowerCase();
    return list.filter((m: any) => {
      const matchesClock =
        clockFilter === "all" ||
        (clockFilter === "clocked_in" && m.attendance_today?.is_clocked_in) ||
        (clockFilter === "not_clocked_in" && !m.attendance_today?.is_clocked_in);
      const matchesQ =
        !q ||
        (m.employee_name || "").toLowerCase().includes(q) ||
        (m.designation || "").toLowerCase().includes(q) ||
        (m.teams || []).some((t: any) => (t.team_name || "").toLowerCase().includes(q));
      return matchesClock && matchesQ;
    });
  }, [staffOverview, memberSearch, clockFilter]);

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createTeam.mutateAsync({
        name: teamForm.name,
        specialty: teamForm.specialty,
        lead: teamForm.lead ? Number(teamForm.lead) : null,
      });
      toast.success("Service team created");
      setIsTeamModal(false);
      setTeamForm({ name: "", specialty: "Fibre & Network", lead: "" });
    } catch {
      toast.error("Failed to create team");
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosenCat = categories.find((c: any) => String(c.id) === String(taskForm.task_category));
    const chosenClient = clientsDirectory.find((c: any) => c.key === taskForm.client_key);
    try {
      await createTask.mutateAsync({
        title: taskForm.title,
        project: taskForm.project ? Number(taskForm.project) : null,
        team: taskForm.team ? Number(taskForm.team) : null,
        assigned_to: taskForm.assigned_to ? Number(taskForm.assigned_to) : null,
        client: chosenClient?.client_id || null,
        customer: chosenClient?.customer_id || null,
        customer_name: chosenClient?.name || taskForm.customer_name,
        site_address: taskForm.site_address,
        task_category: chosenCat ? chosenCat.id : null,
        service_category: chosenCat ? chosenCat.name : taskForm.service_category || "General",
        schedule_cadence: taskForm.schedule_cadence,
        start_date: taskForm.start_date || undefined,
        end_date: taskForm.end_date || undefined,
        description: taskForm.description,
        responsibilities: taskForm.responsibilities,
        require_approval: taskForm.require_approval,
        notify_email: taskForm.notify_email,
      } as any);
      toast.success(
        taskForm.require_approval
          ? "Task submitted for dispatch approval"
          : taskForm.notify_email
          ? "Task assigned & branded email notification sent"
          : "Technician task assigned"
      );
      setIsTaskModal(false);
      setTaskForm({
        title: "",
        project: "",
        team: "",
        assigned_to: "",
        client_key: "",
        customer_name: "",
        site_address: "",
        task_category: "",
        service_category: "",
        schedule_cadence: "daily",
        start_date: "",
        end_date: "",
        description: "",
        responsibilities: "",
        require_approval: false,
        notify_email: true,
      });
    } catch {
      toast.error("Failed to assign task");
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTask) return;
    try {
      await submitReport.mutateAsync({
        taskId: reportTask.id,
        ...reportForm,
        task_status: "completed",
      });
      toast.success("Field report submitted & task completed");
      setReportTask(null);
      setReportForm({ work_summary: "", readings_notes: "", parts_used_notes: "", customer_signoff: "" });
    } catch {
      toast.error("Failed to submit report");
    }
  };

  return (
    <div className="min-h-screen bg-[#f1f5f9] p-4 sm:p-6 lg:p-8 font-sans text-slate-800">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="size-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Wrench className="size-6 text-sky-400" />
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                Service Provision &amp; Field Operations
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight mt-1">
                Teams, Technician Dispatch &amp; Field Reports
              </h1>
              <p className="text-xs text-slate-500 font-medium">
                Manage Fibre ISP, Automation, Ventilator, and Consultation field teams with daily &amp; weekly task schedules.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Link
              to="/projects"
              className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1.5"
            >
              <FolderKanban className="size-3.5 text-indigo-600" /> Projects
            </Link>
            <Link
              to="/field-service/work-plans"
              className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1.5"
            >
              <ClipboardList className="size-3.5 text-indigo-600" /> Work Plans
            </Link>
            <Link
              to="/field-service/facilitations"
              className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1.5"
            >
              <Wallet className="size-3.5 text-emerald-600" /> Facilitations
            </Link>
            <button
              type="button"
              onClick={() => setIsBudgetTypeModal(true)}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="size-3.5 text-amber-600" /> Budget Types
            </button>
            <button
              type="button"
              onClick={() => setIsCatModal(true)}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="size-3.5 text-sky-600" /> Task Categories
            </button>
            <button
              type="button"
              onClick={() => setIsContractModal(true)}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="size-3.5 text-emerald-600" /> New Contract
            </button>
            <button
              type="button"
              onClick={() => setIsTeamModal(true)}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="size-3.5 text-indigo-600" /> New Team
            </button>
            <button
              type="button"
              onClick={() => setIsTaskModal(true)}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="size-3.5" /> Assign Task
            </button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center"><Users className="size-5" /></div>
            <div><p className="text-[10px] font-bold uppercase text-slate-400">Service Teams</p><p className="text-xl font-black text-slate-900">{teams.length}</p></div>
          </div>
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center"><Calendar className="size-5" /></div>
            <div><p className="text-[10px] font-bold uppercase text-slate-400">Total Tasks</p><p className="text-xl font-black text-slate-900">{tasks.length}</p></div>
          </div>
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><CheckCircle2 className="size-5" /></div>
            <div><p className="text-[10px] font-bold uppercase text-slate-400">Completed</p><p className="text-xl font-black text-slate-900">{tasks.filter((t: any) => t.status === "completed" || t.status === "verified").length}</p></div>
          </div>
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
            <div className="size-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center"><ClipboardCheck className="size-5" /></div>
            <div><p className="text-[10px] font-bold uppercase text-slate-400">Field Reports</p><p className="text-xl font-black text-slate-900">{reports.length}</p></div>
          </div>
        </div>

        {/* Tabs */}
        <div className="inline-flex bg-white border border-slate-200/90 p-1 rounded-2xl shadow-2xs gap-1">
          {[
            { id: "tasks", label: `Dispatch Tasks (${tasks.length})` },
            { id: "projects", label: `Projects & POs (${projects.length})` },
            { id: "teams", label: `Service Teams (${teams.length})` },
            { id: "members", label: `Team Members & Stats (${staffOverview?.summary?.total_staff ?? 0})` },
            { id: "facilitations", label: `Facilitations (${facilitations.length})` },
            { id: "contracts", label: `Contracts & Billing (${contracts.length})` },
            { id: "reports", label: `Field Reports (${reports.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as any)}
              className={cn(
                "px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer",
                activeTab === t.id ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Tasks Tab */}
        {activeTab === "tasks" && (
          <div className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                {[
                  { id: "all", label: "All Cadences" },
                  { id: "daily", label: "Daily Tasks" },
                  { id: "weekly", label: "Weekly Tasks" },
                  { id: "one_off", label: "One-Off" },
                ].map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCadenceFilter(c.id)}
                    className={cn(
                      "px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer",
                      cadenceFilter === c.id ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-600 border-slate-200"
                    )}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <select
                  value={taskTeamFilter}
                  onChange={(e) => setTaskTeamFilter(e.target.value)}
                  className="h-9 px-2.5 rounded-xl border border-slate-200 text-xs bg-white font-semibold text-slate-700"
                >
                  <option value="all">All Teams</option>
                  {teams.map((tm: any) => (
                    <option key={tm.id} value={String(tm.id)}>{tm.name}</option>
                  ))}
                </select>
                <div className="relative w-48">
                  <Search className="size-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={taskSearch}
                    onChange={(e) => setTaskSearch(e.target.value)}
                    placeholder="Search tasks, site..."
                    className="w-full h-9 pl-8 pr-3 rounded-xl border border-slate-200 text-xs bg-white"
                  />
                </div>
                <div className="flex items-center bg-white border border-slate-200 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setTaskView("table")}
                    className={cn(
                      "px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer",
                      taskView === "table" ? "bg-slate-900 text-white" : "text-slate-500"
                    )}
                  >
                    <List className="size-3.5" /> Table
                  </button>
                  <button
                    type="button"
                    onClick={() => setTaskView("schedule")}
                    className={cn(
                      "px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer",
                      taskView === "schedule" ? "bg-slate-900 text-white" : "text-slate-500"
                    )}
                  >
                    <LayoutGrid className="size-3.5" /> Dispatch Board
                  </button>
                </div>
              </div>
            </div>

            {loadingTasks ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
                <Skeleton className="h-10 w-full rounded-xl" />
                <Skeleton className="h-10 w-full rounded-xl" />
                <Skeleton className="h-10 w-full rounded-xl" />
              </div>
            ) : (() => {
              const displayTasks = filteredTasks.filter((t: any) => {
                if (taskTeamFilter !== "all" && String(t.team || "") !== taskTeamFilter) return false;
                if (taskSearch.trim()) {
                  const q = taskSearch.toLowerCase();
                  const hay = `${t.title || ""} ${t.description || ""} ${t.customer_name || ""} ${t.site_address || ""} ${t.technician_name || ""}`.toLowerCase();
                  if (!hay.includes(q)) return false;
                }
                return true;
              });
              if (displayTasks.length === 0) {
                return (
                  <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-xs text-slate-400">
                    No technician tasks match your filter. Click &ldquo;Assign Task&rdquo; to dispatch a daily or weekly job.
                  </div>
                );
              }
              if (taskView === "schedule") {
                return (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {["assigned", "in_progress", "completed"].map((st) => {
                      const col = displayTasks.filter((t: any) =>
                        st === "completed" ? ["completed", "verified"].includes(t.status) : t.status === st
                      );
                      return (
                        <div key={st} className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-3 min-h-[220px]">
                          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                            <span className="text-[11px] font-black uppercase text-slate-600">{st.replace("_", " ")}</span>
                            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">{col.length}</span>
                          </div>
                          <div className="space-y-2.5">
                            {col.map((t: any) => (
                              <div
                                key={t.id}
                                onClick={() => setSelectedTaskDrawer(t)}
                                className="p-3 rounded-xl border border-slate-200 hover:border-indigo-300 bg-slate-50/60 hover:bg-white cursor-pointer space-y-1.5 transition-all"
                              >
                                <div className="font-bold text-xs text-slate-900">{t.title || t.description}</div>
                                <div className="text-[11px] text-slate-500">
                                  {t.technician_name || "Unassigned"} · {t.team_name || "No Team"}
                                </div>
                                <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
                                  <span>{t.start_date || t.schedule_cadence}</span>
                                  <span className="font-bold text-indigo-600">Inspect →</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              }
              return (
              <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-400">
                    <tr>
                      <th className="py-3 px-4">Task / Site</th>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-4">Cadence</th>
                      <th className="py-3 px-4">Team / Technician</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Field Report</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {displayTasks.map((t: any) => (
                      <tr
                        key={t.id}
                        onClick={() => setSelectedTaskDrawer(t)}
                        className="hover:bg-slate-50/70 cursor-pointer"
                      >
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900">{t.title || t.description}</div>
                          <div className="text-[11px] text-slate-500">
                            {t.customer_name || "Internal"} {t.site_address ? `• ${t.site_address}` : ""}
                          </div>
                        </td>
                        <td className="py-3 px-4 capitalize text-slate-600">
                          <span className="inline-flex items-center gap-1 font-semibold">
                            {t.task_category_name || String(t.service_category || "General").replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className="py-3 px-4 uppercase font-bold text-[10px]">{t.schedule_cadence}</td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-800">{t.technician_name || "Unassigned"}</div>
                          <div className="text-[10px] text-slate-400">{t.team_name || "No Team"}</div>
                        </td>
                        <td className="py-3 px-4">
                          <span className={cn(
                            "px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase",
                            t.status === "completed" || t.status === "verified"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-amber-50 text-amber-700 border-amber-200"
                          )}>
                            {t.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setReportTask(t);
                            }}
                            className="px-3 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-bold hover:bg-indigo-100 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <FileText className="size-3" /> Submit Report
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              );
            })()}
          </div>
        )}

        {/* Slide-Over Task Detail Drawer */}
        <Sheet open={Boolean(selectedTaskDrawer)} onOpenChange={(open) => !open && setSelectedTaskDrawer(null)}>
          <SheetContent className="sm:max-w-md overflow-y-auto">
            {selectedTaskDrawer && (
              <div className="space-y-5 text-xs">
                <SheetHeader>
                  <SheetTitle className="text-base font-black text-slate-900">
                    {selectedTaskDrawer.title || "Task Details"}
                  </SheetTitle>
                  <SheetDescription>
                    {selectedTaskDrawer.team_name || "Field Dispatch"} · {selectedTaskDrawer.schedule_cadence}
                  </SheetDescription>
                </SheetHeader>
                <div className="space-y-3">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-bold">Technician</span>
                      <span className="font-bold text-slate-800">{selectedTaskDrawer.technician_name || "Unassigned"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-bold">Client / Site</span>
                      <span className="font-semibold text-slate-700">{selectedTaskDrawer.customer_name || "Internal"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-bold">Schedule</span>
                      <span className="font-semibold text-slate-700">
                        {selectedTaskDrawer.start_date || "Unscheduled"}
                        {selectedTaskDrawer.iso_week_label ? ` (${selectedTaskDrawer.iso_week_label})` : ""}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-bold">Status / Approval</span>
                      <span className="uppercase font-bold text-indigo-700">
                        {selectedTaskDrawer.status} • {selectedTaskDrawer.approval_status || "approved"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400 font-bold">Staff Acknowledgement</span>
                      <span className="font-semibold text-slate-700">
                        {selectedTaskDrawer.acknowledged_at ? `Ack (${String(selectedTaskDrawer.acknowledged_at).slice(0, 10)})` : "Pending Ack"}
                      </span>
                    </div>
                  </div>
                  {(selectedTaskDrawer.responsibilities || selectedTaskDrawer.description) && (
                    <div className="p-3.5 rounded-xl border border-slate-200 space-y-2">
                      {selectedTaskDrawer.responsibilities && (
                        <div>
                          <p className="text-[10px] font-bold uppercase text-indigo-600 mb-1">Assigned Responsibilities</p>
                          <p className="text-slate-700 leading-relaxed whitespace-pre-line">{selectedTaskDrawer.responsibilities}</p>
                        </div>
                      )}
                      {selectedTaskDrawer.description && (
                        <div>
                          <p className="text-[10px] font-bold uppercase text-slate-400 mb-1">Scope / Instructions</p>
                          <p className="text-slate-700 leading-relaxed">{selectedTaskDrawer.description}</p>
                        </div>
                      )}
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {selectedTaskDrawer.approval_status === "pending" && (
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const { data } = await api.post(`/api/v1/field-service/tasks/${selectedTaskDrawer.id}/approve-dispatch/`, { notify_email: true });
                            setSelectedTaskDrawer(data);
                            qc.invalidateQueries({ queryKey: ["field-service"] });
                            toast.success("Dispatch approved & staff notified via email.");
                          } catch (err: any) {
                            toast.error(err?.response?.data?.error || "Approval failed.");
                          }
                        }}
                        className="h-9 px-3.5 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer"
                      >
                        Approve &amp; Dispatch
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await api.post(`/api/v1/field-service/tasks/${selectedTaskDrawer.id}/notify-email/`);
                          toast.success("Branded assignment email sent to staff.");
                        } catch (err: any) {
                          toast.error(err?.response?.data?.error || "Failed to send assignment email.");
                        }
                      }}
                      className="h-9 px-3.5 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold cursor-pointer"
                    >
                      Email Staff
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReportTask(selectedTaskDrawer);
                        setSelectedTaskDrawer(null);
                      }}
                      className="flex-1 h-9 rounded-xl bg-indigo-600 text-white font-bold cursor-pointer"
                    >
                      Submit Field Report
                    </button>
                    {selectedTaskDrawer.project && (
                      <Link
                        to="/projects/$projectId"
                        params={{ projectId: String(selectedTaskDrawer.project) }}
                        className="h-9 px-3.5 rounded-xl border border-slate-200 font-bold text-slate-700 inline-flex items-center"
                      >
                        Open Project →
                      </Link>
                    )}
                  </div>

                  {/* Field Reports & Supervisor Review */}
                  <div className="pt-3 border-t border-slate-200 space-y-2">
                    <p className="text-[10px] font-bold uppercase text-slate-400">
                      Field Reports ({reports.filter((r: any) => r.task === selectedTaskDrawer.id).length})
                    </p>
                    {reports.filter((r: any) => r.task === selectedTaskDrawer.id).length === 0 ? (
                      <p className="text-slate-400 italic">No reports submitted yet.</p>
                    ) : (
                      reports
                        .filter((r: any) => r.task === selectedTaskDrawer.id)
                        .map((r: any) => (
                          <div key={r.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-slate-800">{r.technician_name || "Technician"}</span>
                              <span className={cn(
                                "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase",
                                r.review_status === "approved"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : r.review_status === "correction_requested"
                                  ? "bg-red-50 text-red-700"
                                  : "bg-amber-50 text-amber-700"
                              )}>
                                {r.review_status || "pending"}
                              </span>
                            </div>
                            <p className="text-slate-700">{r.work_summary}</p>
                            {r.readings_notes && <p className="text-[11px] text-slate-500">Readings: {r.readings_notes}</p>}
                            {r.review_status !== "approved" && (
                              <div className="flex gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await api.post(`/api/v1/field-service/reports/${r.id}/review/`, { review_status: "approved" });
                                    qc.invalidateQueries({ queryKey: ["field-service"] });
                                    toast.success("Field report approved.");
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold"
                                >
                                  Approve Report
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await api.post(`/api/v1/field-service/reports/${r.id}/review/`, {
                                      review_status: "correction_requested",
                                      review_notes: "Please update readings / details.",
                                    });
                                    qc.invalidateQueries({ queryKey: ["field-service"] });
                                    toast.info("Returned for correction.");
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-800 text-[10px] font-bold"
                                >
                                  Request Correction
                                </button>
                              </div>
                            )}
                          </div>
                        ))
                    )}
                  </div>
                </div>
              </div>
            )}
          </SheetContent>
        </Sheet>

        {/* Projects & Purchase Orders Tab */}
        {activeTab === "projects" && (
          <div className="space-y-4">
            <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-400">
                  <tr>
                    <th className="py-3 px-4">Project</th>
                    <th className="py-3 px-4">Team Lead</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Purchase Orders (POs)</th>
                    <th className="py-3 px-4 text-right">Send Out / Dispatch</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {projects.length === 0 ? (
                    <tr><td colSpan={5} className="py-10 text-center text-slate-400">No projects yet. Create a Service Contract / Deal to generate a Project.</td></tr>
                  ) : (
                    projects.map((p: any) => (
                      <tr key={p.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900">{p.name}</div>
                          <div className="text-[10px] text-slate-400">{p.task_count} task(s) • Est. KES {Number(p.estimated_cost || 0).toLocaleString()}</div>
                        </td>
                        <td className="py-3 px-4 font-semibold text-slate-700">{p.team_lead_name || "Unassigned"}</td>
                        <td className="py-3 px-4">
                          <select
                            value={p.status || "pending"}
                            onChange={async (e) => {
                              await updateProjectStatus.mutateAsync({ projectId: p.id, status: e.target.value });
                              toast.success("Project status updated");
                            }}
                            className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 text-[11px] font-bold"
                          >
                            <option value="pending">Pending</option>
                            <option value="in_progress">In Progress</option>
                            <option value="on_hold">On Hold</option>
                            <option value="completed">Completed</option>
                            <option value="dispatched">Sent Out / Dispatched</option>
                          </select>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex flex-wrap gap-1 mb-1.5">
                            {(p.purchase_orders || []).map((po: any) => (
                              <span key={po.id} className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-mono font-bold">
                                {po.po_number} ({po.status})
                              </span>
                            ))}
                          </div>
                          <select
                            defaultValue=""
                            onChange={async (e) => {
                              if (!e.target.value) return;
                              await linkProjectPO.mutateAsync({ projectId: p.id, purchase_id: Number(e.target.value) });
                              toast.success("Purchase Order linked to project");
                              e.target.value = "";
                            }}
                            className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-[10px] font-semibold text-slate-600"
                          >
                            <option value="">+ Link Purchase Order...</option>
                            {purchaseOrders.map((po: any) => (
                              <option key={po.id} value={po.id}>
                                {po.po_number} — {po.supplier_name} (KES {Number(po.total).toLocaleString()})
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setDispatchProject(p);
                              setDispatchNotes(p.dispatch_notes || "");
                              setSelectedPOIds((p.purchase_orders || []).map((x: any) => x.id));
                            }}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                          >
                            {p.status === "dispatched" ? "Dispatched ✓" : "Send Out Project"}
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Teams Tab */}
        {activeTab === "teams" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {loadingTeams ? (
              <div className="col-span-full p-12 text-center"><Loader2 className="size-6 animate-spin mx-auto text-indigo-600" /></div>
            ) : teams.length === 0 ? (
              <div className="col-span-full bg-white border border-slate-200 rounded-2xl p-12 text-center text-xs text-slate-400">
                No service teams created yet.
              </div>
            ) : (
              teams.map((team: any) => (
                <div key={team.id} className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-sm font-black text-slate-900">{team.name}</h3>
                      <p className="text-[11px] text-slate-500">{team.specialty} • Lead: {team.lead_name || "Unassigned"}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMemberTeamId(memberTeamId === team.id ? null : team.id)}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-bold hover:bg-slate-200 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <UserPlus className="size-3" /> Add Technician
                    </button>
                  </div>

                  {memberTeamId === team.id && (
                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100 text-xs">
                      <select value={memberEmpId} onChange={(e) => setMemberEmpId(e.target.value)} className="flex-1 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5 font-bold">
                        <option value="">Select Employee...</option>
                        {employees.map((emp: any) => (
                          <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</option>
                        ))}
                      </select>
                      <input
                        value={memberRole}
                        onChange={(e) => setMemberRole(e.target.value)}
                        placeholder="Role"
                        className="w-28 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1.5"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          if (!memberEmpId) return;
                          await addMember.mutateAsync({ team: team.id, employee: Number(memberEmpId), role_title: memberRole });
                          setMemberEmpId("");
                          setMemberTeamId(null);
                          toast.success("Technician added to team");
                        }}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-bold cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                    {(team.members || []).length === 0 ? (
                      <span className="text-[11px] text-slate-400">No technicians assigned to this team yet.</span>
                    ) : (
                      (team.members || []).map((m: any) => (
                        <span key={m.id} className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-bold">
                          {m.employee_name} ({m.role_title})
                        </span>
                      ))
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Team Members & Staff Stats Tab */}
        {activeTab === "members" && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
                <p className="text-[10px] font-bold uppercase text-slate-400">Total Staff / Technicians</p>
                <p className="text-xl font-black text-slate-900 mt-1">{staffOverview?.summary?.total_staff ?? 0}</p>
              </div>
              <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
                <p className="text-[10px] font-bold uppercase text-emerald-600">Clocked In Today</p>
                <p className="text-xl font-black text-emerald-700 mt-1">{staffOverview?.summary?.clocked_in_today ?? 0}</p>
              </div>
              <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
                <p className="text-[10px] font-bold uppercase text-amber-600">Active Assignments</p>
                <p className="text-xl font-black text-amber-700 mt-1">{staffOverview?.summary?.active_assignments ?? 0}</p>
              </div>
              <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
                <p className="text-[10px] font-bold uppercase text-indigo-600">Completed Tasks</p>
                <p className="text-xl font-black text-indigo-700 mt-1">{staffOverview?.summary?.completed_tasks ?? 0}</p>
              </div>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px] max-w-sm">
                <Search className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={memberSearch}
                  onChange={(e) => setMemberSearch(e.target.value)}
                  placeholder="Search technician, role, or team..."
                  className="w-full h-9 pl-9 pr-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium"
                />
              </div>
              <div className="flex items-center gap-1.5">
                {[
                  { id: "all", label: "All Staff" },
                  { id: "clocked_in", label: "Clocked In" },
                  { id: "not_clocked_in", label: "Not Clocked In" },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setClockFilter(f.id as any)}
                    className={cn(
                      "px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer",
                      clockFilter === f.id ? "bg-slate-900 text-white border-slate-900" : "bg-slate-50 text-slate-600 border-slate-200"
                    )}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-400">
                  <tr>
                    <th className="py-3 px-4">Staff Member</th>
                    <th className="py-3 px-4">Assigned Teams</th>
                    <th className="py-3 px-4">Clock-In Status</th>
                    <th className="py-3 px-4 text-center">Active</th>
                    <th className="py-3 px-4 text-center">Completed</th>
                    <th className="py-3 px-4 text-center">Reports</th>
                    <th className="py-3 px-4 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loadingStaff ? (
                    <tr><td colSpan={7} className="py-10 text-center"><Loader2 className="size-5 animate-spin mx-auto text-indigo-600" /></td></tr>
                  ) : filteredMembers.length === 0 ? (
                    <tr><td colSpan={7} className="py-10 text-center text-slate-400">No team members match your filter.</td></tr>
                  ) : (
                    filteredMembers.map((m: any) => (
                      <tr key={m.employee_id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <div className="font-bold text-slate-900">{m.employee_name}</div>
                          <div className="text-[10px] text-slate-500">{m.designation} • {m.department}</div>
                        </td>
                        <td className="py-3 px-4">
                          {m.teams?.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {m.teams.map((tm: any) => (
                                <span key={tm.team_id} className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold">
                                  {tm.team_name} ({tm.role_title})
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-slate-400 text-[11px]">Unassigned</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          {m.attendance_today?.is_clocked_in ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                              <Clock className="size-3" /> In @ {m.attendance_today.clock_in_time}
                            </span>
                          ) : m.attendance_today?.clocked_out ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 text-[10px] font-bold">
                              Out @ {m.attendance_today.clock_out_time}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">
                              Not Clocked In
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center font-mono font-bold text-amber-700">{m.stats?.active_tasks ?? 0}</td>
                        <td className="py-3 px-4 text-center font-mono font-bold text-emerald-700">{m.stats?.completed_tasks ?? 0}</td>
                        <td className="py-3 px-4 text-center font-mono font-bold text-slate-700">{m.stats?.reports_submitted ?? 0}</td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => setDrilldownEmpId(m.employee_id)}
                            className="px-3 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-bold hover:bg-indigo-100 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="size-3" /> Drill Down
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Facilitations & Task Budgets Tab */}
        {activeTab === "facilitations" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-500 font-medium">
                Day-based staff facilitation allowances using business-defined budget types. Approving creates a linked Expenditure.
              </p>
              <button
                type="button"
                onClick={() => setIsFacModal(true)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="size-3.5" /> Request Facilitation
              </button>
            </div>
            <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-400">
                  <tr>
                    <th className="py-3 px-4">Staff Member</th>
                    <th className="py-3 px-4">Task</th>
                    <th className="py-3 px-4">Budget Type</th>
                    <th className="py-3 px-4 text-center">Days</th>
                    <th className="py-3 px-4 text-right">Rate</th>
                    <th className="py-3 px-4 text-right">Total (KES)</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {facilitations.length === 0 ? (
                    <tr><td colSpan={8} className="py-10 text-center text-slate-400">No task facilitations requested yet.</td></tr>
                  ) : (
                    facilitations.map((f: any) => (
                      <tr key={f.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 font-bold text-slate-900">{f.employee_name}</td>
                        <td className="py-3 px-4">{f.task_title || `Task #${f.task}`}</td>
                        <td className="py-3 px-4">{f.budget_type_name}</td>
                        <td className="py-3 px-4 text-center font-mono">{f.days_assigned}</td>
                        <td className="py-3 px-4 text-right font-mono">{Number(f.daily_rate).toLocaleString()}</td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">{Number(f.total_amount).toLocaleString()}</td>
                        <td className="py-3 px-4">
                          <span className={cn(
                            "px-2 py-0.5 rounded-full text-[10px] font-bold border uppercase",
                            f.status === "Approved" || f.status === "Disbursed"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-amber-50 text-amber-700 border-amber-200"
                          )}>
                            {f.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          {f.status === "Pending" && (
                            <button
                              type="button"
                              onClick={async () => {
                                await approveFacilitation.mutateAsync(f.id);
                                toast.success("Facilitation approved & linked to Expenses");
                              }}
                              className="px-3 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold hover:bg-emerald-100 cursor-pointer"
                            >
                              Approve
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Contracts Tab */}
        {activeTab === "contracts" && (
          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-400">
                <tr>
                  <th className="py-3 px-4">Contract #</th>
                  <th className="py-3 px-4">Client</th>
                  <th className="py-3 px-4">Project &amp; Plan</th>
                  <th className="py-3 px-4">Team Lead / Staff</th>
                  <th className="py-3 px-4">Cycle</th>
                  <th className="py-3 px-4 text-right">Amount (KES)</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {contracts.length === 0 ? (
                  <tr><td colSpan={7} className="py-10 text-center text-slate-400">No service contracts created yet.</td></tr>
                ) : (
                  contracts.map((c: any) => (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">{c.contract_number}</td>
                      <td className="py-3 px-4 font-bold">{c.client_name}</td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{c.project_name || c.service_plan_name}</div>
                        <div className="text-[10px] text-slate-400">{c.category_label}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800">{c.team_lead_name ? `Lead: ${c.team_lead_name}` : "No Lead"}</div>
                        <div className="text-[10px] text-slate-400">{c.assigned_to_name ? `Staff: ${c.assigned_to_name}` : c.team_name || "—"}</div>
                      </td>
                      <td className="py-3 px-4 uppercase font-bold text-[10px]">{c.billing_cycle}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold">{Number(c.recurring_amount || 0).toLocaleString()}</td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              const res = await generateContractInvoice.mutateAsync({ contractId: c.id });
                              toast.success(`Issued ${res.invoice_number} (KES ${Number(res.total).toLocaleString()}) & posted to GL`);
                            } catch {
                              toast.error("Failed to generate invoice");
                            }
                          }}
                          className="px-3 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold hover:bg-emerald-100 cursor-pointer"
                        >
                          Generate Invoice
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Reports Tab */}
        {activeTab === "reports" && (
          <div className="bg-white border border-slate-200/90 rounded-2xl shadow-2xs overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold uppercase text-slate-400">
                <tr>
                  <th className="py-3 px-4">Task</th>
                  <th className="py-3 px-4">Technician</th>
                  <th className="py-3 px-4">Work Summary</th>
                  <th className="py-3 px-4">Readings / Parts</th>
                  <th className="py-3 px-4">Client Sign-Off</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reports.length === 0 ? (
                  <tr><td colSpan={5} className="py-10 text-center text-slate-400">No field reports submitted yet.</td></tr>
                ) : (
                  reports.map((r: any) => (
                    <tr key={r.id}>
                      <td className="py-3 px-4 font-bold text-slate-900">{r.task_title || `Task #${r.task}`}</td>
                      <td className="py-3 px-4">{r.technician_name || "Field Tech"}</td>
                      <td className="py-3 px-4 max-w-xs">{r.work_summary || r.comments}</td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                        {r.readings_notes || "—"} {r.parts_used_notes ? `• Parts: ${r.parts_used_notes}` : ""}
                      </td>
                      <td className="py-3 px-4 font-semibold text-emerald-700">{r.customer_signoff || "—"}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Team Modal */}
      {isTeamModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">New Service Team</h3>
              <button type="button" onClick={() => setIsTeamModal(false)} className="p-1 text-slate-400 cursor-pointer"><X className="size-4" /></button>
            </div>
            <form onSubmit={handleCreateTeam} className="p-6 space-y-3 text-xs">
              <input required placeholder="Team Name (e.g. Fibre Splicing Crew A)" value={teamForm.name} onChange={(e) => setTeamForm({ ...teamForm, name: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold" />
              <input required placeholder="Specialty (e.g. Fibre ISP, Ventilator & BMS Automation)" value={teamForm.specialty} onChange={(e) => setTeamForm({ ...teamForm, specialty: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold" />
              <select value={teamForm.lead} onChange={(e) => setTeamForm({ ...teamForm, lead: e.target.value })} className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold">
                <option value="">Select Team Lead (Optional)</option>
                {employees.map((emp: any) => <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</option>)}
              </select>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsTeamModal(false)} className="px-4 py-2 rounded-xl font-bold text-slate-600 cursor-pointer">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-xl font-bold bg-indigo-600 text-white cursor-pointer">Save Team</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Task Modal */}
      {isTaskModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">Assign Technician Task</h3>
              <button type="button" onClick={() => setIsTaskModal(false)} className="p-1 text-slate-400 cursor-pointer"><X className="size-4" /></button>
            </div>
            <form onSubmit={handleCreateTask} className="p-6 space-y-3 text-xs">
              <input required placeholder="Task Title (e.g. Install 50Mbps Fibre at Westlands Plaza)" value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold" />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={taskForm.task_category}
                  onChange={(e) => setTaskForm({ ...taskForm, task_category: e.target.value })}
                  className="bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold"
                >
                  <option value="">Select Category (or type below)...</option>
                  {categories.map((c: any) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <select value={taskForm.schedule_cadence} onChange={(e) => setTaskForm({ ...taskForm, schedule_cadence: e.target.value as any })} className="bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold">
                  <option value="daily">Daily Schedule</option>
                  <option value="weekly">Weekly (ISO) Schedule</option>
                  <option value="monthly">Monthly Schedule</option>
                  <option value="one_off">One-Off</option>
                </select>
              </div>
              {!taskForm.task_category && (
                <input
                  placeholder="Custom category label (if not selected above)"
                  value={taskForm.service_category}
                  onChange={(e) => setTaskForm({ ...taskForm, service_category: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold"
                />
              )}
              <div className="grid grid-cols-2 gap-3">
                <select value={taskForm.team} onChange={(e) => setTaskForm({ ...taskForm, team: e.target.value })} className="bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold">
                  <option value="">Select Team...</option>
                  {teams.map((t: any) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
                <select value={taskForm.assigned_to} onChange={(e) => setTaskForm({ ...taskForm, assigned_to: e.target.value })} className="bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold">
                  <option value="">Assign Technician...</option>
                  {employees.map((emp: any) => <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={taskForm.client_key}
                  onChange={(e) => {
                    const cl = clientsDirectory.find((c: any) => c.key === e.target.value);
                    setTaskForm({ ...taskForm, client_key: e.target.value, customer_name: cl?.name || taskForm.customer_name });
                  }}
                  className="bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold"
                >
                  <option value="">Select Client / Customer...</option>
                  {clientsDirectory.map((c: any) => (
                    <option key={c.key} value={c.key}>{c.name} ({c.source === "client_management" ? "Client" : "Customer"})</option>
                  ))}
                </select>
                <select
                  value={taskForm.project}
                  onChange={(e) => setTaskForm({ ...taskForm, project: e.target.value })}
                  className="bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold"
                >
                  <option value="">Link Project / Deal (Optional)...</option>
                  {contracts.filter((c: any) => c.project).map((c: any) => (
                    <option key={c.id} value={c.project}>{c.project_name || c.service_plan_name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input placeholder="Or type Client Name" value={taskForm.customer_name} onChange={(e) => setTaskForm({ ...taskForm, customer_name: e.target.value })} className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold" />
                <input placeholder="Site Address" value={taskForm.site_address} onChange={(e) => setTaskForm({ ...taskForm, site_address: e.target.value })} className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input type="date" value={taskForm.start_date} onChange={(e) => setTaskForm({ ...taskForm, start_date: e.target.value })} className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold" title="Start Date" />
                <input type="date" value={taskForm.end_date} onChange={(e) => setTaskForm({ ...taskForm, end_date: e.target.value })} className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold" title="End Date" />
              </div>
              <textarea rows={2} placeholder="Staff Responsibilities & Deliverables..." value={taskForm.responsibilities} onChange={(e) => setTaskForm({ ...taskForm, responsibilities: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2" />
              <textarea rows={2} placeholder="Scope / Instructions..." value={taskForm.description} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2" />
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <label className="inline-flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={taskForm.notify_email}
                    onChange={(e) => setTaskForm({ ...taskForm, notify_email: e.target.checked })}
                    className="rounded accent-indigo-600"
                  />
                  Notify staff via branded email
                </label>
                <label className="inline-flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={taskForm.require_approval}
                    onChange={(e) => setTaskForm({ ...taskForm, require_approval: e.target.checked })}
                    className="rounded accent-amber-600"
                  />
                  Require approval before dispatch
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsTaskModal(false)} className="px-4 py-2 rounded-xl font-bold text-slate-600 cursor-pointer">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-xl font-bold bg-indigo-600 text-white cursor-pointer">Assign Task</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Submit Field Report Modal */}
      {reportTask && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">Submit Field Report — {reportTask.title}</h3>
              <button type="button" onClick={() => setReportTask(null)} className="p-1 text-slate-400 cursor-pointer"><X className="size-4" /></button>
            </div>
            <form onSubmit={handleSubmitReport} className="p-6 space-y-3 text-xs">
              <textarea required rows={3} placeholder="Work Summary *" value={reportForm.work_summary} onChange={(e) => setReportForm({ ...reportForm, work_summary: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2" />
              <input placeholder="Technical Readings (e.g. -18 dBm RX, 420 CFM airflow)" value={reportForm.readings_notes} onChange={(e) => setReportForm({ ...reportForm, readings_notes: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono" />
              <input placeholder="Parts / Hardware Used (e.g. 1x Huawei ONT, 45m Drop Cable)" value={reportForm.parts_used_notes} onChange={(e) => setReportForm({ ...reportForm, parts_used_notes: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2" />
              <input placeholder="Customer Sign-off Name" value={reportForm.customer_signoff} onChange={(e) => setReportForm({ ...reportForm, customer_signoff: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold" />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setReportTask(null)} className="px-4 py-2 rounded-xl font-bold text-slate-600 cursor-pointer">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-xl font-bold bg-emerald-600 text-white cursor-pointer">Submit &amp; Complete</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manage Task Categories Modal */}
      {isCatModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">Task Categories (Custom)</h3>
              <button type="button" onClick={() => setIsCatModal(false)} className="p-1 text-slate-400 cursor-pointer"><X className="size-4" /></button>
            </div>
            <div className="p-6 space-y-4 text-xs">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!newCatName.trim()) return;
                  await createCategory.mutateAsync({ name: newCatName.trim(), description: newCatDesc.trim() });
                  setNewCatName("");
                  setNewCatDesc("");
                  toast.success("Category added");
                }}
                className="space-y-2"
              >
                <input
                  required
                  placeholder="Category Name (e.g. Fibre Splicing, Ventilator Audit)"
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold"
                />
                <div className="flex gap-2">
                  <input
                    placeholder="Description (optional)"
                    value={newCatDesc}
                    onChange={(e) => setNewCatDesc(e.target.value)}
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
                  />
                  <button type="submit" className="px-4 py-2 rounded-xl font-bold bg-indigo-600 text-white cursor-pointer">
                    Add
                  </button>
                </div>
              </form>

              <div className="space-y-1.5 max-h-56 overflow-y-auto">
                {categories.length === 0 ? (
                  <p className="text-slate-400 text-center py-4">No custom categories defined yet.</p>
                ) : (
                  categories.map((c: any) => (
                    <div key={c.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                      <div>
                        <span className="font-bold text-slate-900">{c.name}</span>
                        {c.description && <span className="block text-[10px] text-slate-500">{c.description}</span>}
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteCategory.mutate(c.id)}
                        className="text-rose-600 hover:underline font-bold text-[11px] cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* New Service Contract Modal */}
      {isContractModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">New Service / Subscription Contract</h3>
              <button type="button" onClick={() => setIsContractModal(false)} className="p-1 text-slate-400 cursor-pointer"><X className="size-4" /></button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const cl = clientsDirectory.find((c: any) => c.key === contractForm.client_key);
                await createContract.mutateAsync({
                  client: cl?.client_id || null,
                  customer: cl?.customer_id || null,
                  team: contractForm.team ? Number(contractForm.team) : null,
                  team_lead: contractForm.team_lead ? Number(contractForm.team_lead) : null,
                  assigned_to: contractForm.assigned_to ? Number(contractForm.assigned_to) : null,
                  client_name: cl?.name || contractForm.client_name,
                  service_plan_name: contractForm.service_plan_name,
                  category_label: contractForm.category_label || "Service Subscription",
                  billing_cycle: contractForm.billing_cycle,
                  recurring_amount: Number(contractForm.recurring_amount || 0),
                  installation_fee: Number(contractForm.installation_fee || 0),
                });
                toast.success("Service contract & project created");
                setIsContractModal(false);
                setContractForm({ client_key: "", client_name: "", service_plan_name: "", category_label: "", billing_cycle: "monthly", recurring_amount: "", installation_fee: "", team: "", team_lead: "", assigned_to: "" });
              }}
              className="p-6 space-y-3 text-xs"
            >
              <select
                value={contractForm.client_key}
                onChange={(e) => {
                  const cl = clientsDirectory.find((c: any) => c.key === e.target.value);
                  setContractForm({ ...contractForm, client_key: e.target.value, client_name: cl?.name || contractForm.client_name });
                }}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold"
              >
                <option value="">Select Client / Customer (or type below)...</option>
                {clientsDirectory.map((c: any) => (
                  <option key={c.key} value={c.key}>{c.name} ({c.source === "client_management" ? "Client" : "Customer"})</option>
                ))}
              </select>
              {!contractForm.client_key && (
                <input required placeholder="Client / Subscriber Name" value={contractForm.client_name} onChange={(e) => setContractForm({ ...contractForm, client_name: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold" />
              )}
              <input required placeholder="Project / Plan (e.g. 50Mbps Fibre, Ventilator AMC)" value={contractForm.service_plan_name} onChange={(e) => setContractForm({ ...contractForm, service_plan_name: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold" />
              <div className="grid grid-cols-3 gap-2">
                <select value={contractForm.team} onChange={(e) => setContractForm({ ...contractForm, team: e.target.value })} className="bg-white border border-slate-200 rounded-xl px-2 py-2 font-bold">
                  <option value="">Team...</option>
                  {teams.map((t: any) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
                <select value={contractForm.team_lead} onChange={(e) => setContractForm({ ...contractForm, team_lead: e.target.value })} className="bg-white border border-slate-200 rounded-xl px-2 py-2 font-bold">
                  <option value="">Team Lead...</option>
                  {employees.map((emp: any) => <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</option>)}
                </select>
                <select value={contractForm.assigned_to} onChange={(e) => setContractForm({ ...contractForm, assigned_to: e.target.value })} className="bg-white border border-slate-200 rounded-xl px-2 py-2 font-bold">
                  <option value="">Assign Staff...</option>
                  {employees.map((emp: any) => <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select value={contractForm.billing_cycle} onChange={(e) => setContractForm({ ...contractForm, billing_cycle: e.target.value as any })} className="bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold">
                  <option value="monthly">Monthly</option>
                  <option value="quarterly">Quarterly</option>
                  <option value="annual">Annual</option>
                  <option value="one_off">One-Off</option>
                </select>
                <input required type="number" step="0.01" placeholder="Recurring Fee (KES)" value={contractForm.recurring_amount} onChange={(e) => setContractForm({ ...contractForm, recurring_amount: e.target.value })} className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono font-bold" />
              </div>
              <input type="number" step="0.01" placeholder="Setup / Installation Fee (Optional)" value={contractForm.installation_fee} onChange={(e) => setContractForm({ ...contractForm, installation_fee: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono" />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsContractModal(false)} className="px-4 py-2 rounded-xl font-bold text-slate-600 cursor-pointer">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-xl font-bold bg-emerald-600 text-white cursor-pointer">Save Contract</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Staff Member Drilldown Modal */}
      {drilldownEmpId !== null && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
              <div>
                <h3 className="text-sm font-black text-slate-900">
                  {staffDetail?.employee?.name || "Staff Assignment & Attendance"}
                </h3>
                <p className="text-[11px] text-slate-500">
                  {staffDetail?.employee?.designation} • {staffDetail?.employee?.department}
                </p>
              </div>
              <button type="button" onClick={() => setDrilldownEmpId(null)} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer">
                <X className="size-4" />
              </button>
            </div>

            <div className="p-6 space-y-5 text-xs">
              {loadingStaffDetail ? (
                <div className="py-12 text-center"><Loader2 className="size-6 animate-spin mx-auto text-indigo-600" /></div>
              ) : !staffDetail ? (
                <div className="py-10 text-center text-slate-400">No staff details available.</div>
              ) : (
                <>
                  <div className="flex flex-wrap gap-2">
                    {(staffDetail.teams || []).length === 0 ? (
                      <span className="text-slate-400">Not assigned to any service team.</span>
                    ) : (
                      (staffDetail.teams || []).map((t: any) => (
                        <span key={t.team_id} className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 font-bold">
                          {t.team_name} — {t.role_title}
                        </span>
                      ))
                    )}
                  </div>

                  <div>
                    <h4 className="text-[10px] font-black uppercase text-slate-400 mb-2">Assigned Tasks ({staffDetail.tasks?.length || 0})</h4>
                    <div className="border border-slate-200 rounded-xl overflow-hidden">
                      <table className="w-full text-left">
                        <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-400">
                          <tr>
                            <th className="py-2 px-3">Task</th>
                            <th className="py-2 px-3">Category</th>
                            <th className="py-2 px-3">Cadence</th>
                            <th className="py-2 px-3 text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {(staffDetail.tasks || []).length === 0 ? (
                            <tr><td colSpan={4} className="py-6 text-center text-slate-400">No tasks assigned.</td></tr>
                          ) : (
                            (staffDetail.tasks || []).map((t: any) => (
                              <tr key={t.id}>
                                <td className="py-2 px-3 font-bold text-slate-900">{t.title || t.description}</td>
                                <td className="py-2 px-3">{t.task_category_name || t.service_category}</td>
                                <td className="py-2 px-3 uppercase text-[10px] font-bold">{t.schedule_cadence}</td>
                                <td className="py-2 px-3 text-right font-bold uppercase text-[10px]">{t.status}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-[10px] font-black uppercase text-slate-400 mb-2">Recent Clock-In / Clock-Out History</h4>
                    <div className="border border-slate-200 rounded-xl overflow-hidden">
                      <table className="w-full text-left">
                        <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-400">
                          <tr>
                            <th className="py-2 px-3">Date</th>
                            <th className="py-2 px-3">Clock In</th>
                            <th className="py-2 px-3">Clock Out</th>
                            <th className="py-2 px-3">Notes</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {(staffDetail.attendance_history || []).length === 0 ? (
                            <tr><td colSpan={4} className="py-6 text-center text-slate-400">No attendance records.</td></tr>
                          ) : (
                            (staffDetail.attendance_history || []).map((a: any) => (
                              <tr key={a.id}>
                                <td className="py-2 px-3 font-mono">{a.date}</td>
                                <td className="py-2 px-3 font-mono text-emerald-700 font-bold">{a.clock_in_time || "—"}</td>
                                <td className="py-2 px-3 font-mono text-rose-700 font-bold">{a.clock_out_time || "Active"}</td>
                                <td className="py-2 px-3 text-slate-500">{a.comments || "—"}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Business-Defined Budget Types Modal */}
      {isBudgetTypeModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">Business Facilitation Budget Types</h3>
              <button type="button" onClick={() => setIsBudgetTypeModal(false)} className="p-1 text-slate-400 cursor-pointer"><X className="size-4" /></button>
            </div>
            <div className="p-6 space-y-4 text-xs">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await createBudgetType.mutateAsync({
                    name: btForm.name,
                    rate_mode: btForm.rate_mode,
                    default_rate: Number(btForm.default_rate || 0),
                  });
                  setBtForm({ name: "", rate_mode: "per_day", default_rate: "" });
                  toast.success("Budget type added");
                }}
                className="space-y-2"
              >
                <input required placeholder="Budget Type (e.g. Per Diem, Fuel, Site Allowance)" value={btForm.name} onChange={(e) => setBtForm({ ...btForm, name: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-bold" />
                <div className="grid grid-cols-3 gap-2">
                  <select value={btForm.rate_mode} onChange={(e) => setBtForm({ ...btForm, rate_mode: e.target.value as any })} className="bg-white border border-slate-200 rounded-xl px-2 py-2 font-bold">
                    <option value="per_day">Per Day</option>
                    <option value="flat">Flat</option>
                  </select>
                  <input required type="number" step="0.01" placeholder="Default Rate" value={btForm.default_rate} onChange={(e) => setBtForm({ ...btForm, default_rate: e.target.value })} className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono font-bold" />
                  <button type="submit" className="px-3 py-2 rounded-xl font-bold bg-indigo-600 text-white cursor-pointer">Add</button>
                </div>
              </form>
              <div className="space-y-1.5 max-h-52 overflow-y-auto">
                {budgetTypes.map((bt: any) => (
                  <div key={bt.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <div>
                      <span className="font-bold text-slate-900">{bt.name}</span>
                      <span className="block text-[10px] text-slate-500">{bt.rate_mode === "per_day" ? "Per Day" : "Flat"} • KES {Number(bt.default_rate).toLocaleString()}</span>
                    </div>
                    <button type="button" onClick={() => deleteBudgetType.mutate(bt.id)} className="text-rose-600 font-bold text-[11px] cursor-pointer">Delete</button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Request Task Facilitation Modal */}
      {isFacModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">Assign Task Facilitation / Budget</h3>
              <button type="button" onClick={() => setIsFacModal(false)} className="p-1 text-slate-400 cursor-pointer"><X className="size-4" /></button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await createFacilitation.mutateAsync({
                  task: Number(facForm.task),
                  employee: Number(facForm.employee),
                  budget_type: Number(facForm.budget_type),
                  days_assigned: Number(facForm.days_assigned || 1),
                  daily_rate: Number(facForm.daily_rate || 0),
                  notes: facForm.notes,
                });
                toast.success("Facilitation request created");
                setIsFacModal(false);
              }}
              className="p-6 space-y-3 text-xs"
            >
              <select required value={facForm.task} onChange={(e) => setFacForm({ ...facForm, task: e.target.value })} className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold">
                <option value="">Select Task...</option>
                {tasks.map((t: any) => <option key={t.id} value={t.id}>{t.title || `Task #${t.id}`}</option>)}
              </select>
              <select required value={facForm.employee} onChange={(e) => setFacForm({ ...facForm, employee: e.target.value })} className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold">
                <option value="">Select Staff / Technician...</option>
                {employees.map((emp: any) => <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name}</option>)}
              </select>
              <select
                required
                value={facForm.budget_type}
                onChange={(e) => {
                  const bt = budgetTypes.find((b: any) => String(b.id) === e.target.value);
                  setFacForm({ ...facForm, budget_type: e.target.value, daily_rate: bt ? String(bt.default_rate) : facForm.daily_rate });
                }}
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 font-bold"
              >
                <option value="">Select Budget Type...</option>
                {budgetTypes.map((bt: any) => <option key={bt.id} value={bt.id}>{bt.name} ({bt.rate_mode})</option>)}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <input type="number" min={1} required placeholder="Days Assigned" value={facForm.days_assigned} onChange={(e) => setFacForm({ ...facForm, days_assigned: Number(e.target.value || 1) })} className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono font-bold" />
                <input type="number" step="0.01" required placeholder="Daily / Flat Rate" value={facForm.daily_rate} onChange={(e) => setFacForm({ ...facForm, daily_rate: e.target.value })} className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 font-mono font-bold" />
              </div>
              <input placeholder="Notes (optional)" value={facForm.notes} onChange={(e) => setFacForm({ ...facForm, notes: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2" />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setIsFacModal(false)} className="px-4 py-2 rounded-xl font-bold text-slate-600 cursor-pointer">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-xl font-bold bg-indigo-600 text-white cursor-pointer">Save Facilitation</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Send Out / Dispatch Project Modal */}
      {dispatchProject && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900">Send Out Project — {dispatchProject.name}</h3>
              <button type="button" onClick={() => setDispatchProject(null)} className="p-1 text-slate-400 cursor-pointer"><X className="size-4" /></button>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await sendOutProject.mutateAsync({
                  projectId: dispatchProject.id,
                  dispatch_notes: dispatchNotes,
                  purchase_order_ids: selectedPOIds,
                });
                toast.success("Project marked as Sent Out / Dispatched");
                setDispatchProject(null);
              }}
              className="p-6 space-y-3 text-xs"
            >
              <div>
                <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">Attach Purchase Orders</label>
                <div className="max-h-36 overflow-y-auto space-y-1 border border-slate-200 rounded-xl p-2.5 bg-slate-50">
                  {purchaseOrders.length === 0 ? (
                    <span className="text-slate-400">No Purchase Orders found.</span>
                  ) : (
                    purchaseOrders.map((po: any) => (
                      <label key={po.id} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedPOIds.includes(po.id)}
                          onChange={(e) =>
                            setSelectedPOIds((prev) =>
                              e.target.checked ? [...prev, po.id] : prev.filter((id) => id !== po.id)
                            )
                          }
                        />
                        <span className="font-mono font-bold">{po.po_number}</span>
                        <span className="text-slate-500">— {po.supplier_name}</span>
                      </label>
                    ))
                  )}
                </div>
              </div>
              <textarea
                rows={3}
                placeholder="Dispatch / Handover Notes (site team, vehicle, delivery notes)..."
                value={dispatchNotes}
                onChange={(e) => setDispatchNotes(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2"
              />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setDispatchProject(null)} className="px-4 py-2 rounded-xl font-bold text-slate-600 cursor-pointer">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-xl font-bold bg-emerald-600 text-white cursor-pointer">Confirm Send Out</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
