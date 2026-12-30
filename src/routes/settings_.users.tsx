import React, { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useUsers, useCreateUser, useUpdateUser, useRoles, useBranches } from "@/lib/api-hooks";
import { WORKSPACES, resolveUserWorkspaces } from "@/lib/workspaces";
import {
  Loader2,
  Plus,
  Users,
  Search,
  Shield,
  Building,
  UserCheck,
  ArrowLeft,
  Mail,
  KeyRound,
  CheckCircle2,
  Edit2,
  Sparkles,
  ShieldCheck,
  X,
  Power,
  History,
  Eye,
  EyeOff,
  Wand2,
  Download,
  MapPin,
  Clock,
} from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/settings_/users")({
  head: () => ({
    meta: [
      { title: "Team & User Management — Fahari Nexus" },
      { name: "description", content: "Manage staff accounts, credentials, system roles, and HR employee linkages." },
    ],
  }),
  component: UsersManagementPage,
});

function UsersManagementPage() {
  const queryClient = useQueryClient();
  const { data: users, isLoading } = useUsers();
  const { data: roles } = useRoles();
  const { data: branchesData } = useBranches();
  const branches = branchesData?.results || (Array.isArray(branchesData) ? branchesData : []);

  const createUser = useCreateUser();
  const updateUser = useUpdateUser();

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkRoleId, setBulkRoleId] = useState("");
  const [isBulkBusy, setIsBulkBusy] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<"account" | "access">("account");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const [resetTarget, setResetTarget] = useState<any | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [isResetting, setIsResetting] = useState(false);

  const [detailUser, setDetailUser] = useState<any | null>(null);

  const usersList = useMemo(
    () => (Array.isArray(users) ? users : (users as any)?.results || []),
    [users]
  );
  const rolesList = useMemo(
    () => (Array.isArray(roles) ? roles : (roles as any)?.results || []),
    [roles]
  );

  const [formData, setFormData] = useState({
    username: "",
    first_name: "",
    last_name: "",
    email: "",
    password: "",
    link_to_hr: false,
    send_welcome_email: false,
    role_ids: [] as number[],
    primary_branch_id: "" as string,
    allowed_branch_ids: [] as number[],
  });

  const { data: detailActivity = [], isLoading: loadingActivity } = useQuery({
    queryKey: ["user-activity", detailUser?.id],
    enabled: Boolean(detailUser?.id),
    queryFn: async () => {
      const { data } = await api.get(`/api/v1/accounts/users/${detailUser.id}/activity/`);
      return Array.isArray(data) ? data : [];
    },
  });

  const previewWorkspaces = useMemo(() => {
    const selectedNames = rolesList
      .filter((r: any) => formData.role_ids.includes(r.id))
      .map((r: any) => r.name);
    if (selectedNames.length === 0) return [];
    return resolveUserWorkspaces({ roles: selectedNames });
  }, [rolesList, formData.role_ids]);

  const filteredUsers = useMemo(() => {
    return usersList.filter((u: any) => {
      if (statusFilter === "active" && !u.is_active) return false;
      if (statusFilter === "inactive" && u.is_active) return false;
      if (roleFilter !== "all") {
        const hasRole = (u.company_roles || []).some((r: any) => String(r.id) === roleFilter);
        if (!hasRole) return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${u.username} ${u.first_name || ""} ${u.last_name || ""} ${u.email || ""} ${u.primary_branch_name || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [usersList, statusFilter, roleFilter, search]);

  const handleToggleActive = async (u: any) => {
    try {
      await api.post(`/api/v1/accounts/users/${u.id}/toggle-active/`);
      toast.success(`User ${u.is_active ? "deactivated" : "activated"}`);
      await queryClient.invalidateQueries({ queryKey: ["users"] });
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to update user status");
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget || newPassword.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    setIsResetting(true);
    try {
      await api.post(`/api/v1/accounts/users/${resetTarget.id}/reset-password/`, { new_password: newPassword });
      toast.success(`Password reset for @${resetTarget.username}`);
      setResetTarget(null);
      setNewPassword("");
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to reset password");
    } finally {
      setIsResetting(false);
    }
  };

  const handleOpenCreate = () => {
    setEditingId(null);
    setModalTab("account");
    setShowPassword(false);
    const defaultBranchId = branches[0]?.id ? String(branches[0].id) : "";
    setFormData({
      username: "",
      first_name: "",
      last_name: "",
      email: "",
      password: "",
      link_to_hr: true,
      send_welcome_email: false,
      role_ids: [],
      primary_branch_id: defaultBranchId,
      allowed_branch_ids: defaultBranchId ? [Number(defaultBranchId)] : [],
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (user: any) => {
    setEditingId(user.id);
    setModalTab("account");
    setShowPassword(false);
    setFormData({
      username: user.username,
      first_name: user.first_name || "",
      last_name: user.last_name || "",
      email: user.email || "",
      password: "",
      link_to_hr: user.is_employee || false,
      send_welcome_email: false,
      role_ids: user.company_roles?.map((r: any) => r.id) || [],
      primary_branch_id: user.primary_branch_id ? String(user.primary_branch_id) : "",
      allowed_branch_ids: Array.isArray(user.allowed_branch_ids) ? user.allowed_branch_ids : [],
    });
    setIsModalOpen(true);
  };

  const handleGeneratePassword = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
    let pw = "";
    for (let i = 0; i < 10; i++) pw += chars.charAt(Math.floor(Math.random() * chars.length));
    pw += "!9";
    setFormData((prev) => ({ ...prev, password: pw }));
    setShowPassword(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: any = { ...formData };
      if (!payload.password) delete payload.password;
      if (!payload.primary_branch_id) payload.primary_branch_id = null;

      if (editingId) {
        await updateUser.mutateAsync({ id: editingId, data: payload });
        toast.success("Staff profile updated successfully");
      } else {
        await createUser.mutateAsync(payload);
        toast.success("New user created successfully");
      }
      setIsModalOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["users"] });
      await queryClient.invalidateQueries({ queryKey: ["employees"] });
    } catch (err: any) {
      const d = err?.response?.data;
      toast.error(d?.detail || d?.username?.[0] || d?.role_ids?.[0] || "Failed to save user account");
    }
  };

  const handleBulkAction = async (action: "activate" | "deactivate" | "assign_role") => {
    if (selectedIds.length === 0) return;
    if (action === "assign_role" && !bulkRoleId) {
      toast.error("Select a role to assign.");
      return;
    }
    setIsBulkBusy(true);
    try {
      const { data } = await api.post("/api/v1/accounts/users/bulk-action/", {
        action,
        user_ids: selectedIds,
        ...(action === "assign_role" ? { role_id: Number(bulkRoleId) } : {}),
      });
      toast.success(`Updated ${data.updated ?? selectedIds.length} user(s).`);
      setSelectedIds([]);
      await queryClient.invalidateQueries({ queryKey: ["users"] });
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Bulk action failed.");
    } finally {
      setIsBulkBusy(false);
    }
  };

  const handleExportCsv = () => {
    const headers = ["ID", "Username", "Full Name", "Email", "Roles", "Primary Branch", "Status", "HR Linked", "Last Login"];
    const rows = filteredUsers.map((u: any) => {
      const name = `${u.first_name || ""} ${u.last_name || ""}`.trim() || u.username;
      const rolesStr = (u.company_roles || []).map((r: any) => r.name).join(" | ");
      return [
        u.id,
        u.username,
        `"${name.replace(/"/g, '""')}"`,
        u.email || "",
        `"${rolesStr}"`,
        `"${u.primary_branch_name || "Global"}"`,
        u.is_active ? "Active" : "Inactive",
        u.is_employee ? "Yes" : "No",
        u.last_login ? String(u.last_login).slice(0, 16) : "Never",
      ].join(",");
    });
    const blob = new Blob([[headers.join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "staff_directory.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const toggleRole = (roleId: number) => {
    setFormData((prev) => ({
      ...prev,
      role_ids: prev.role_ids.includes(roleId)
        ? prev.role_ids.filter((id) => id !== roleId)
        : [...prev.role_ids, roleId],
    }));
  };

  const toggleAllowedBranch = (branchId: number) => {
    setFormData((prev) => ({
      ...prev,
      allowed_branch_ids: prev.allowed_branch_ids.includes(branchId)
        ? prev.allowed_branch_ids.filter((id) => id !== branchId)
        : [...prev.allowed_branch_ids, branchId],
    }));
  };

  const hrLinkedCount = usersList.filter((u: any) => u.is_employee).length;
  const activeCount = usersList.filter((u: any) => u.is_active).length;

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
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                Staff Directory
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Team &amp; User Accounts
            </h1>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Provision accounts, assign multi-branch access &amp; roles, invite staff via email, and inspect user audit trails.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
            <button
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 shadow-2xs cursor-pointer"
            >
              <Download className="size-3.5 text-emerald-600" />
              <span>Export CSV</span>
            </button>
            <Link
              to="/settings/audit"
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 shadow-2xs transition-all cursor-pointer"
            >
              <History className="size-3.5 text-amber-600" />
              <span>Audit Trails</span>
            </Link>
            <Link
              to="/settings/roles"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 shadow-2xs transition-all cursor-pointer"
            >
              <ShieldCheck className="size-3.5 text-indigo-600" />
              <span>Roles &amp; Permissions</span>
            </Link>
            <button
              onClick={handleOpenCreate}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs shadow-indigo-500/20 active:scale-98 transition-all cursor-pointer"
            >
              <Plus className="size-3.5" />
              <span>Add Staff User</span>
            </button>
          </div>
        </div>

        {/* KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
            <div className="size-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
              <Users className="size-5" />
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase text-slate-400">Total Accounts</div>
              <div className="text-2xl font-black text-slate-900">{usersList.length}</div>
            </div>
          </div>
          <div className="bg-white border border-emerald-200/80 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
            <div className="size-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <CheckCircle2 className="size-5" />
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase text-emerald-600">Active Staff</div>
              <div className="text-2xl font-black text-emerald-700">{activeCount}</div>
            </div>
          </div>
          <div className="bg-white border border-sky-200/80 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
            <div className="size-11 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center font-bold">
              <UserCheck className="size-5" />
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase text-sky-600">HR Linked Profiles</div>
              <div className="text-2xl font-black text-sky-700">{hrLinkedCount}</div>
            </div>
          </div>
        </div>

        {/* Filter & Bulk Action Toolbar */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-3.5 shadow-2xs space-y-3">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                {(["all", "active", "inactive"] as const).map((st) => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={cn(
                      "px-3 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer",
                      statusFilter === st ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500"
                    )}
                  >
                    {st}
                  </button>
                ))}
              </div>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700"
              >
                <option value="all">All Roles</option>
                {rolesList.map((r: any) => (
                  <option key={r.id} value={String(r.id)}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="relative w-full md:w-72">
              <Search className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, username, email, branch..."
                className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100 bg-indigo-50/60 px-3 py-2 rounded-xl text-xs">
              <span className="font-bold text-indigo-900">{selectedIds.length} user(s) selected</span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  disabled={isBulkBusy}
                  onClick={() => handleBulkAction("activate")}
                  className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
                >
                  Activate
                </button>
                <button
                  disabled={isBulkBusy}
                  onClick={() => handleBulkAction("deactivate")}
                  className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                >
                  Deactivate
                </button>
                <select
                  value={bulkRoleId}
                  onChange={(e) => setBulkRoleId(e.target.value)}
                  className="h-7 px-2 rounded-lg border border-slate-200 bg-white text-xs font-bold"
                >
                  <option value="">Assign Role...</option>
                  {rolesList.map((r: any) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
                <button
                  disabled={isBulkBusy || !bulkRoleId}
                  onClick={() => handleBulkAction("assign_role")}
                  className="px-3 py-1 rounded-lg bg-indigo-600 text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  Apply Role
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Users Table */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-2xs overflow-hidden">
          {isLoading ? (
            <div className="p-12 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
              <Loader2 className="size-4 animate-spin text-indigo-600" /> Loading staff accounts...
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="p-12 text-center">
              <Users className="size-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-700">No staff accounts found</p>
              <p className="text-xs text-slate-400 mt-0.5">Try adjusting your search criteria or add a new user.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="py-3.5 pl-4 pr-2 w-8">
                      <input
                        type="checkbox"
                        checked={filteredUsers.length > 0 && selectedIds.length === filteredUsers.length}
                        onChange={(e) =>
                          setSelectedIds(e.target.checked ? filteredUsers.map((u: any) => u.id) : [])
                        }
                        className="rounded border-slate-300"
                      />
                    </th>
                    <th className="py-3.5 px-3">Staff Member</th>
                    <th className="py-3.5 px-4">Contact &amp; Branch</th>
                    <th className="py-3.5 px-4">Assigned Roles</th>
                    <th className="py-3.5 px-4">Status &amp; Activity</th>
                    <th className="py-3.5 px-4 sm:px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {filteredUsers.map((user: any) => {
                    const fullName = `${user.first_name || ""} ${user.last_name || ""}`.trim() || user.username;
                    const initials = (user.first_name?.[0] || user.username[0] || "U").toUpperCase();
                    const checked = selectedIds.includes(user.id);

                    return (
                      <tr key={user.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 pl-4 pr-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setSelectedIds((prev) =>
                                e.target.checked ? [...prev, user.id] : prev.filter((id) => id !== user.id)
                              )
                            }
                            className="rounded border-slate-300"
                          />
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="flex items-center gap-3">
                            <div className="size-9 rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-800 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs">
                              {initials}
                            </div>
                            <div>
                              <span className="font-bold text-slate-900 block text-xs">{fullName}</span>
                              <span className="text-[10px] text-slate-400 font-mono">@{user.username}</span>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="text-slate-800 text-xs font-semibold">{user.email || "No email"}</div>
                          <div className="text-[10px] text-slate-400 mt-0.5 flex items-center gap-1">
                            <MapPin className="size-2.5" />
                            {user.primary_branch_name || "Global / All Branches"}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap gap-1.5">
                            {user.is_superuser && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                Super Admin
                              </span>
                            )}
                            {user.company_roles?.length > 0 ? (
                              user.company_roles.map((r: any) => (
                                <span
                                  key={r.id}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200"
                                >
                                  <Shield className="size-2.5" />
                                  <span>{r.name}</span>
                                </span>
                              ))
                            ) : !user.is_superuser ? (
                              <span className="text-[10px] font-semibold text-slate-400 italic">No assigned roles</span>
                            ) : null}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex flex-col gap-1 items-start">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={cn(
                                  "inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border",
                                  user.is_active
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                    : "bg-rose-50 text-rose-700 border-rose-200"
                                )}
                              >
                                {user.is_active ? "Active" : "Inactive"}
                              </span>
                              {user.is_employee && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                                  <UserCheck className="size-2.5" /> HR
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-slate-400 inline-flex items-center gap-1">
                              <Clock className="size-2.5" />
                              {user.last_login ? `Last: ${String(user.last_login).slice(0, 10)}` : "Never logged in"}
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 sm:px-6 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setDetailUser(user)}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Eye className="size-3" /> Audit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(user)}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Edit2 className="size-3" /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setResetTarget(user);
                                setNewPassword("");
                              }}
                              className="p-1.5 rounded-lg border border-slate-200 hover:bg-amber-50 text-amber-700 cursor-pointer"
                              title="Reset Password"
                            >
                              <KeyRound className="size-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleActive(user)}
                              className={cn(
                                "p-1.5 rounded-lg border cursor-pointer",
                                user.is_active
                                  ? "border-rose-200 hover:bg-rose-50 text-rose-600"
                                  : "border-emerald-200 hover:bg-emerald-50 text-emerald-600"
                              )}
                              title={user.is_active ? "Deactivate User" : "Activate User"}
                            >
                              <Power className="size-3.5" />
                            </button>
                          </div>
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

      {/* Upgraded User Create / Edit Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-2xl p-0 bg-white text-slate-900 border border-slate-200 rounded-3xl overflow-hidden font-sans max-h-[90vh] flex flex-col">
          <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/80 flex items-center justify-between">
            <div>
              <DialogTitle className="text-base font-black text-slate-900">
                {editingId ? "Edit Staff User" : "Create New Staff Account"}
              </DialogTitle>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                Configure account identity, credentials, branch access, and operational roles.
              </p>
            </div>
            <div className="flex items-center bg-slate-200/70 p-1 rounded-xl text-xs font-bold">
              <button
                type="button"
                onClick={() => setModalTab("account")}
                className={cn(
                  "px-3 py-1 rounded-lg cursor-pointer transition-all",
                  modalTab === "account" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600"
                )}
              >
                1. Identity &amp; Security
              </button>
              <button
                type="button"
                onClick={() => setModalTab("access")}
                className={cn(
                  "px-3 py-1 rounded-lg cursor-pointer transition-all",
                  modalTab === "access" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600"
                )}
              >
                2. Branches &amp; Roles
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto flex flex-col">
            <div className="p-6 space-y-5 flex-1 overflow-y-auto">
              {modalTab === "account" ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">First Name</label>
                      <input
                        type="text"
                        value={formData.first_name}
                        onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                        placeholder="e.g., Benjamin"
                        className="w-full h-10 bg-slate-50 border border-slate-200 rounded-xl px-3 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Last Name</label>
                      <input
                        type="text"
                        value={formData.last_name}
                        onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                        placeholder="e.g., Kimani"
                        className="w-full h-10 bg-slate-50 border border-slate-200 rounded-xl px-3 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Username *</label>
                      <input
                        required
                        type="text"
                        value={formData.username}
                        onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                        placeholder="e.g., kimani.benjamin"
                        className="w-full h-10 bg-slate-50 border border-slate-200 rounded-xl px-3 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Email Address</label>
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="staff@company.co.ke"
                        className="w-full h-10 bg-slate-50 border border-slate-200 rounded-xl px-3 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        {editingId ? "New Password (leave blank to keep existing)" : "Temporary Password *"}
                      </label>
                      <button
                        type="button"
                        onClick={handleGeneratePassword}
                        className="text-[11px] font-bold text-indigo-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Wand2 className="size-3" /> Generate Strong Password
                      </button>
                    </div>
                    <div className="relative">
                      <input
                        type={showPassword ? "text" : "password"}
                        required={!editingId}
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        placeholder={editingId ? "••••••••" : "Enter temporary password"}
                        className="w-full h-10 bg-slate-50 border border-slate-200 rounded-xl pl-3 pr-10 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                  </div>

                  {!editingId && (
                    <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.send_welcome_email}
                        onChange={(e) => setFormData({ ...formData, send_welcome_email: e.target.checked })}
                        className="mt-0.5 rounded border-slate-300 text-indigo-600 size-4"
                      />
                      <div>
                        <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                          <Mail className="size-3.5 text-indigo-600" /> Email Login Credentials to Staff
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Automatically sends username and temporary password to the email above.
                        </div>
                      </div>
                    </label>
                  )}
                </>
              ) : (
                <>
                  {branches.length > 0 && (
                    <div className="space-y-3">
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Primary Branch</label>
                        <select
                          value={formData.primary_branch_id}
                          onChange={(e) => setFormData({ ...formData, primary_branch_id: e.target.value })}
                          className="w-full h-10 bg-slate-50 border border-slate-200 rounded-xl px-3 text-xs font-bold text-slate-800 focus:outline-none"
                        >
                          <option value="">All Branches / Global</option>
                          {branches.map((b: any) => (
                            <option key={b.id} value={b.id}>
                              {b.name} ({b.city || "Branch"})
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                          Allowed Branches (Multi-Branch Access)
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          {branches.map((b: any) => {
                            const checked = formData.allowed_branch_ids.includes(b.id);
                            return (
                              <label
                                key={b.id}
                                className={cn(
                                  "flex items-center gap-2 p-2.5 rounded-xl border text-xs font-semibold cursor-pointer",
                                  checked
                                    ? "bg-teal-50/70 border-teal-200 text-teal-900"
                                    : "bg-slate-50 border-slate-200/80 text-slate-700"
                                )}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleAllowedBranch(b.id)}
                                  className="rounded border-slate-300 text-teal-600 size-4"
                                />
                                <span>{b.name}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                      Assign System Roles
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {rolesList.map((role: any) => {
                        const isChecked = formData.role_ids.includes(role.id);
                        return (
                          <label
                            key={role.id}
                            className={cn(
                              "flex items-center gap-2 p-2.5 rounded-xl border text-xs font-bold cursor-pointer transition-colors",
                              isChecked
                                ? "bg-indigo-50/70 border-indigo-200 text-indigo-900"
                                : "bg-slate-50 border-slate-200/80 text-slate-700 hover:bg-slate-100/60"
                            )}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleRole(role.id)}
                              className="rounded border-slate-300 text-indigo-600 size-4"
                            />
                            <span>{role.name}</span>
                          </label>
                        );
                      })}
                    </div>

                    {previewWorkspaces.length > 0 && (
                      <div className="mt-2 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                          Workspaces Unlocked ({previewWorkspaces.length})
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {previewWorkspaces.map((wsId) => (
                            <span
                              key={wsId}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200"
                            >
                              <Sparkles className="size-2.5" />
                              {WORKSPACES[wsId]?.label}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <label className="flex items-start gap-2.5 p-3.5 rounded-2xl border border-slate-200 bg-slate-50/60 cursor-pointer">
                    <input
                      type="checkbox"
                      className="mt-0.5 rounded border-slate-300 text-indigo-600 size-4"
                      checked={formData.link_to_hr}
                      onChange={(e) => setFormData({ ...formData, link_to_hr: e.target.checked })}
                    />
                    <div>
                      <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <Building className="size-3.5 text-indigo-600" /> Link to HR Employee Profile
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Automatically creates an HR Employee profile with name, email, and role designation for projects &amp; payroll.
                      </div>
                    </div>
                  </label>
                </>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2">
              <div className="text-[11px] text-slate-400 font-semibold">
                {modalTab === "account" ? (
                  <button
                    type="button"
                    onClick={() => setModalTab("access")}
                    className="text-indigo-600 font-bold hover:underline cursor-pointer"
                  >
                    Next: Branches &amp; Roles →
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setModalTab("account")}
                    className="text-slate-600 font-bold hover:underline cursor-pointer"
                  >
                    ← Back: Identity &amp; Security
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-200/60 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createUser.isPending || updateUser.isPending}
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  {(createUser.isPending || updateUser.isPending) ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="size-3.5" />
                  )}
                  <span>{editingId ? "Save Changes" : "Create Staff User"}</span>
                </button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Reset Password Dialog */}
      <Dialog open={!!resetTarget} onOpenChange={(open) => !open && setResetTarget(null)}>
        <DialogContent className="sm:max-w-md p-0 bg-white text-slate-900 border border-slate-200 rounded-3xl overflow-hidden font-sans">
          <div className="p-6 border-b border-slate-100 bg-slate-50/50">
            <DialogTitle className="text-base font-black text-slate-900">
              Reset Password for @{resetTarget?.username}
            </DialogTitle>
          </div>
          <form onSubmit={handleResetPassword} className="p-6 space-y-4">
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new password (min 6 chars)"
              className="w-full h-10 bg-slate-50 border border-slate-200 rounded-xl px-3 text-xs"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isResetting}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white cursor-pointer"
              >
                {isResetting ? "Resetting..." : "Reset Password"}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* User Detail & Audit Drawer */}
      {detailUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex justify-end">
          <div className="bg-white w-full max-w-lg h-full shadow-2xl border-l border-slate-200 flex flex-col">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-indigo-600">
                  @{detailUser.username}
                </p>
                <h3 className="text-base font-black text-slate-900">
                  {`${detailUser.first_name || ""} ${detailUser.last_name || ""}`.trim() || detailUser.username}
                </h3>
              </div>
              <button
                onClick={() => setDetailUser(null)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 cursor-pointer"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
              <div className="grid grid-cols-2 gap-3 bg-slate-50 rounded-xl p-4 border border-slate-200/80">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Primary Branch</span>
                  <span className="font-bold text-slate-800">{detailUser.primary_branch_name || "Global"}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Permissions Count</span>
                  <span className="font-bold text-indigo-700">{(detailUser.permissions || []).length} permission(s)</span>
                </div>
                <div className="col-span-2">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Allowed Branches</span>
                  <span className="font-semibold text-slate-700">
                    {(detailUser.allowed_branches || []).length > 0
                      ? detailUser.allowed_branches.map((b: any) => b.name).join(", ")
                      : "All / Default"}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-black text-slate-800 uppercase text-[10px] tracking-wider">
                  Recent User Activity &amp; Audit Trail
                </h4>
                {loadingActivity ? (
                  <p className="text-slate-400">Loading activity...</p>
                ) : detailActivity.length === 0 ? (
                  <p className="text-slate-400">No recorded activity logs for this user.</p>
                ) : (
                  <div className="space-y-2">
                    {detailActivity.map((log: any) => (
                      <div key={log.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-indigo-700 uppercase text-[10px]">
                            {log.action} · {log.target}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {log.created_on ? String(log.created_on).slice(0, 16).replace("T", " ") : ""}
                          </span>
                        </div>
                        <p className="text-slate-700">{log.details}</p>
                        {log.ip_address && <span className="text-[10px] text-slate-400">IP: {log.ip_address}</span>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
