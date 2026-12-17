import React, { useState, useMemo } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  useRoles,
  useCreateRole,
  useUpdateRole,
  usePermissions,
  useLoadGeneralRoles,
  useLoadRestaurantRoles,
} from "@/lib/api-hooks";
import {
  Loader2,
  Plus,
  ShieldCheck,
  Search,
  Download,
  ArrowLeft,
  Users,
  CheckCircle2,
  Lock,
  Edit2,
  Sparkles,
  ShieldAlert,
  Sliders,
  Check,
  CheckSquare,
  Square,
} from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/settings_/roles")({
  head: () => ({
    meta: [
      { title: "Roles & Permissions â€” Fahari Nexus" },
      { name: "description", content: "Configure role-based access control, system privileges, and operational presets." },
    ],
  }),
  component: RolesManagementPage,
});

function RolesManagementPage() {
  const { data: roles, isLoading: rolesLoading } = useRoles();
  const { data: permissions, isLoading: permsLoading } = usePermissions();
  const createRole = useCreateRole();
  const updateRole = useUpdateRole();
  const loadGeneral = useLoadGeneralRoles();
  const loadRestaurant = useLoadRestaurantRoles();

  const [search, setSearch] = useState("");
  const [permSearch, setPermSearch] = useState("");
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

  const permissionsList = useMemo(
    () => (Array.isArray(permissions) ? permissions : (permissions as any)?.results || []),
    [permissions]
  );

  const filteredRoles = useMemo(() => {
    return rolesList.filter((r: any) =>
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      (r.description || "").toLowerCase().includes(search.toLowerCase())
    );
  }, [rolesList, search]);

  const filteredPermissions = useMemo(() => {
    return permissionsList.filter((p: any) =>
      p.name.toLowerCase().includes(permSearch.toLowerCase()) ||
      p.codename.toLowerCase().includes(permSearch.toLowerCase())
    );
  }, [permissionsList, permSearch]);

  const handleOpenCreate = () => {
    setEditingId(null);
    setFormData({
      name: "",
      description: "",
      permission_ids: [],
    });
    setPermSearch("");
    setIsModalOpen(true);
  };

  const handleOpenEdit = (role: any) => {
    setEditingId(role.id);
    setFormData({
      name: role.name,
      description: role.description || "",
      permission_ids: role.permissions?.map((p: any) => p.id) || [],
    });
    setPermSearch("");
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await updateRole.mutateAsync({ id: editingId, data: formData });
        toast.success("Security role updated successfully");
      } else {
        await createRole.mutateAsync(formData);
        toast.success("New security role created successfully");
      }
      setIsModalOpen(false);
    } catch (err: any) {
      toast.error(err.response?.data?.detail || "Failed to save security role");
    }
  };

  const togglePermission = (permId: number) => {
    setFormData((prev) => ({
      ...prev,
      permission_ids: prev.permission_ids.includes(permId)
        ? prev.permission_ids.filter((id) => id !== permId)
        : [...prev.permission_ids, permId],
    }));
  };

  const handleSelectAllPerms = () => {
    const ids = filteredPermissions.map((p: any) => p.id);
    setFormData((prev) => ({
      ...prev,
      permission_ids: Array.from(new Set([...prev.permission_ids, ...ids])),
    }));
  };

  const handleClearPerms = () => {
    setFormData((prev) => ({
      ...prev,
      permission_ids: [],
    }));
  };

  const handleLoadGeneral = async () => {
    try {
      await loadGeneral.mutateAsync();
      toast.success("Standard general business roles seeded successfully");
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Failed to load general roles");
    }
  };

  const handleLoadRestaurant = async () => {
    try {
      await loadRestaurant.mutateAsync();
      toast.success("Restaurant & Bar operational roles seeded successfully");
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Failed to load restaurant roles");
    }
  };

  return (
    <div className="min-h-screen bg-[#f1f5f9] p-4 sm:p-6 lg:p-8 font-sans text-slate-800">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Executive Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Link
                to="/settings"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-indigo-600 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200/80 transition-all cursor-pointer"
              >
                <ArrowLeft className="size-3.5" />
                <span>Settings</span>
              </Link>
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                Access Control
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
              Roles &amp; Permissions Matrix
            </h1>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Define operational privileges, cashier limits, kitchen screen visibility, and administrative authority.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap w-full sm:w-auto">
            <Link
              to="/settings/users"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 shadow-2xs transition-all cursor-pointer"
            >
              <Users className="size-3.5 text-indigo-600" />
              <span>Staff Users</span>
            </Link>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 shadow-2xs transition-all cursor-pointer">
                  <Download className="size-3.5 text-slate-500" />
                  <span>Preset Templates</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 p-1 rounded-2xl shadow-xl border-slate-200 font-sans">
                <DropdownMenuItem
                  onClick={handleLoadGeneral}
                  disabled={loadGeneral.isPending}
                  className="text-xs font-bold text-slate-700 hover:text-indigo-600 hover:bg-indigo-50/50 p-2.5 rounded-xl cursor-pointer"
                >
                  <Sparkles className="size-3.5 mr-2 text-indigo-600" />
                  <span>Load General Operations</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={handleLoadRestaurant}
                  disabled={loadRestaurant.isPending}
                  className="text-xs font-bold text-slate-700 hover:text-indigo-600 hover:bg-indigo-50/50 p-2.5 rounded-xl cursor-pointer"
                >
                  <Sparkles className="size-3.5 mr-2 text-amber-600" />
                  <span>Load Restaurant &amp; Bar Roles</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <button
              onClick={handleOpenCreate}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs shadow-indigo-500/20 active:scale-98 transition-all cursor-pointer"
            >
              <Plus className="size-3.5" />
              <span>Create Role</span>
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-4 shadow-2xs flex items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search roles by name or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200/90 rounded-xl pl-9 pr-3.5 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>
          <span className="text-xs font-bold text-slate-400">
            {filteredRoles.length} {filteredRoles.length === 1 ? "Role" : "Roles"} Configured
          </span>
        </div>

        {/* Roles Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {rolesLoading ? (
            <div className="col-span-full p-12 text-center flex flex-col items-center justify-center bg-white rounded-3xl border border-slate-200/90">
              <Loader2 className="size-8 animate-spin text-indigo-600 mb-2" />
              <p className="text-xs font-bold text-slate-500">Loading Defined Roles...</p>
            </div>
          ) : filteredRoles.length === 0 ? (
            <div className="col-span-full p-12 text-center bg-white rounded-3xl border border-slate-200/90">
              <ShieldCheck className="size-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-700">No roles found</p>
              <p className="text-xs text-slate-400 mt-0.5">Use Preset Templates above or create a new custom role.</p>
            </div>
          ) : (
            filteredRoles.map((role: any) => {
              const permCount = role.permissions?.length || 0;
              return (
                <div
                  key={role.id}
                  className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs hover:border-indigo-300 hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="size-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
                        <ShieldCheck className="size-5" />
                      </div>
                      <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                        {permCount} Privileges
                      </span>
                    </div>

                    <h3 className="text-sm font-black text-slate-900 tracking-tight">{role.name}</h3>
                    <p className="text-xs text-slate-500 font-medium mt-1 line-clamp-2">
                      {role.description || "Custom role with specific access privileges."}
                    </p>
                  </div>

                  <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                      Role ID #{role.id}
                    </span>
                    <button
                      onClick={() => handleOpenEdit(role)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 transition-colors cursor-pointer"
                    >
                      <Edit2 className="size-3 text-slate-500" />
                      <span>Edit Privileges</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Role Create / Edit Dialog */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] p-0 bg-white text-slate-900 border border-slate-200 rounded-3xl overflow-hidden font-sans flex flex-col">
          <div className="p-6 border-b border-slate-100 bg-slate-50/50 shrink-0">
            <DialogTitle className="text-base font-black text-slate-900">
              {editingId ? "Edit Role & System Permissions" : "Create New Access Role"}
            </DialogTitle>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Specify the role title and select exact granular permissions granted to this tier.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4 flex-1 overflow-y-auto">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Role Title *</label>
              <input
                required
                type="text"
                placeholder="e.g. Lead Bartender, Head Cashier, Store Auditor"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Description</label>
              <input
                type="text"
                placeholder="Summary of responsibilities and permissions"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3.5 py-2.5 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            {/* Permissions Matrix */}
            <div className="space-y-2 pt-3 border-t border-slate-100">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
                <div>
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Granted Permissions
                  </label>
                  <span className="text-xs font-black text-indigo-600">
                    {formData.permission_ids.length} of {permissions?.length || 0} permissions active
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSelectAllPerms}
                    className="text-[10px] font-bold text-indigo-600 hover:text-indigo-800 px-2 py-1 rounded-lg bg-indigo-50 border border-indigo-100 cursor-pointer"
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    onClick={handleClearPerms}
                    className="text-[10px] font-bold text-rose-600 hover:text-rose-800 px-2 py-1 rounded-lg bg-rose-50 border border-rose-100 cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>

              {/* Permission Filter */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filter permissions by keyword (e.g. sale, batch, expense, post)..."
                  value={permSearch}
                  onChange={(e) => setPermSearch(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200/90 rounded-xl pl-8 pr-3 py-1.5 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none"
                />
              </div>

              <div className="max-h-64 overflow-y-auto p-2 border border-slate-200/80 rounded-2xl bg-slate-50/50 space-y-1.5 custom-scrollbar">
                {permsLoading ? (
                  <div className="p-6 text-center">
                    <Loader2 className="size-5 animate-spin mx-auto text-indigo-600" />
                  </div>
                ) : filteredPermissions.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">No matching permissions found</div>
                ) : (
                  filteredPermissions.map((perm: any) => {
                    const isChecked = formData.permission_ids.includes(perm.id);
                    return (
                      <label
                        key={perm.id}
                        className={cn(
                          "flex items-start gap-2.5 p-2 rounded-xl border text-xs cursor-pointer transition-colors",
                          isChecked
                            ? "bg-indigo-50/80 border-indigo-200 text-indigo-900"
                            : "bg-white border-slate-200/70 text-slate-700 hover:bg-slate-100/50"
                        )}
                      >
                        <input
                          type="checkbox"
                          className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 size-4"
                          checked={isChecked}
                          onChange={() => togglePermission(perm.id)}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-xs leading-tight">{perm.name}</p>
                          <p className="text-[10px] text-slate-400 font-mono mt-0.5 truncate">{perm.codename}</p>
                        </div>
                      </label>
                    );
                  })
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createRole.isPending || updateRole.isPending}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs shadow-indigo-500/20 transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
              >
                {createRole.isPending || updateRole.isPending ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="size-3.5" />
                )}
                <span>Save Role Matrix</span>
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
