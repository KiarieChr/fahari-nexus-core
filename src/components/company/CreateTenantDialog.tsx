import React, { useState } from "react";
import { createPortal } from "react-dom";
import { Building2, Plus, X } from "lucide-react";
import { api } from "@/lib/api";
import { toast } from "sonner";

interface CreateTenantDialogProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (company: { id: number; name: string }) => void;
}

export function CreateTenantDialog({ open, onClose, onCreated }: CreateTenantDialogProps) {
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone_number: "",
    tax_id: "",
    slogan: "",
    business_profile: "consultation",
  });

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSubmitting(true);
    try {
      const isService = form.business_profile === "consultation";
      const isHosp = form.business_profile === "hospitality";
      const { data } = await api.post("/api/v1/companies/", {
        ...form,
        enable_retail_mode: form.business_profile === "retail_wholesale" || form.business_profile === "mixed",
        enable_restaurant_mode: isHosp,
        enable_consultation_mode: isService || form.business_profile === "mixed",
        enable_project_management: isService || form.business_profile === "mixed",
        enable_teams_dispatch: isService || form.business_profile === "mixed",
        enable_hr_module: true,
      });
      toast.success(`Tenant "${data.name}" created.`);
      setForm({
        name: "",
        email: "",
        phone_number: "",
        tax_id: "",
        slogan: "",
        business_profile: "consultation",
      });
      onClose();
      onCreated?.(data);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || err?.response?.data?.error || "Failed to create tenant.");
    } finally {
      setSubmitting(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 text-xs">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
            <Building2 className="size-4 text-indigo-600" />
            Create New Tenant / Company
          </h2>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
            <X className="size-4 text-slate-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Company Name *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Apex Automation Ltd"
              className="w-full h-9 px-3 rounded-xl border border-slate-200"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Business Mode</label>
              <select
                value={form.business_profile}
                onChange={(e) => setForm({ ...form, business_profile: e.target.value })}
                className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white font-semibold"
              >
                <option value="consultation">Service &amp; Project Operations</option>
                <option value="retail_wholesale">Retail &amp; Wholesale POS</option>
                <option value="hospitality">Hospitality / Restaurant</option>
                <option value="mixed">Mixed Enterprise</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">KRA Tax PIN</label>
              <input
                value={form.tax_id}
                onChange={(e) => setForm({ ...form, tax_id: e.target.value })}
                placeholder="e.g. P051234567Z"
                className="w-full h-9 px-3 rounded-xl border border-slate-200"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Official Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="info@company.com"
                className="w-full h-9 px-3 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Official Phone</label>
              <input
                value={form.phone_number}
                onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
                placeholder="+2547..."
                className="w-full h-9 px-3 rounded-xl border border-slate-200"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Company Slogan / Motto</label>
            <input
              value={form.slogan}
              onChange={(e) => setForm({ ...form, slogan: e.target.value })}
              placeholder="Optional tagline for branded documents..."
              className="w-full h-9 px-3 rounded-xl border border-slate-200"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-xl border border-slate-200 font-bold text-slate-600 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-9 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Plus className="size-3.5" />
              {submitting ? "Creating..." : "Create & Switch Tenant"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
