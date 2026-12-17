import React, { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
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
  Lock,
  Edit2,
  Sparkles,
  ShieldCheck,
  Building2,
  X,
  Power,
  History,
} from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/settings_/users")({
  head: () => ({
    meta: [
      { title: "Team & User Management â€” Fahari Nexus" },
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
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [resetTarget, setResetTarget] = useState<any | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [isResetting, setIsResetting] = useState(false);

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
    role_ids: [] as number[],
    primary_branch_id: "" as string,
  });

  const previewWorkspaces = useMemo(() => {
    const selectedNames = rolesList
      .filter((r: any) => formData.role_ids.includes(r.id))
      .map((r: any) => r.name);
    if (selectedNames.length === 0) return [];
    return resolveUserWorkspaces({ roles: selectedNames });
  }, [rolesList, formData.role_ids]);

  const handleToggleActive = async (u: any) => {
    try {
      const res = await api.post(`/api/v1/accounts/users/${u.id}/toggle-active/`);
      toast.success(res.data?.message || "User status updated");
      queryClient.invalidateQueries({ queryKey: ["users"] });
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
      const res = await api.post(`/api/v1/accounts/users/${resetTarget.id}/reset-password/`, {
        new_password: newPassword,
      });
      toast.success(res.data?.message || "Password reset successfully");
      setResetTarget(null);
      setNewPassword("");
    } catch (err: any) {
      toast.error(err?.response?.data?.error || "Failed to reset password");
    } finally {
      setIsResetting(false);
    }
  };

  const filteredUsers = usersList.filter((u: any) => {
    const matchesSearch =
      u.username.toLowerCase().includes(search.toLowerCase()) ||
      (u.first_name || "").toLowerCase().includes(search.toLowerCase()) ||
      (u.last_name || "").toLowerCase().includes(search.toLowerCase()) ||
      (u.email || "").toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;

    if (statusFilter === "active" && !u.is_active) return false;
    if (statusFilter === "inactive" && u.is_active) return false;

    if (roleFilter !== "all") {
      const userRoleIds = (u.company_roles || []).map((r: any) => String(r.id));
      if (!userRoleIds.includes(roleFilter)) return false;
    }

    return true;
  });

  const handleOpenCreate = () => {
    setEditingId(null);
    setFormData({
      username: "",
      first_name: "",
      last_name: "",
      email: "",
      password: "",
      link_to_hr: false,
      role_ids: [],
      primary_branch_id: branches[0]?.id ? String(branches[0].id) : "",
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (user: any) => {
    setEditingId(user.id);
    setFormData({
      username: user.username,
      first_name: user.first_name || "",
      last_name: user.last_name || "",
      email: user.email || "",
      password: "",
      link_to_hr: user.is_employee || false,
      role_ids: user.company_roles?.map((r: any) => r.id) || [],
      primary_branch_id: user.primary_branch_id ? String(user.primary_branch_id) : "",
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload: any = { ...formData };
      if (!payload.password) delete payload.password;
      if (!payload.primary_branch_id) delete payload.primary_branch_id;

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
      toast.error(err.response?.data?.detail || "Failed to save user account");
    }
  };

  const toggleRole = (roleId: number) => {
    setFormData((prev) => ({
      ...prev,
      role_ids: prev.role_ids.includes(roleId)
        ? prev.role_ids.filter((id) => id !== roleId)
        : [...prev.role_ids, roleId],
    }));
  };

  const hrLinkedCount = (users || []).filter((u: any) => u.is_employee).length;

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
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
              Team &amp; User Accounts
            </h1>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Provision cashier accounts, configure security credentials, assign branches, and link to HR payroll profiles.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap w-full sm:w-auto">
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

        {/* Quick KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
            <div className="size-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold">
              <Users className="size-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Active Users</p>
              <h3 className="text-xl font-black text-slate-900">{users?.length || 0}</h3>
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
            <div className="size-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
              <UserCheck className="size-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">HR Employee Linked</p>
              <h3 className="text-xl font-black text-slate-900">{hrLinkedCount}</h3>
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex items-center gap-3.5">
            <div className="size-11 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold">
              <Shield className="size-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Defined Roles</p>
              <h3 className="text-xl font-black text-slate-900">{roles?.length || 0}</h3>
            </div>
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-4 shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, username, or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200/90 rounded-xl pl-9 pr-3.5 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center bg-slate-100 p-1 rounded-xl gap-1">
              {(["all", "active", "inactive"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={cn(
                    "px-2.5 py-1 rounded-lg text-[11px] font-bold capitalize transition-all cursor-pointer",
                    statusFilter === st
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-500 hover:text-slate-800"
                  )}
                >
                  {st}
                </button>
              ))}
            </div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none cursor-pointer"
            >
              <option value="all">All Roles ({rolesList.length})</option>
              {rolesList.map((r: any) => (
                <option key={r.id} value={String(r.id)}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Users Table / Directory */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-2xs overflow-hidden">
          {isLoading ? (
            <div className="p-12 text-center flex flex-col items-center justify-center">
              <Loader2 className="size-8 animate-spin text-indigo-600 mb-2" />
              <p className="text-xs font-bold text-slate-500">Loading Staff Directory...</p>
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
                    <th className="py-3.5 px-4 sm:px-6">Staff Member</th>
                    <th className="py-3.5 px-4">Contact &amp; Username</th>
                    <th className="py-3.5 px-4">Assigned Roles</th>
                    <th className="py-3.5 px-4">HR Linkage</th>
                    <th className="py-3.5 px-4 sm:px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                  {filteredUsers.map((user: any) => {
                    const fullName = `${user.first_name || ""} ${user.last_name || ""}`.trim() || user.username;
                    const initials = (user.first_name?.[0] || user.username[0] || "U").toUpperCase();

                    return (
                      <tr key={user.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4 sm:px-6">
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
                          <div className="text-[10px] text-slate-400 mt-0.5">{user.phone || "No phone"}</div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap gap-1.5">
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
                            ) : (
                              <span className="text-[10px] font-semibold text-slate-400 italic">No assigned roles</span>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex flex-col gap-1 items-start">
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
                                <UserCheck className="size-2.5" /> HR Linked
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 sm:px-6 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(user)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 shadow-2xs transition-all cursor-pointer"
                            >
                              <Edit2 className="size-3 text-slate-500" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setResetTarget(user);
                                setNewPassword("");
                              }}
                              className="p-1.5 rounded-xl border border-slate-200 bg-white hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 transition-all cursor-pointer"
                              title="Reset Password"
                            >
                              <KeyRound className="size-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleActive(user)}
                              className={cn(
                                "p-1.5 rounded-xl border transition-all cursor-pointer",
                                user.is_active
                                  ? "border-slate-200 bg-white hover:bg-rose-50 text-slate-600 hover:text-rose-700"
                                  : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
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

      {/* User Create / Edit Dialog */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-lg p-0 bg-white text-slate-900 border border-slate-200 rounded-3xl overflow-hidden font-sans">
          <div className="p-6 border-b border-slate-100 bg-slate-50/50">
            <DialogTitle className="text-base font-black text-slate-900">
              {editingId ? "Edit Staff User" : "Create New Staff Account"}
            </DialogTitle>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Set personal details, login credentials, assigned branches, and operational roles.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">First Name</label>
                <input
                  type="text"
                  value={formData.first_name}
                  onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Last Name</label>
                <input
                  type="text"
                  value={formData.last_name}
                  onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Username *</label>
                <input
                  required
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Email Address</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                {editingId ? "Reset Password (leave empty to retain)" : "Temporary Password *"}
              </label>
              <input
                type="password"
                required={!editingId}
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder={editingId ? "â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢" : "Enter secure password"}
                className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            {branches.length > 0 && (
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Primary Branch</label>
                <select
                  value={formData.primary_branch_id}
                  onChange={(e) => setFormData({ ...formData, primary_branch_id: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none"
                >
                  <option value="">All Branches / Global</option>
                  {branches.map((b: any) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.city || "Branch"})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Role Assignment */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Assign System Roles
              </label>
              <div className="grid grid-cols-2 gap-2">
                {roles?.map((role: any) => {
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
                        className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 size-4"
                      />
                      <span>{role.name}</span>
                    </label>
                  );
                })}
              </div>
              {previewWorkspaces.length > 0 && (
                <div className="mt-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                    Merged Workspaces Granted ({previewWorkspaces.length})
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

            {!editingId && (
              <div className="pt-2 border-t border-slate-100">
                <label className="flex items-start gap-2.5 p-3 rounded-2xl border border-slate-200 bg-slate-50/60 cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 size-4"
                    checked={formData.link_to_hr}
                    onChange={(e) => setFormData({ ...formData, link_to_hr: e.target.checked })}
                  />
                  <div>
                    <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                      <Building className="size-3.5 text-indigo-600" /> Link to HR Employee Profile
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      Automatically creates an employee record for rota, shift scheduling, and payroll.
                    </div>
                  </div>
                </label>
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createUser.isPending || updateUser.isPending}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs shadow-indigo-500/20 transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
              >
                {createUser.isPending || updateUser.isPending ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="size-3.5" />
                )}
                <span>Save Staff Account</span>
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Reset Password Dialog */}
      <Dialog open={!!resetTarget} onOpenChange={(open) => !open && setResetTarget(null)}>
        <DialogContent className="sm:max-w-md p-0 bg-white text-slate-900 border border-slate-200 rounded-3xl overflow-hidden font-sans">
          <div className="p-6 border-b border-slate-100 bg-slate-50/50">
            <DialogTitle className="text-base font-black text-slate-900">
              Reset User Password
            </DialogTitle>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Set a new password for <span className="font-bold text-slate-800">@{resetTarget?.username}</span>. This action is logged in Audit Trails.
            </p>
          </div>
          <form onSubmit={handleResetPassword} className="p-6 space-y-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                New Password (min 6 chars)
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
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
                className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
              >
                {isResetting && <Loader2 className="size-3.5 animate-spin" />}
                <span>Reset Password</span>
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
