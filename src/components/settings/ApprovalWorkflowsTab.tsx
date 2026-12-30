import React from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck, Mail, Bell, CheckCircle2 } from "lucide-react";
import { api } from "@/lib/api";
import { useRoles, useUsers } from "@/lib/api-hooks";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export function ApprovalWorkflowsTab() {
  const qc = useQueryClient();
  const { data: rules = [], isLoading } = useQuery({
    queryKey: ["approvals", "rules"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/approvals/rules/");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });
  const { data: roles = [] } = useRoles();
  const { data: users = [] } = useUsers();

  const updateRule = useMutation({
    mutationFn: async ({ id, payload }: { id: number; payload: any }) => {
      const { data } = await api.patch(`/api/v1/approvals/rules/${id}/`, payload);
      return data;
    },
    onSuccess: () => {
      toast.success("Approval workflow rule updated.");
      qc.invalidateQueries({ queryKey: ["approvals", "rules"] });
    },
    onError: (err: any) => toast.error(err?.response?.data?.error || "Failed to update rule."),
  });

  const roleList: any[] = Array.isArray(roles) ? roles : (roles as any)?.results || [];
  const userList: any[] = Array.isArray(users) ? users : (users as any)?.results || [];

  const toggleIdInArray = (arr: number[], id: number) =>
    arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id];

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs space-y-6">
      <div className="border-b border-slate-100 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
            <ShieldCheck className="size-5 text-blue-600" />
            Document Approval Workflows
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure who can approve Quotations, Customer LPOs, Invoices, Supplier Vouchers, Casual Payouts, Facilitations, Work Plans, and Leave.
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-24 w-full rounded-2xl" />
        </div>
      ) : (
        <div className="space-y-4">
          {(rules as any[]).map((rule: any) => (
            <div
              key={rule.id}
              className={cn(
                "rounded-2xl border p-4 space-y-4 text-xs transition-all",
                rule.is_active ? "border-blue-200 bg-blue-50/20" : "border-slate-200 bg-slate-50/40"
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(rule.is_active)}
                      onChange={(e) =>
                        updateRule.mutate({ id: rule.id, payload: { is_active: e.target.checked } })
                      }
                      className="size-4 rounded border-slate-300 text-blue-600"
                    />
                    <span className="text-sm font-black text-slate-900">{rule.document_label}</span>
                  </label>
                  <span
                    className={cn(
                      "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border",
                      rule.is_active
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-slate-100 text-slate-500 border-slate-200"
                    )}
                  >
                    {rule.is_active ? "Workflow Active" : "Disabled"}
                  </span>
                </div>

                <div className="flex items-center gap-4 flex-wrap">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 font-semibold">
                    <input
                      type="checkbox"
                      checked={Boolean(rule.notify_in_app)}
                      onChange={(e) =>
                        updateRule.mutate({ id: rule.id, payload: { notify_in_app: e.target.checked } })
                      }
                      className="rounded border-slate-300 text-blue-600"
                    />
                    <Bell className="size-3.5 text-amber-600" /> In-App Sound &amp; Toast
                  </label>

                  <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 font-semibold">
                    <input
                      type="checkbox"
                      checked={Boolean(rule.notify_via_email)}
                      onChange={(e) =>
                        updateRule.mutate({ id: rule.id, payload: { notify_via_email: e.target.checked } })
                      }
                      className="rounded border-slate-300 text-blue-600"
                    />
                    <Mail className="size-3.5 text-blue-600" /> Resend Email Alert
                  </label>

                  <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 font-semibold">
                    <input
                      type="checkbox"
                      checked={Boolean(rule.allow_self_approval)}
                      onChange={(e) =>
                        updateRule.mutate({ id: rule.id, payload: { allow_self_approval: e.target.checked } })
                      }
                      className="rounded border-slate-300 text-blue-600"
                    />
                    <CheckCircle2 className="size-3.5 text-slate-500" /> Allow Self-Approval
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-200/70">
                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-400 mb-1.5">
                    Authorized Approver Roles
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {roleList.map((r: any) => {
                      const active = (rule.approver_roles || []).includes(r.id);
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() =>
                            updateRule.mutate({
                              id: rule.id,
                              payload: { approver_roles: toggleIdInArray(rule.approver_roles || [], r.id) },
                            })
                          }
                          className={cn(
                            "px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors",
                            active
                              ? "bg-blue-600 text-white border-blue-600"
                              : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                          )}
                        >
                          {r.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-[10px] font-bold uppercase text-slate-400 mb-1.5">
                    Specific Named Approvers (Optional)
                  </p>
                  <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                    {userList.map((u: any) => {
                      const active = (rule.approver_users || []).includes(u.id);
                      return (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() =>
                            updateRule.mutate({
                              id: rule.id,
                              payload: { approver_users: toggleIdInArray(rule.approver_users || [], u.id) },
                            })
                          }
                          className={cn(
                            "px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer transition-colors",
                            active
                              ? "bg-indigo-600 text-white border-indigo-600"
                              : "bg-white text-slate-600 border-slate-200 hover:bg-slate-100"
                          )}
                        >
                          {u.first_name || u.username}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
