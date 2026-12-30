import React, { useState, useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  useRoles,
  useCreateRole,
  useUpdateRole,
  usePermissions,
  useLoadGeneralRoles,
  useLoadRestaurantRoles,
  useCompany,
} from "@/lib/api-hooks";
import { WORKSPACES, resolveUserWorkspaces } from "@/lib/workspaces";
import {
  Loader2,
  Plus,
  ShieldCheck,
  Search,
  Download,
  ArrowLeft,
  Users,
  CheckCircle2,
  Edit2,
  Sparkles,
  CheckSquare,
  Square,
  Layers,
  Filter,
} from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/settings_/roles")({
  head: () => ({
    meta: [
      { title: "Roles & Permissions — Fahari Nexus" },
      { name: "description", content: "Configure role-based access control, system privileges, and operational presets." },
    ],
  }),
  component: RolesManagementPage,
});

interface PermItem {
  id: number;
  name: string;
  codename: string;
  app_label: string;
  model: string;
  model_label?: string;
  module_group?: string;
  required_mode?: string;
  action_type?: "view" | "add" | "change" | "delete" | "custom";
}

const ROLE_TEMPLATES = [
  {
    label: "Team Lead",
    name: "Team Lead",
    description: "Manage field tasks, submit work plans, post OCR project updates & request facilitations.",
    matchModules: ["Projects & Field Dispatch", "B2B Sales & CRM"],
    actions: ["view", "add"],
  },
  {
    label: "Finance Approver",
    name: "Finance Approver",
    description: "Review & approve facilitation budgets, invoices, expenses, and financial reports.",
    matchModules: ["Accounting & Finance", "B2B Sales & CRM", "Projects & Field Dispatch"],
    actions: ["view", "add", "change", "custom"],
  },
  {
    label: "Sales Executive",
    name: "Sales Executive",
    description: "Manage leads, quotations, customer LPOs, invoices, and client directory.",
    matchModules: ["B2B Sales & CRM", "Document Studio"],
    actions: ["view", "add", "change"],
  },
  {
    label: "HR Officer",
    name: "HR Officer",
    description: "Manage employees, attendance, shifts, leave, and payroll.",
    matchModules: ["HR & Payroll"],
    actions: ["view", "add", "change"],
  },
];

function RolesManagementPage() {
  const { data: roles, isLoading: rolesLoading } = useRoles();
  const { data: permissions, isLoading: permsLoading } = usePermissions();
  const { data: company } = useCompany();
  const createRole = useCreateRole();
  const updateRole = useUpdateRole();
  const loadGeneral = useLoadGeneralRoles();
  const loadRestaurant = useLoadRestaurantRoles();

  const [search, setSearch] = useState("");
  const [permSearch, setPermSearch] = useState("");
  const [onlyActiveModes, setOnlyActiveModes] = useState(true);
  const [selectedModule, setSelectedModule] = useState<string>("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    permission_ids: [] as number[],
  });

  const rolesList = useMemo(
    () => (Array.isArray(roles) ? roles : (roles as any)?.results || []),
    [roles]
  );

  const permissionsList: PermItem[] = useMemo(
    () => (Array.isArray(permissions) ? permissions : (permissions as any)?.results || []),
    [permissions]
  );

  const isModeActive = (mode?: string): boolean => {
    if (!mode || mode === "always" || !company) return true;
    if (mode === "retail_or_wholesale") {
      return Boolean(company.enable_retail_mode || company.enable_wholesale_mode);
    }
    if (mode === "restaurant_or_bar") {
      return Boolean(company.enable_restaurant_mode || company.enable_bar_mode);
    }
    if (mode === "retail_or_food") {
      return Boolean(
        company.enable_retail_mode ||
          company.enable_wholesale_mode ||
          company.enable_restaurant_mode ||
          company.enable_bar_mode
      );
    }
    if (mode === "accommodation") return Boolean(company.enable_accommodation_module);
    if (mode === "projects_or_teams") {
      return Boolean(company.enable_project_management || company.enable_teams_dispatch || company.enable_consultation_mode);
    }
    if (mode === "hr") return Boolean(company.enable_hr_module);
    if (mode === "smart_infrastructure") return Boolean(company.enable_smart_infrastructure);
    return true;
  };

  const modeFilteredPermissions = useMemo(() => {
    return permissionsList.filter((p) => {
      if (onlyActiveModes && !isModeActive(p.required_mode)) return false;
      if (permSearch.trim()) {
        const q = permSearch.toLowerCase();
        const hay = `${p.name} ${p.codename} ${p.model_label || p.model} ${p.module_group || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [permissionsList, onlyActiveModes, permSearch, company]);

  // Group into Module -> Model -> { view, add, change, delete, custom[] }
  const groupedModules = useMemo(() => {
    const modMap = new Map<
      string,
      {
        name: string;
        permIds: number[];
        models: Map<
          string,
          {
            modelKey: string;
            modelLabel: string;
            view?: PermItem;
            add?: PermItem;
            change?: PermItem;
            delete?: PermItem;
            custom: PermItem[];
            allIds: number[];
          }
        >;
      }
    >();

    for (const p of modeFilteredPermissions) {
      const grp = p.module_group || p.app_label;
      if (!modMap.has(grp)) {
        modMap.set(grp, { name: grp, permIds: [], models: new Map() });
      }
      const modEntry = modMap.get(grp)!;
      modEntry.permIds.push(p.id);

      const mKey = `${p.app_label}.${p.model}`;
      if (!modEntry.models.has(mKey)) {
        modEntry.models.set(mKey, {
          modelKey: mKey,
          modelLabel: p.model_label || p.model,
          custom: [],
          allIds: [],
        });
      }
      const mEntry = modEntry.models.get(mKey)!;
      mEntry.allIds.push(p.id);

      const act = p.action_type || (p.codename.startsWith("view_") ? "view" : p.codename.startsWith("add_") ? "add" : p.codename.startsWith("change_") ? "change" : p.codename.startsWith("delete_") ? "delete" : "custom");
      if (act === "view") mEntry.view = p;
      else if (act === "add") mEntry.add = p;
      else if (act === "change") mEntry.change = p;
      else if (act === "delete") mEntry.delete = p;
      else mEntry.custom.push(p);
    }

    return Array.from(modMap.values()).map((m) => ({
      ...m,
      modelsList: Array.from(m.models.values()).sort((a, b) => a.modelLabel.localeCompare(b.modelLabel)),
    }));
  }, [modeFilteredPermissions]);

  const activeModuleObj = useMemo(() => {
    if (groupedModules.length === 0) return null;
    return groupedModules.find((m) => m.name === selectedModule) || groupedModules[0];
  }, [groupedModules, selectedModule]);

  const previewWorkspaces = useMemo(() => {
    if (!formData.name.trim()) return [];
    return resolveUserWorkspaces({ role: formData.name.trim() }, company);
  }, [formData.name, company]);

  const filteredRoles = useMemo(() => {
    return rolesList.filter(
      (r: any) =>
        r.name.toLowerCase().includes(search.toLowerCase()) ||
        (r.description || "").toLowerCase().includes(search.toLowerCase())
    );
  }, [rolesList, search]);

  const handleOpenCreate = () => {
    setEditingId(null);
    setFormData({ name: "", description: "", permission_ids: [] });
    setPermSearch("");
    setSelectedModule("");
    setIsModalOpen(true);
  };

  const handleOpenEdit = (role: any) => {
    setEditingId(role.id);
    setFormData({
      name: role.name,
      description: role.description || "",
      permission_ids: (role.permissions || []).map((p: any) => p.id),
    });
    setPermSearch("");
    setSelectedModule("");
    setIsModalOpen(true);
  };

  const togglePerm = (id: number) => {
    setFormData((prev) => ({
      ...prev,
      permission_ids: prev.permission_ids.includes(id)
        ? prev.permission_ids.filter((x) => x !== id)
        : [...prev.permission_ids, id],
    }));
  };

  const toggleMany = (ids: number[], checked: boolean) => {
    setFormData((prev) => {
      const set = new Set(prev.permission_ids);
      ids.forEach((id) => (checked ? set.add(id) : set.delete(id)));
      return { ...prev, permission_ids: Array.from(set) };
    });
  };

  const applyTemplate = (tpl: (typeof ROLE_TEMPLATES)[number]) => {
    const matchingIds = permissionsList
      .filter(
        (p) =>
          isModeActive(p.required_mode) &&
          tpl.matchModules.includes(p.module_group || "") &&
          tpl.actions.includes(p.action_type || "custom")
      )
      .map((p) => p.id);
    setFormData((prev) => ({
      ...prev,
      name: prev.name || tpl.name,
      description: prev.description || tpl.description,
      permission_ids: Array.from(new Set([...prev.permission_ids, ...matchingIds])),
    }));
    toast.success(`Applied "${tpl.label}" preset (${matchingIds.length} permissions).`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) return;
    try {
      if (editingId) {
        await updateRole.mutateAsync({ id: editingId, data: formData });
        toast.success("Role updated successfully.");
      } else {
        await createRole.mutateAsync(formData);
        toast.success("Role created successfully.");
      }
      setIsModalOpen(false);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || "Failed to save role.");
    }
  };

  return (
    <div className="min-h-screen bg-[#f1f5f9] p-4 sm:p-6 lg:p-8 font-sans text-slate-800">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Link
                to="/settings"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-indigo-600 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200/80 transition-all"
              >
                <ArrowLeft className="size-3.5" />
                <span>Settings</span>
              </Link>
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                RBAC Matrix
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Roles &amp; Permissions
            </h1>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Define access matrices grouped by active operational modes, modules, and models.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Link
              to="/settings/users"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 shadow-2xs"
            >
              <Users className="size-3.5 text-indigo-600" />
              <span>Staff Users</span>
            </Link>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 shadow-2xs cursor-pointer">
                  <Download className="size-3.5 text-emerald-600" />
                  <span>Load Presets</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuItem
                  onClick={() =>
                    loadGeneral.mutate(undefined, {
                      onSuccess: () => toast.success("General business roles loaded."),
                    })
                  }
                >
                  Load General Business Roles
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() =>
                    loadRestaurant.mutate(undefined, {
                      onSuccess: () => toast.success("Hospitality & Restaurant roles loaded."),
                    })
                  }
                >
                  Load Restaurant Roles
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <button
              onClick={handleOpenCreate}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs cursor-pointer"
            >
              <Plus className="size-3.5" />
              <span>Create Role</span>
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-3.5 shadow-2xs flex items-center justify-between gap-3">
          <div className="relative w-full max-w-md">
            <Search className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search roles..."
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:bg-white focus:outline-none"
            />
          </div>
          <span className="text-xs font-bold text-slate-500">{filteredRoles.length} Role(s)</span>
        </div>

        {/* Roles Grid */}
        {rolesLoading ? (
          <div className="bg-white rounded-2xl p-12 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
            <Loader2 className="size-4 animate-spin text-indigo-600" /> Loading roles...
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredRoles.map((role: any) => (
              <div
                key={role.id}
                className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs flex flex-col justify-between gap-4 hover:border-indigo-200 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="size-9 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center shrink-0">
                        <ShieldCheck className="size-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-black text-slate-900">{role.name}</h3>
                        <span className="text-[11px] text-slate-400 font-semibold">
                          {role.user_count || 0} staff assigned · {(role.permissions || []).length} permission(s)
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => handleOpenEdit(role)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Edit2 className="size-3" /> Edit
                    </button>
                  </div>
                  {role.description && (
                    <p className="text-xs text-slate-500 mt-3 line-clamp-2">{role.description}</p>
                  )}
                </div>
                <div className="flex flex-wrap gap-1 pt-3 border-t border-slate-100">
                  {(role.permissions || []).slice(0, 4).map((p: any) => (
                    <span
                      key={p.id}
                      className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold truncate max-w-[160px]"
                    >
                      {p.name}
                    </span>
                  ))}
                  {(role.permissions || []).length > 4 && (
                    <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                      +{(role.permissions || []).length - 4} more
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Upgraded Role Create / Edit Matrix Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-5xl p-0 bg-white text-slate-900 border border-slate-200 rounded-3xl overflow-hidden font-sans max-h-[92vh] flex flex-col">
          <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/80 flex flex-wrap items-center justify-between gap-3">
            <div>
              <DialogTitle className="text-base font-black text-slate-900">
                {editingId ? `Edit Role — ${formData.name}` : "Create Role & Permission Matrix"}
              </DialogTitle>
              <p className="text-xs text-slate-500 mt-0.5">
                Permissions are grouped by active company modes, modules, and individual models.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setOnlyActiveModes((v) => !v)}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-bold border inline-flex items-center gap-1.5 cursor-pointer",
                  onlyActiveModes
                    ? "bg-teal-50 text-teal-800 border-teal-200"
                    : "bg-white text-slate-600 border-slate-200"
                )}
              >
                <Filter className="size-3.5" />
                {onlyActiveModes ? "Active Modes Only" : "All System Permissions"}
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex-1 overflow-hidden flex flex-col">
            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              {/* Role Identity + Quick Presets */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 bg-slate-50/70 p-4 rounded-2xl border border-slate-200/80">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-500">Role Name *</label>
                  <input
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., Team Lead / Finance Approver"
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold"
                  />
                </div>
                <div className="lg:col-span-2 space-y-1">
                  <label className="text-[10px] font-bold uppercase text-slate-500">Description</label>
                  <input
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Summary of responsibilities for this role..."
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs"
                  />
                </div>
                <div className="lg:col-span-3 flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-bold uppercase text-slate-400 mr-1">Quick Presets:</span>
                    {ROLE_TEMPLATES.map((tpl) => (
                      <button
                        key={tpl.label}
                        type="button"
                        onClick={() => applyTemplate(tpl)}
                        className="px-2.5 py-1 rounded-lg bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 text-[11px] font-bold text-slate-700 hover:text-indigo-700 cursor-pointer"
                      >
                        + {tpl.label}
                      </button>
                    ))}
                  </div>
                  {previewWorkspaces.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-bold uppercase text-slate-400">Workspaces:</span>
                      {previewWorkspaces.map((wsId) => (
                        <span
                          key={wsId}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold"
                        >
                          <Sparkles className="size-2.5" /> {WORKSPACES[wsId]?.label}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Permission Search */}
              <div className="flex items-center justify-between gap-3">
                <div className="relative w-full max-w-sm">
                  <Search className="size-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={permSearch}
                    onChange={(e) => setPermSearch(e.target.value)}
                    placeholder="Filter models or permissions..."
                    className="w-full h-8 pl-8 pr-3 rounded-xl border border-slate-200 text-xs bg-slate-50"
                  />
                </div>
                <span className="text-xs font-bold text-indigo-700">
                  {formData.permission_ids.length} selected
                </span>
              </div>

              {/* Module Tabs + Model Matrix */}
              {permsLoading ? (
                <div className="p-8 text-center text-xs text-slate-400">Loading permissions...</div>
              ) : groupedModules.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400 border border-dashed rounded-2xl">
                  No permissions match your filter.
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 border border-slate-200 rounded-2xl overflow-hidden bg-white">
                  {/* Module List */}
                  <div className="bg-slate-50/80 border-r border-slate-200 p-2.5 space-y-1 max-h-[380px] overflow-y-auto">
                    {groupedModules.map((mod) => {
                      const selCount = mod.permIds.filter((id) => formData.permission_ids.includes(id)).length;
                      const isActive = activeModuleObj?.name === mod.name;
                      return (
                        <button
                          key={mod.name}
                          type="button"
                          onClick={() => setSelectedModule(mod.name)}
                          className={cn(
                            "w-full text-left px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-2 cursor-pointer transition-colors",
                            isActive
                              ? "bg-indigo-600 text-white shadow-2xs"
                              : "text-slate-700 hover:bg-slate-200/60"
                          )}
                        >
                          <span className="truncate flex items-center gap-1.5">
                            <Layers className="size-3.5 shrink-0 opacity-75" />
                            {mod.name}
                          </span>
                          <span
                            className={cn(
                              "px-1.5 py-0.5 rounded text-[10px] tabular-nums shrink-0",
                              isActive ? "bg-white/20 text-white" : "bg-slate-200 text-slate-600"
                            )}
                          >
                            {selCount}/{mod.permIds.length}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Model Matrix Table */}
                  <div className="lg:col-span-3 max-h-[380px] overflow-y-auto">
                    {activeModuleObj && (
                      <div>
                        <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between sticky top-0 z-10">
                          <span className="text-xs font-black text-slate-800">{activeModuleObj.name}</span>
                          <div className="flex items-center gap-2 text-[11px]">
                            <button
                              type="button"
                              onClick={() => toggleMany(activeModuleObj.permIds, true)}
                              className="text-indigo-600 font-bold hover:underline cursor-pointer"
                            >
                              Select All Module
                            </button>
                            <span className="text-slate-300">|</span>
                            <button
                              type="button"
                              onClick={() => toggleMany(activeModuleObj.permIds, false)}
                              className="text-slate-500 font-bold hover:underline cursor-pointer"
                            >
                              Clear
                            </button>
                          </div>
                        </div>

                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="border-b border-slate-100 text-[10px] font-black uppercase text-slate-400">
                              <th className="py-2 px-4">Model</th>
                              <th className="py-2 px-2 text-center">View</th>
                              <th className="py-2 px-2 text-center">Create</th>
                              <th className="py-2 px-2 text-center">Edit</th>
                              <th className="py-2 px-2 text-center">Delete</th>
                              <th className="py-2 px-3">Special Actions</th>
                              <th className="py-2 px-3 text-right">All</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {activeModuleObj.modelsList.map((m) => {
                              const allChecked = m.allIds.every((id) => formData.permission_ids.includes(id));
                              return (
                                <tr key={m.modelKey} className="hover:bg-slate-50/70">
                                  <td className="py-2.5 px-4 font-bold text-slate-800">{m.modelLabel}</td>
                                  {(["view", "add", "change", "delete"] as const).map((act) => {
                                    const p = m[act];
                                    return (
                                      <td key={act} className="py-2.5 px-2 text-center">
                                        {p ? (
                                          <input
                                            type="checkbox"
                                            checked={formData.permission_ids.includes(p.id)}
                                            onChange={() => togglePerm(p.id)}
                                            title={p.name}
                                            className="rounded border-slate-300 text-indigo-600 size-4 cursor-pointer"
                                          />
                                        ) : (
                                          <span className="text-slate-300">—</span>
                                        )}
                                      </td>
                                    );
                                  })}
                                  <td className="py-2.5 px-3">
                                    <div className="flex flex-wrap gap-1">
                                      {m.custom.map((cp) => {
                                        const chk = formData.permission_ids.includes(cp.id);
                                        return (
                                          <label
                                            key={cp.id}
                                            className={cn(
                                              "inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10px] font-semibold cursor-pointer",
                                              chk
                                                ? "bg-indigo-50 border-indigo-200 text-indigo-800"
                                                : "bg-slate-50 border-slate-200 text-slate-600"
                                            )}
                                          >
                                            <input
                                              type="checkbox"
                                              checked={chk}
                                              onChange={() => togglePerm(cp.id)}
                                              className="hidden"
                                            />
                                            <span>{cp.name.replace(/^Can\s+/i, "")}</span>
                                          </label>
                                        );
                                      })}
                                    </div>
                                  </td>
                                  <td className="py-2.5 px-3 text-right">
                                    <button
                                      type="button"
                                      onClick={() => toggleMany(m.allIds, !allChecked)}
                                      className="text-slate-500 hover:text-indigo-600 cursor-pointer"
                                      title="Toggle all for this model"
                                    >
                                      {allChecked ? (
                                        <CheckSquare className="size-4 text-indigo-600" />
                                      ) : (
                                        <Square className="size-4" />
                                      )}
                                    </button>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/80 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/60 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createRole.isPending || updateRole.isPending}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {(createRole.isPending || updateRole.isPending) ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="size-3.5" />
                )}
                <span>{editingId ? "Save Role Changes" : "Create Role"}</span>
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
