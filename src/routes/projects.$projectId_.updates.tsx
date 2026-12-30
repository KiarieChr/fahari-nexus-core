import React, { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  ScanText,
  Upload,
  FileText,
  Users,
  Lock,
  CheckCircle2,
  Clock,
  Loader2,
  AlertTriangle,
  Sparkles,
  Send,
  UserPlus,
} from "lucide-react";
import { useProject } from "../lib/api-field-service";
import { useEmployees, useUserProfile } from "../lib/api-hooks";
import { api } from "../lib/api";
import { toast } from "sonner";
import { cn } from "../lib/utils";

export const Route = createFileRoute("/projects/$projectId_/updates")({
  head: () => ({
    meta: [{ title: "Team Lead Project Updates & OCR — Fahari Nexus" }],
  }),
  component: ProjectUpdatesPage,
});

function ProjectUpdatesPage() {
  const { projectId } = Route.useParams();
  const qc = useQueryClient();
  const { data: project, isLoading } = useProject(projectId);
  const { data: profile } = useUserProfile();
  const { data: employees = [] } = useEmployees();

  const [activeTab, setActiveTab] = useState<"updates" | "staff">("updates");
  const [ocrFile, setOcrFile] = useState<File | null>(null);
  const [extractingOcr, setExtractingOcr] = useState(false);
  const [ocrRawText, setOcrRawText] = useState("");
  const [showRawOcr, setShowRawOcr] = useState(false);

  const [updateForm, setUpdateForm] = useState({
    title: "",
    report_date: new Date().toISOString().slice(0, 10),
    work_summary: "",
    readings_notes: "",
    parts_used_notes: "",
    issues_or_blockers: "",
    next_steps: "",
  });

  const [staffForm, setStaffForm] = useState({
    role_or_skill: "",
    quantity_requested: "1",
    urgency: "normal",
    start_date: "",
    end_date: "",
    justification: "",
  });

  const [reviewingReqId, setReviewingReqId] = useState<number | null>(null);
  const [selectedEmpIds, setSelectedEmpIds] = useState<number[]>([]);

  const { data: updates = [], isLoading: loadingUpdates } = useQuery({
    queryKey: ["project-updates", projectId],
    enabled: Boolean(projectId),
    queryFn: async () => {
      const { data } = await api.get(`/api/v1/field-service/projects/${projectId}/updates/`);
      return Array.isArray(data) ? data : [];
    },
  });

  const { data: staffRequests = [], isLoading: loadingStaff } = useQuery({
    queryKey: ["project-staff-requests", projectId],
    enabled: Boolean(projectId),
    queryFn: async () => {
      const { data } = await api.get(`/api/v1/field-service/projects/${projectId}/staff-requests/`);
      return Array.isArray(data) ? data : [];
    },
  });

  const submitUpdate = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      fd.append("title", updateForm.title.trim() || "Site Progress Update");
      if (updateForm.report_date) fd.append("report_date", updateForm.report_date);
      fd.append("work_summary", updateForm.work_summary);
      fd.append("readings_notes", updateForm.readings_notes);
      fd.append("parts_used_notes", updateForm.parts_used_notes);
      fd.append("issues_or_blockers", updateForm.issues_or_blockers);
      fd.append("next_steps", updateForm.next_steps);
      fd.append("ocr_raw_text", ocrRawText);
      if (ocrFile) fd.append("attachment", ocrFile);
      const { data } = await api.post(`/api/v1/field-service/projects/${projectId}/updates/`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return data;
    },
    onSuccess: () => {
      toast.success("Project update report submitted.");
      qc.invalidateQueries({ queryKey: ["project-updates", projectId] });
      setUpdateForm({
        title: "",
        report_date: new Date().toISOString().slice(0, 10),
        work_summary: "",
        readings_notes: "",
        parts_used_notes: "",
        issues_or_blockers: "",
        next_steps: "",
      });
      setOcrFile(null);
      setOcrRawText("");
    },
    onError: () => toast.error("Failed to submit project update."),
  });

  const submitStaffReq = useMutation({
    mutationFn: async () => {
      const { data } = await api.post(`/api/v1/field-service/projects/${projectId}/staff-requests/`, {
        role_or_skill: staffForm.role_or_skill.trim(),
        quantity_requested: Number(staffForm.quantity_requested || 1),
        urgency: staffForm.urgency,
        start_date: staffForm.start_date || null,
        end_date: staffForm.end_date || null,
        justification: staffForm.justification,
      });
      return data;
    },
    onSuccess: () => {
      toast.success("Additional staff request submitted.");
      qc.invalidateQueries({ queryKey: ["project-staff-requests", projectId] });
      setStaffForm({
        role_or_skill: "",
        quantity_requested: "1",
        urgency: "normal",
        start_date: "",
        end_date: "",
        justification: "",
      });
    },
    onError: () => toast.error("Failed to submit staff request."),
  });

  const reviewStaffReq = useMutation({
    mutationFn: async ({ reqId, status }: { reqId: number; status: string }) => {
      const { data } = await api.post(`/api/v1/field-service/staff-requests/${reqId}/review/`, {
        status,
        assigned_employees: selectedEmpIds,
      });
      return data;
    },
    onSuccess: () => {
      toast.success("Staff request updated.");
      qc.invalidateQueries({ queryKey: ["project-staff-requests", projectId] });
      setReviewingReqId(null);
      setSelectedEmpIds([]);
    },
  });

  const handleRunOcr = async (fileToScan?: File) => {
    const f = fileToScan || ocrFile;
    if (!f) {
      toast.error("Select a PDF or scanned image first.");
      return;
    }
    setExtractingOcr(true);
    try {
      const fd = new FormData();
      fd.append("file", f);
      const { data } = await api.post(`/api/v1/field-service/projects/${projectId}/ocr-extract/`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setOcrRawText(data.raw_text || "");
      const ex = data.extracted || {};
      setUpdateForm((prev) => ({
        ...prev,
        title: prev.title || f.name.replace(/\.[^.]+$/, ""),
        work_summary: ex.work_summary || prev.work_summary,
        readings_notes: ex.readings_notes || prev.readings_notes,
        parts_used_notes: ex.parts_used_notes || prev.parts_used_notes,
        issues_or_blockers: ex.issues_or_blockers || prev.issues_or_blockers,
        next_steps: ex.next_steps || prev.next_steps,
      }));
      if (data.ocr_available) {
        toast.success(`OCR extracted via ${data.engine}. Review fields below before submitting.`);
      } else {
        toast.info("File attached. No embedded text detected — enter summary manually.");
      }
    } catch {
      toast.error("OCR extraction failed.");
    } finally {
      setExtractingOcr(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f1f5f9] flex items-center justify-center p-8 text-xs text-slate-500 gap-2">
        <Loader2 className="size-5 animate-spin text-indigo-600" /> Loading project updates...
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-[#f1f5f9] p-8">
        <div className="max-w-3xl mx-auto bg-white rounded-3xl p-8 border border-slate-200 text-center space-y-4">
          <p className="text-sm font-bold text-slate-800">Project not found.</p>
          <Link to="/projects" className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600">
            <ArrowLeft className="size-3.5" /> Back to Projects
          </Link>
        </div>
      </div>
    );
  }

  const milestones: any[] = project.milestones || [];
  const prog = project.milestone_progress || { completed: 0, total: 0, percent: 0 };
  const canReviewStaff = Boolean(profile?.is_superuser || project.can_edit_milestones);
  const employeeList: any[] = Array.isArray(employees) ? employees : (employees as any)?.results || [];

  return (
    <div className="p-4 sm:p-6 md:p-8 bg-[#f1f5f9] min-h-screen font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Link
              to="/projects/$projectId"
              params={{ projectId }}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900 mb-2"
            >
              <ArrowLeft className="size-3.5" /> Back to Project Workspace
            </Link>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-lg bg-teal-50 text-teal-700 border border-teal-200 inline-flex items-center gap-1">
                <ScanText className="size-3" /> Team Lead Updates &amp; OCR Reporting
              </span>
              <span className="text-[11px] font-mono text-slate-400">{project.slug || `#${project.id}`}</span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 mt-1.5">{project.name}</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Upload scanned site reports (OCR), log field progress, and request additional team staff.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl shrink-0">
            <button
              onClick={() => setActiveTab("updates")}
              className={cn(
                "px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer",
                activeTab === "updates" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500"
              )}
            >
              <FileText className="size-3.5" /> Updates &amp; OCR ({updates.length})
            </button>
            <button
              onClick={() => setActiveTab("staff")}
              className={cn(
                "px-3.5 py-2 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer",
                activeTab === "staff" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500"
              )}
            >
              <Users className="size-3.5" /> Staff Requests ({staffRequests.length})
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Columns: Updates+OCR OR Staff Requests */}
          <div className="lg:col-span-2 space-y-6">
            {activeTab === "updates" ? (
              <>
                {/* OCR Upload + Update Form */}
                <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                      <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                        <Sparkles className="size-4 text-teal-600" /> Upload Report &amp; OCR Extract
                      </h2>
                      <p className="text-xs text-slate-500">
                        Upload a PDF or scanned site sheet to auto-fill progress, readings, parts, and blockers.
                      </p>
                    </div>
                  </div>

                  {/* File Picker + OCR Trigger */}
                  <div className="p-4 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="size-10 rounded-xl bg-teal-50 text-teal-700 border border-teal-200 flex items-center justify-center shrink-0">
                        <Upload className="size-5" />
                      </div>
                      <div className="text-xs">
                        <div className="font-bold text-slate-800">
                          {ocrFile ? ocrFile.name : "Select scanned report (PDF, JPG, PNG)"}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Optional — extracts text into the fields below
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <label className="h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center cursor-pointer">
                        Choose File
                        <input
                          type="file"
                          accept=".pdf,image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0] || null;
                            setOcrFile(f);
                            if (f) handleRunOcr(f);
                          }}
                        />
                      </label>
                      {ocrFile && (
                        <button
                          type="button"
                          disabled={extractingOcr}
                          onClick={() => handleRunOcr()}
                          className="h-9 px-3.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          {extractingOcr ? <Loader2 className="size-3.5 animate-spin" /> : <ScanText className="size-3.5" />}
                          {extractingOcr ? "Scanning..." : "Re-scan OCR"}
                        </button>
                      )}
                    </div>
                  </div>

                  {ocrRawText && (
                    <div className="text-xs">
                      <button
                        type="button"
                        onClick={() => setShowRawOcr((v) => !v)}
                        className="text-teal-700 font-bold hover:underline cursor-pointer"
                      >
                        {showRawOcr ? "Hide raw OCR text" : "View raw OCR extracted text"}
                      </button>
                      {showRawOcr && (
                        <pre className="mt-2 p-3 rounded-xl bg-slate-900 text-slate-100 text-[11px] whitespace-pre-wrap max-h-48 overflow-y-auto">
                          {ocrRawText}
                        </pre>
                      )}
                    </div>
                  )}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      submitUpdate.mutate();
                    }}
                    className="space-y-4 text-xs"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="font-bold text-slate-600 block mb-1">Update Title *</label>
                        <input
                          required
                          value={updateForm.title}
                          onChange={(e) => setUpdateForm({ ...updateForm, title: e.target.value })}
                          placeholder="e.g., Day 3 Fibre Splicing & OTDR Readings"
                          className="w-full h-9 px-3 rounded-xl border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-600 block mb-1">Report Date</label>
                        <input
                          type="date"
                          value={updateForm.report_date}
                          onChange={(e) => setUpdateForm({ ...updateForm, report_date: e.target.value })}
                          className="w-full h-9 px-3 rounded-xl border border-slate-200"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="font-bold text-slate-600 block mb-1">Work Completed / Summary *</label>
                      <textarea
                        required
                        rows={3}
                        value={updateForm.work_summary}
                        onChange={(e) => setUpdateForm({ ...updateForm, work_summary: e.target.value })}
                        placeholder="Describe progress achieved on site..."
                        className="w-full p-3 rounded-xl border border-slate-200"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="font-bold text-slate-600 block mb-1">Equipment / Technical Readings</label>
                        <textarea
                          rows={2}
                          value={updateForm.readings_notes}
                          onChange={(e) => setUpdateForm({ ...updateForm, readings_notes: e.target.value })}
                          placeholder="e.g., -18.4 dBm, 230V, airflow..."
                          className="w-full p-2.5 rounded-xl border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-600 block mb-1">Parts / Materials Used</label>
                        <textarea
                          rows={2}
                          value={updateForm.parts_used_notes}
                          onChange={(e) => setUpdateForm({ ...updateForm, parts_used_notes: e.target.value })}
                          placeholder="e.g., 4x splice trays, 120m drop cable..."
                          className="w-full p-2.5 rounded-xl border border-slate-200"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="font-bold text-slate-600 block mb-1">Issues / Blockers</label>
                        <textarea
                          rows={2}
                          value={updateForm.issues_or_blockers}
                          onChange={(e) => setUpdateForm({ ...updateForm, issues_or_blockers: e.target.value })}
                          placeholder="Any delays, missing permits, or faults..."
                          className="w-full p-2.5 rounded-xl border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-600 block mb-1">Next Steps</label>
                        <textarea
                          rows={2}
                          value={updateForm.next_steps}
                          onChange={(e) => setUpdateForm({ ...updateForm, next_steps: e.target.value })}
                          placeholder="Planned actions for next shift..."
                          className="w-full p-2.5 rounded-xl border border-slate-200"
                        />
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={submitUpdate.isPending}
                        className="h-10 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                      >
                        <Send className="size-3.5" />
                        {submitUpdate.isPending ? "Submitting..." : "Submit Project Update"}
                      </button>
                    </div>
                  </form>
                </div>

                {/* Submitted Updates Feed */}
                <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs space-y-4">
                  <h3 className="text-sm font-black text-slate-900">Submitted Updates Timeline</h3>
                  {loadingUpdates ? (
                    <p className="text-xs text-slate-400">Loading updates...</p>
                  ) : updates.length === 0 ? (
                    <p className="text-xs text-slate-400">No project updates submitted yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {updates.map((u: any) => (
                        <div key={u.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-2 text-xs">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="font-bold text-slate-900 text-sm">{u.title}</div>
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] text-slate-400">{u.report_date || String(u.created_on).slice(0, 10)}</span>
                              <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold uppercase">
                                {u.status}
                              </span>
                            </div>
                          </div>
                          <p className="text-slate-700 whitespace-pre-line">{u.work_summary}</p>
                          {(u.readings_notes || u.parts_used_notes || u.issues_or_blockers) && (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[11px]">
                              {u.readings_notes && (
                                <div className="p-2 rounded-lg bg-white border border-slate-200">
                                  <strong className="text-slate-500 block">Readings</strong>
                                  {u.readings_notes}
                                </div>
                              )}
                              {u.parts_used_notes && (
                                <div className="p-2 rounded-lg bg-white border border-slate-200">
                                  <strong className="text-slate-500 block">Parts Used</strong>
                                  {u.parts_used_notes}
                                </div>
                              )}
                              {u.issues_or_blockers && (
                                <div className="p-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-800">
                                  <strong className="block">Blockers</strong>
                                  {u.issues_or_blockers}
                                </div>
                              )}
                            </div>
                          )}
                          <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400">
                            <span>By: {u.submitted_by_name}</span>
                            {u.attachment_url && (
                              <a
                                href={u.attachment_url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-teal-700 font-bold hover:underline"
                              >
                                View Attachment
                              </a>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                {/* Request Additional Staff Form */}
                <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs space-y-4">
                  <div>
                    <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                      <UserPlus className="size-4 text-indigo-600" /> Request Additional Staff
                    </h2>
                    <p className="text-xs text-slate-500">
                      Need extra technicians or specialists on this project? Submit a request to HR / Project Management.
                    </p>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!staffForm.role_or_skill.trim()) return;
                      submitStaffReq.mutate();
                    }}
                    className="space-y-4 text-xs"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="font-bold text-slate-600 block mb-1">Role / Skill Required *</label>
                        <input
                          required
                          value={staffForm.role_or_skill}
                          onChange={(e) => setStaffForm({ ...staffForm, role_or_skill: e.target.value })}
                          placeholder="e.g., Fibre Splicing Technician / Electrician"
                          className="w-full h-9 px-3 rounded-xl border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-600 block mb-1">Headcount</label>
                        <input
                          type="number"
                          min="1"
                          value={staffForm.quantity_requested}
                          onChange={(e) => setStaffForm({ ...staffForm, quantity_requested: e.target.value })}
                          className="w-full h-9 px-3 rounded-xl border border-slate-200"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="font-bold text-slate-600 block mb-1">Urgency</label>
                        <select
                          value={staffForm.urgency}
                          onChange={(e) => setStaffForm({ ...staffForm, urgency: e.target.value })}
                          className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
                        >
                          <option value="normal">Normal</option>
                          <option value="urgent">Urgent</option>
                          <option value="critical">Critical</option>
                        </select>
                      </div>
                      <div>
                        <label className="font-bold text-slate-600 block mb-1">From Date</label>
                        <input
                          type="date"
                          value={staffForm.start_date}
                          onChange={(e) => setStaffForm({ ...staffForm, start_date: e.target.value })}
                          className="w-full h-9 px-3 rounded-xl border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="font-bold text-slate-600 block mb-1">To Date</label>
                        <input
                          type="date"
                          value={staffForm.end_date}
                          onChange={(e) => setStaffForm({ ...staffForm, end_date: e.target.value })}
                          className="w-full h-9 px-3 rounded-xl border border-slate-200"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="font-bold text-slate-600 block mb-1">Justification</label>
                      <textarea
                        rows={2}
                        value={staffForm.justification}
                        onChange={(e) => setStaffForm({ ...staffForm, justification: e.target.value })}
                        placeholder="Why additional staff are needed on site..."
                        className="w-full p-2.5 rounded-xl border border-slate-200"
                      />
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={submitStaffReq.isPending}
                        className="h-10 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer disabled:opacity-50"
                      >
                        {submitStaffReq.isPending ? "Sending..." : "Submit Staff Request"}
                      </button>
                    </div>
                  </form>
                </div>

                {/* Staff Requests List */}
                <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs space-y-3">
                  <h3 className="text-sm font-black text-slate-900">Submitted Staff Requests</h3>
                  {loadingStaff ? (
                    <p className="text-xs text-slate-400">Loading requests...</p>
                  ) : staffRequests.length === 0 ? (
                    <p className="text-xs text-slate-400">No additional staff requests yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {staffRequests.map((r: any) => (
                        <div key={r.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-2 text-xs">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="font-bold text-slate-900">
                              {r.role_or_skill} (x{r.quantity_requested})
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span
                                className={cn(
                                  "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border",
                                  r.urgency === "critical"
                                    ? "bg-rose-50 text-rose-700 border-rose-200"
                                    : r.urgency === "urgent"
                                    ? "bg-amber-50 text-amber-700 border-amber-200"
                                    : "bg-slate-100 text-slate-600 border-slate-200"
                                )}
                              >
                                {r.urgency}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold uppercase">
                                {r.status}
                              </span>
                            </div>
                          </div>
                          {r.justification && <p className="text-slate-600">{r.justification}</p>}
                          {(r.assigned_employee_names || []).length > 0 && (
                            <div className="text-emerald-700 font-bold">
                              Assigned: {r.assigned_employee_names.join(", ")}
                            </div>
                          )}

                          {canReviewStaff && r.status === "pending" && (
                            <div className="pt-2 border-t border-slate-200/70 space-y-2">
                              {reviewingReqId === r.id ? (
                                <div className="space-y-2">
                                  <select
                                    multiple
                                    value={selectedEmpIds.map(String)}
                                    onChange={(e) =>
                                      setSelectedEmpIds(
                                        Array.from(e.target.selectedOptions).map((o) => Number(o.value))
                                      )
                                    }
                                    className="w-full h-24 p-2 rounded-xl border border-slate-200 bg-white text-xs"
                                  >
                                    {employeeList.map((emp) => (
                                      <option key={emp.id} value={emp.id}>
                                        {emp.full_name || `${emp.first_name || ""} ${emp.last_name || ""}`.trim()}
                                      </option>
                                    ))}
                                  </select>
                                  <div className="flex gap-2">
                                    <button
                                      type="button"
                                      onClick={() => reviewStaffReq.mutate({ reqId: r.id, status: "fulfilled" })}
                                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
                                    >
                                      Approve &amp; Assign
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => reviewStaffReq.mutate({ reqId: r.id, status: "rejected" })}
                                      className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                                    >
                                      Reject
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setReviewingReqId(null)}
                                      className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 font-bold cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setReviewingReqId(r.id)}
                                  className="text-indigo-600 font-bold hover:underline cursor-pointer"
                                >
                                  Review &amp; Assign Staff →
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Right Column: Read-Only Milestones */}
          <div className="space-y-4">
            <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 shadow-2xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                    <Lock className="size-3.5 text-amber-600" /> Project Milestones
                  </h3>
                  <p className="text-[11px] text-slate-400">Read-only for Team Leads</p>
                </div>
                <span className="text-xs font-black text-indigo-700">{prog.percent}%</span>
              </div>

              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${prog.percent}%` }} />
              </div>

              {milestones.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">No milestones defined.</p>
              ) : (
                <div className="space-y-2">
                  {milestones.map((m: any) => (
                    <div key={m.id} className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/60 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-800">{m.title}</span>
                        {m.status === "completed" ? (
                          <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                        ) : m.status === "in_progress" ? (
                          <Clock className="size-4 text-indigo-600 shrink-0" />
                        ) : (
                          <AlertTriangle className="size-4 text-slate-400 shrink-0" />
                        )}
                      </div>
                      <div className="flex items-center justify-between mt-1 text-[10px] text-slate-400">
                        <span className="uppercase font-bold">{m.status.replace("_", " ")}</span>
                        {m.due_date && <span>Due: {m.due_date}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
