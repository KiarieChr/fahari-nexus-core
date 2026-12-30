import React, { useState, useMemo } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  Target,
  Plus,
  Search,
  Phone,
  Mail,
  MessageSquare,
  FileText,
  Calendar,
  X,
  UserCheck,
  Building2,
  BarChart3,
  LayoutGrid,
  List,
  AlertTriangle,
} from "lucide-react";
import { PipelineReportModal } from "../../components/reports/PipelineReportModal";
import {
  useSalesLeads,
  useCreateSalesLead,
  useUpdateSalesLead,
  useAddLeadFollowup,
  useConvertLeadToQuotation,
} from "../../lib/api-sales-docs";
import { useEmployees } from "../../lib/api-hooks";
import { toast } from "sonner";
import { cn } from "../../lib/utils";

export const Route = createFileRoute("/sales/leads")({
  head: () => ({ meta: [{ title: "Sales Leads & Follow-ups — Fahari Nexus" }] }),
  component: SalesLeadsPage,
});

const STAGES: Array<{ key: string; label: string; badge: string }> = [
  { key: "new", label: "New", badge: "bg-slate-100 text-slate-700 border-slate-200" },
  { key: "contacted", label: "Contacted", badge: "bg-sky-50 text-sky-700 border-sky-200" },
  { key: "qualified", label: "Qualified", badge: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  { key: "proposal_sent", label: "Quote Sent", badge: "bg-purple-50 text-purple-700 border-purple-200" },
  { key: "negotiation", label: "Negotiation", badge: "bg-amber-50 text-amber-700 border-amber-200" },
  { key: "won", label: "Won", badge: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { key: "lost", label: "Lost", badge: "bg-rose-50 text-rose-700 border-rose-200" },
];

function SalesLeadsPage() {
  const navigate = useNavigate();
  const { data: leads = [], isLoading } = useSalesLeads();
  const { data: employees = [] } = useEmployees();

  const createLead = useCreateSalesLead();
  const updateLead = useUpdateSalesLead();
  const addFollowup = useAddLeadFollowup();
  const convertToQuote = useConvertLeadToQuotation();

  const [search, setSearch] = useState("");
  const [stageFilter, setStageFilter] = useState("all");
  const [showCreate, setShowCreate] = useState(false);
  const [selectedLeadId, setSelectedLeadId] = useState<number | null>(null);
  const [showReportModal, setShowReportModal] = useState(false);
  const [viewMode, setViewMode] = useState<"list" | "kanban">("list");
  const [dueOnly, setDueOnly] = useState(false);

  const [form, setForm] = useState({
    name: "",
    organization: "",
    email: "",
    phone: "",
    source: "referral",
    estimated_value: "",
    assigned_to: "",
    next_followup_date: "",
    notes: "",
  });

  const [followupForm, setFollowupForm] = useState({
    channel: "call",
    outcome: "",
    next_action: "",
    next_followup_date: "",
  });

  const leadList: any[] = Array.isArray(leads) ? leads : [];
  const employeeList: any[] = Array.isArray(employees) ? employees : (employees as any)?.results || [];

  const selectedLead = useMemo(
    () => leadList.find((l) => l.id === selectedLeadId) || null,
    [leadList, selectedLeadId]
  );

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const isLeadOverdue = (l: any) =>
    Boolean(l.next_followup_date && l.next_followup_date <= todayIso && !["won", "lost"].includes(l.stage));

  const filtered = useMemo(() => {
    return leadList.filter((l) => {
      if (stageFilter !== "all" && l.stage !== stageFilter) return false;
      if (dueOnly && !isLeadOverdue(l)) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${l.lead_number} ${l.name} ${l.organization} ${l.email} ${l.phone}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [leadList, stageFilter, search, dueOnly, todayIso]);

  const counts = useMemo(() => {
    return {
      total: leadList.length,
      active: leadList.filter((l) => !["won", "lost"].includes(l.stage)).length,
      quoted: leadList.filter((l) => l.stage === "proposal_sent").length,
      won: leadList.filter((l) => l.stage === "won").length,
      pipelineValue: leadList
        .filter((l) => l.stage !== "lost")
        .reduce((s, l) => s + Number(l.estimated_value || 0), 0),
      dueCount: leadList.filter((l) => isLeadOverdue(l)).length,
    };
  }, [leadList, todayIso]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    try {
      const created = await createLead.mutateAsync({
        name: form.name.trim(),
        organization: form.organization,
        email: form.email,
        phone: form.phone,
        source: form.source,
        estimated_value: form.estimated_value || 0,
        assigned_to: form.assigned_to ? Number(form.assigned_to) : null,
        next_followup_date: form.next_followup_date || null,
        notes: form.notes,
      });
      toast.success("Sales lead created.");
      setShowCreate(false);
      setForm({
        name: "",
        organization: "",
        email: "",
        phone: "",
        source: "referral",
        estimated_value: "",
        assigned_to: "",
        next_followup_date: "",
        notes: "",
      });
      if (created?.id) setSelectedLeadId(created.id);
    } catch {
      toast.error("Failed to create lead.");
    }
  };

  const handleAddFollowup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !followupForm.outcome.trim()) return;
    try {
      await addFollowup.mutateAsync({
        leadId: selectedLead.id,
        channel: followupForm.channel,
        outcome: followupForm.outcome.trim(),
        next_action: followupForm.next_action,
        next_followup_date: followupForm.next_followup_date || null,
      });
      toast.success("Follow-up logged.");
      setFollowupForm({ channel: "call", outcome: "", next_action: "", next_followup_date: "" });
    } catch {
      toast.error("Failed to log follow-up.");
    }
  };

  const handleConvertToQuote = async () => {
    if (!selectedLead) return;
    try {
      await convertToQuote.mutateAsync({ leadId: selectedLead.id });
      toast.success("Quotation created from Lead! Redirecting to Quotations...");
      setSelectedLeadId(null);
      navigate({ to: "/sales/quotations" as any });
    } catch {
      toast.error("Failed to convert lead to quotation.");
    }
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 bg-[#f1f5f9] min-h-screen font-sans">
      {/* Header */}
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100 inline-flex items-center gap-1.5">
            <Target className="size-3.5" /> Sales Pipeline &amp; CRM
          </span>
          <h1 className="text-2xl font-black text-slate-900 mt-2">Sales Leads &amp; Follow-up Logs</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track prospects, log calls &amp; visits, and convert leads through Quotations → Customer POs (Projects) → eTIMS Invoices.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setShowReportModal(true)}
            className="h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-2 shadow-2xs cursor-pointer"
          >
            <BarChart3 className="size-4 text-teal-700" /> Leads Report
          </button>
          <button
            onClick={() => setShowCreate(true)}
            className="h-10 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-2 shadow-2xs cursor-pointer"
          >
            <Plus className="size-4" /> New Lead
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase text-slate-400">Total Leads</p>
          <p className="text-2xl font-black text-slate-900 mt-1">{counts.total}</p>
        </div>
        <div className="bg-white border border-sky-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase text-sky-600">Active Pipeline</p>
          <p className="text-2xl font-black text-sky-700 mt-1">{counts.active}</p>
        </div>
        <div className="bg-white border border-indigo-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase text-indigo-600">Pipeline Value</p>
          <p className="text-xl font-black text-indigo-700 mt-1 tabular-nums">
            KES {counts.pipelineValue.toLocaleString()}
          </p>
        </div>
        <div className="bg-white border border-amber-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase text-amber-600">Due Follow-ups</p>
          <p className="text-2xl font-black text-amber-700 mt-1">{counts.dueCount}</p>
        </div>
        <div className="bg-white border border-emerald-200/80 rounded-2xl p-4 shadow-2xs">
          <p className="text-[10px] font-bold uppercase text-emerald-600">Won Deals</p>
          <p className="text-2xl font-black text-emerald-700 mt-1">{counts.won}</p>
        </div>
      </div>

      {/* Stage Filter & Search */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => setStageFilter("all")}
            className={cn(
              "px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer",
              stageFilter === "all" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600"
            )}
          >
            All
          </button>
          {STAGES.map((s) => (
            <button
              key={s.key}
              onClick={() => setStageFilter(s.key)}
              className={cn(
                "px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer",
                stageFilter === s.key ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600"
              )}
            >
              {s.label}
            </button>
          ))}
          <button
            onClick={() => setDueOnly((v) => !v)}
            className={cn(
              "px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer border",
              dueOnly
                ? "bg-amber-600 text-white border-amber-600"
                : "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100"
            )}
          >
            <AlertTriangle className="size-3" /> Due ({counts.dueCount})
          </button>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setViewMode("list")}
              className={cn(
                "px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer",
                viewMode === "list" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500"
              )}
            >
              <List className="size-3.5" /> List
            </button>
            <button
              onClick={() => setViewMode("kanban")}
              className={cn(
                "px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 cursor-pointer",
                viewMode === "kanban" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500"
              )}
            >
              <LayoutGrid className="size-3.5" /> Board
            </button>
          </div>
          <div className="relative w-full md:w-64">
            <Search className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search leads, companies..."
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Leads Kanban Board or Table */}
      {viewMode === "kanban" ? (
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-4 gap-4">
          {STAGES.map((st) => {
            const colLeads = filtered.filter((l) => l.stage === st.key);
            const colVal = colLeads.reduce((s, l) => s + Number(l.estimated_value || 0), 0);
            return (
              <div
                key={st.key}
                className="bg-white border border-slate-200/90 rounded-2xl p-3.5 shadow-2xs flex flex-col gap-3 min-h-[260px]"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <span className={cn("px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border", st.badge)}>
                    {st.label} ({colLeads.length})
                  </span>
                  <span className="text-[11px] font-mono font-bold text-slate-500">
                    KES {colVal.toLocaleString()}
                  </span>
                </div>
                <div className="space-y-2.5 flex-1">
                  {colLeads.length === 0 ? (
                    <p className="text-[11px] text-slate-400 text-center py-6">No leads</p>
                  ) : (
                    colLeads.map((lead) => (
                      <div
                        key={lead.id}
                        onClick={() => setSelectedLeadId(lead.id)}
                        className="p-3 rounded-xl border border-slate-200/80 hover:border-indigo-300 bg-slate-50/50 hover:bg-white transition-all cursor-pointer space-y-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="font-bold text-xs text-slate-900">{lead.name}</div>
                          {isLeadOverdue(lead) && (
                            <span className="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[9px] font-bold shrink-0">
                              Due
                            </span>
                          )}
                        </div>
                        {lead.organization && (
                          <div className="text-[11px] text-slate-500 truncate">{lead.organization}</div>
                        )}
                        <div className="flex items-center justify-between pt-1 text-[11px]">
                          <span className="text-slate-400">{lead.followup_count || 0} log(s)</span>
                          <span className="font-mono font-bold text-indigo-700">
                            KES {Number(lead.estimated_value || 0).toLocaleString()}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-black uppercase tracking-wider text-slate-400">
                <th className="py-3.5 px-5">Lead</th>
                <th className="py-3.5 px-4">Contact</th>
                <th className="py-3.5 px-4">Stage</th>
                <th className="py-3.5 px-4">Follow-ups</th>
                <th className="py-3.5 px-4 text-right">Est. Value (KES)</th>
                <th className="py-3.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    Loading leads...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No leads yet. Click &ldquo;New Lead&rdquo; to start your pipeline.
                  </td>
                </tr>
              ) : (
                filtered.map((lead) => {
                  const st = STAGES.find((s) => s.key === lead.stage) || STAGES[0];
                  return (
                    <tr
                      key={lead.id}
                      onClick={() => setSelectedLeadId(lead.id)}
                      className="hover:bg-slate-50/70 cursor-pointer"
                    >
                      <td className="py-3.5 px-5">
                        <div className="font-bold text-slate-900">{lead.name}</div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-2">
                          <span>{lead.lead_number}</span>
                          {lead.organization && (
                            <span className="inline-flex items-center gap-1">
                              <Building2 className="size-3" /> {lead.organization}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600">
                        {lead.phone && (
                          <div className="inline-flex items-center gap-1 mr-3">
                            <Phone className="size-3" /> {lead.phone}
                          </div>
                        )}
                        {lead.email && (
                          <div className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                            <Mail className="size-3" /> {lead.email}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={cn("px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border", st.badge)}>
                          {st.label}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-700">{lead.followup_count || 0} log(s)</div>
                        {lead.next_followup_date && (
                          <div className="text-[10px] text-amber-600 font-bold">Next: {lead.next_followup_date}</div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                        {Number(lead.estimated_value || 0).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedLeadId(lead.id);
                          }}
                          className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-bold text-[11px] cursor-pointer"
                        >
                          Follow-ups &amp; Quote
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
      )}

      {/* Create Lead Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <h2 className="text-lg font-black text-slate-900">New Sales Lead</h2>
              <button onClick={() => setShowCreate(false)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="size-4 text-slate-500" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3 mt-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Contact Name *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Company / Organization</label>
                  <input
                    type="text"
                    value={form.organization}
                    onChange={(e) => setForm({ ...form, organization: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Phone</label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Source</label>
                  <select
                    value={form.source}
                    onChange={(e) => setForm({ ...form, source: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="referral">Referral</option>
                    <option value="website">Website</option>
                    <option value="cold_call">Cold Call</option>
                    <option value="walk_in">Walk-In</option>
                    <option value="social_media">Social Media</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Est. Value (KES)</label>
                  <input
                    type="number"
                    value={form.estimated_value}
                    onChange={(e) => setForm({ ...form, estimated_value: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Owner</label>
                  <select
                    value={form.assigned_to}
                    onChange={(e) => setForm({ ...form, assigned_to: e.target.value })}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="">-- Unassigned --</option>
                    {employeeList.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.full_name || `${emp.first_name || ""} ${emp.last_name || ""}`.trim()}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Initial Notes</label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCreate(false)} className="h-10 px-4 rounded-xl border border-slate-200 font-bold">
                  Cancel
                </button>
                <button type="submit" disabled={createLead.isPending} className="h-10 px-5 rounded-xl bg-indigo-600 text-white font-bold cursor-pointer">
                  Save Lead
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lead Follow-up Logs & Pipeline Conversion Modal */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto space-y-5">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono font-bold text-indigo-600">{selectedLead.lead_number}</span>
                  {selectedLead.organization && <span>• {selectedLead.organization}</span>}
                  {selectedLead.assigned_to_name && (
                    <span className="inline-flex items-center gap-1">
                      • <UserCheck className="size-3.5" /> {selectedLead.assigned_to_name}
                    </span>
                  )}
                </div>
                <h2 className="text-xl font-black text-slate-900 mt-1">{selectedLead.name}</h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleConvertToQuote}
                  className="h-9 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <FileText className="size-3.5" /> Convert to Quotation
                </button>
                <button onClick={() => setSelectedLeadId(null)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
                  <X className="size-5 text-slate-500" />
                </button>
              </div>
            </div>

            {/* Stage Selector */}
            <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2">Pipeline Stage</p>
              <div className="flex items-center gap-1.5 flex-wrap">
                {STAGES.map((st) => (
                  <button
                    key={st.key}
                    type="button"
                    onClick={() =>
                      updateLead.mutate(
                        { id: selectedLead.id, stage: st.key },
                        { onSuccess: () => toast.success(`Stage moved to ${st.label}`) }
                      )
                    }
                    className={cn(
                      "px-3 py-1 rounded-xl text-xs font-bold border cursor-pointer",
                      selectedLead.stage === st.key
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-600 border-slate-200"
                    )}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Follow-up Logs */}
            <div className="space-y-3">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                <MessageSquare className="size-4 text-indigo-600" />
                Follow-up Logs ({(selectedLead.followups || []).length})
              </h3>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {(selectedLead.followups || []).length === 0 ? (
                  <div className="p-4 rounded-2xl border border-dashed border-slate-200 text-center text-xs text-slate-400">
                    No follow-up logs recorded yet. Log a call, email, or visit below.
                  </div>
                ) : (
                  selectedLead.followups.map((fu: any) => (
                    <div key={fu.id} className="p-3 rounded-2xl border border-slate-200 bg-white text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-[10px] font-bold uppercase">
                          {fu.channel}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {String(fu.followup_date).slice(0, 16).replace("T", " ")} {fu.logged_by_name ? `• ${fu.logged_by_name}` : ""}
                        </span>
                      </div>
                      <p className="text-slate-800 font-medium">{fu.outcome}</p>
                      {(fu.next_action || fu.next_followup_date) && (
                        <p className="text-[11px] text-amber-700 font-semibold flex items-center gap-1">
                          <Calendar className="size-3" /> Next: {fu.next_action} {fu.next_followup_date ? `(${fu.next_followup_date})` : ""}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>

              {/* Log Follow-up Form */}
              <form onSubmit={handleAddFollowup} className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <select
                    value={followupForm.channel}
                    onChange={(e) => setFollowupForm({ ...followupForm, channel: e.target.value })}
                    className="h-9 px-2.5 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="call">Phone Call</option>
                    <option value="email">Email</option>
                    <option value="meeting">Meeting</option>
                    <option value="whatsapp">WhatsApp</option>
                    <option value="site_visit">Site Visit</option>
                  </select>
                  <input
                    type="text"
                    value={followupForm.next_action}
                    onChange={(e) => setFollowupForm({ ...followupForm, next_action: e.target.value })}
                    placeholder="Next action (e.g. Send proposal)"
                    className="h-9 px-3 rounded-xl border border-slate-200 bg-white"
                  />
                  <input
                    type="date"
                    value={followupForm.next_followup_date}
                    onChange={(e) => setFollowupForm({ ...followupForm, next_followup_date: e.target.value })}
                    className="h-9 px-3 rounded-xl border border-slate-200 bg-white"
                  />
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={followupForm.outcome}
                    onChange={(e) => setFollowupForm({ ...followupForm, outcome: e.target.value })}
                    placeholder="Log follow-up outcome / discussion notes..."
                    className="flex-1 h-9 px-3 rounded-xl border border-slate-200 bg-white"
                  />
                  <button
                    type="submit"
                    disabled={addFollowup.isPending}
                    className="h-9 px-4 rounded-xl bg-indigo-600 text-white font-bold cursor-pointer"
                  >
                    Log Follow-up
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
      <PipelineReportModal
        open={showReportModal}
        onClose={() => setShowReportModal(false)}
        reportType="lead_pipeline"
        title="Sales Leads & Follow-up Conversion Report"
      />
    </div>
  );
}
