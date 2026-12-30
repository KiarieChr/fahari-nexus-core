import React, { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Mail, Send, Save, CheckCircle2 } from "lucide-react";
import { api } from "@/lib/api";
import { toast } from "sonner";

export function ResendEmailSettingsTab() {
  const qc = useQueryClient();
  const [testEmail, setTestEmail] = useState("");
  const [form, setForm] = useState({
    provider: "RESEND",
    api_key: "",
    from_name: "",
    from_email: "onboarding@resend.dev",
    reply_to: "",
    smtp_host: "",
    smtp_port: "587",
    smtp_username: "",
    smtp_password: "",
    is_active: true,
  });

  const { data: configs = [] } = useQuery({
    queryKey: ["integrations", "email-config"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/integrations/email-config/");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });

  useEffect(() => {
    const cfg = (configs as any[])[0];
    if (cfg) {
      setForm({
        provider: cfg.provider || "RESEND",
        api_key: cfg.api_key || "",
        from_name: cfg.from_name || "",
        from_email: cfg.from_email || "onboarding@resend.dev",
        reply_to: cfg.reply_to || "",
        smtp_host: cfg.smtp_host || "",
        smtp_port: String(cfg.smtp_port || 587),
        smtp_username: cfg.smtp_username || "",
        smtp_password: cfg.smtp_password || "",
        is_active: cfg.is_active !== false,
      });
    }
  }, [configs]);

  const saveConfig = useMutation({
    mutationFn: async () => {
      const payload = {
        ...form,
        smtp_port: form.smtp_port ? Number(form.smtp_port) : 587,
      };
      const existing = (configs as any[])[0];
      if (existing?.id) {
        const { data } = await api.put(`/api/v1/integrations/email-config/${existing.id}/`, payload);
        return data;
      }
      const { data } = await api.post("/api/v1/integrations/email-config/", payload);
      return data;
    },
    onSuccess: () => {
      toast.success("Resend / Email gateway configuration saved.");
      qc.invalidateQueries({ queryKey: ["integrations", "email-config"] });
    },
    onError: (err: any) => toast.error(err?.response?.data?.error || "Failed to save email configuration."),
  });

  const sendTest = useMutation({
    mutationFn: async () => {
      const { data } = await api.post("/api/v1/integrations/email-config/test-send/", {
        to_email: testEmail || undefined,
      });
      return data;
    },
    onSuccess: (res: any) => toast.success(res?.message || "Test email sent!"),
    onError: (err: any) => toast.error(err?.response?.data?.error || "Failed to send test email."),
  });

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs space-y-6 text-xs">
      <div className="border-b border-slate-100 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
            <Mail className="size-5 text-blue-600" />
            Resend &amp; Email Gateway Configuration
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Used to send Quotation/Invoice emails and automated Approval Workflow notifications to approvers.
          </p>
        </div>
        {form.is_active && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
            <CheckCircle2 className="size-3.5" /> Active Gateway
          </span>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          saveConfig.mutate();
        }}
        className="space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Provider</label>
            <select
              value={form.provider}
              onChange={(e) => setForm({ ...form, provider: e.target.value })}
              className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white font-semibold"
            >
              <option value="RESEND">Resend REST API (Recommended)</option>
              <option value="SMTP">SMTP Server</option>
            </select>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Resend API Key</label>
            <input
              type="password"
              value={form.api_key}
              onChange={(e) => setForm({ ...form, api_key: e.target.value })}
              placeholder="re_..."
              className="w-full h-10 px-3 rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Sender Display Name</label>
            <input
              value={form.from_name}
              onChange={(e) => setForm({ ...form, from_name: e.target.value })}
              placeholder="e.g. Royal Software Solutions"
              className="w-full h-10 px-3 rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">From Email (Verified Domain)</label>
            <input
              type="email"
              value={form.from_email}
              onChange={(e) => setForm({ ...form, from_email: e.target.value })}
              placeholder="billing@yourdomain.com"
              className="w-full h-10 px-3 rounded-xl border border-slate-200"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Reply-To Email (Optional)</label>
            <input
              type="email"
              value={form.reply_to}
              onChange={(e) => setForm({ ...form, reply_to: e.target.value })}
              placeholder="accounts@yourdomain.com"
              className="w-full h-10 px-3 rounded-xl border border-slate-200"
            />
          </div>
          <div className="flex items-end pb-2">
            <label className="inline-flex items-center gap-2 cursor-pointer font-bold text-slate-700">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                className="size-4 rounded border-slate-300 text-blue-600"
              />
              Enable Outbound Email Gateway
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="flex items-center gap-2">
            <input
              type="email"
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
              placeholder="Test recipient email (optional)..."
              className="h-9 px-3 rounded-xl border border-slate-200 w-60"
            />
            <button
              type="button"
              onClick={() => sendTest.mutate()}
              disabled={sendTest.isPending}
              className="h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Send className="size-3.5 text-blue-600" />
              {sendTest.isPending ? "Sending..." : "Send Test Email"}
            </button>
          </div>

          <button
            type="submit"
            disabled={saveConfig.isPending}
            className="h-10 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <Save className="size-4" />
            {saveConfig.isPending ? "Saving..." : "Save Email Settings"}
          </button>
        </div>
      </form>
    </div>
  );
}
