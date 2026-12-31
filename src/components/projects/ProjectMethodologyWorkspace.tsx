import React, { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  CheckCircle2,
  Lock,
  Clock,
  FileText,
  Plus,
  Loader2,
  CheckSquare,
  Square,
  Layers,
  ListChecks,
  ExternalLink,
} from "lucide-react";

interface Props {
  projectId: number;
  projectName?: string;
  canEdit?: boolean;
}

export function ProjectMethodologyWorkspace({ projectId, projectName, canEdit = true }: Props) {
  const qc = useQueryClient();
  const [subView, setSubView] = useState<"methodology" | "scope">("methodology");
  const [selectedStageId, setSelectedStageId] = useState<number | null>(null);
  const [stageStatus, setStageStatus] = useState("in_progress");
  const [progressNotes, setProgressNotes] = useState("");
  const [evidenceUrl, setEvidenceUrl] = useState("");

  // Scope item quick-add
  const [newScopeName, setNewScopeName] = useState("");
  const [newScopeOwner, setNewScopeOwner] = useState("Implementation Team");

  const { data: stages = [], isLoading: loadingStages } = useQuery({
    queryKey: ["project-stages", projectId],
    queryFn: async () => {
      const { data } = await api.get(`/api/v1/field-service/project-stages/?project=${projectId}`);
      return Array.isArray(data) ? data : data?.results || [];
    },
  });

  const { data: methodologies = [] } = useQuery({
    queryKey: ["project-methodologies"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/field-service/methodologies/");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });

  const { data: scopeItems = [], isLoading: loadingScope } = useQuery({
    queryKey: ["project-scope", projectId],
    queryFn: async () => {
      const { data } = await api.get(`/api/v1/field-service/project-scope/?project=${projectId}`);
      return Array.isArray(data) ? data : data?.results || [];
    },
  });

  const stageList: any[] = Array.isArray(stages) ? stages : [];
  const activeStage =
    stageList.find((s) => s.id === selectedStageId) ||
    stageList.find((s) => s.status === "in_progress") ||
    stageList[0] ||
    null;

  useEffect(() => {
    if (activeStage) {
      setSelectedStageId(activeStage.id);
      setStageStatus(activeStage.status === "locked" ? "in_progress" : activeStage.status);
      setProgressNotes(activeStage.progress_notes || "");
      setEvidenceUrl(activeStage.evidence_url || "");
    }
  }, [activeStage?.id]);

  const applyMethodology = useMutation({
    mutationFn: async (methodologyId?: number) => {
      let targetId = methodologyId;
      if (!targetId) {
        const { data: seeded } = await api.post("/api/v1/field-service/methodologies/seed-standard/");
        targetId = seeded.id;
      }
      const { data } = await api.post(`/api/v1/field-service/methodologies/${targetId}/apply-to-project/`, {
        project_id: projectId,
      });
      return data;
    },
    onSuccess: () => {
      toast.success("Standard methodology & stage milestones applied.");
      qc.invalidateQueries({ queryKey: ["project-stages", projectId] });
      qc.invalidateQueries({ queryKey: ["project-detail"] });
      qc.invalidateQueries({ queryKey: ["project-methodologies"] });
    },
    onError: (err: any) => toast.error(err?.response?.data?.error || "Failed to apply methodology."),
  });

  const updateStage = useMutation({
    mutationFn: async () => {
      if (!activeStage) return;
      const { data } = await api.post(`/api/v1/field-service/project-stages/${activeStage.id}/update-stage/`, {
        status: stageStatus,
        progress_notes: progressNotes,
        evidence_url: evidenceUrl,
      });
      return data;
    },
    onSuccess: () => {
      toast.success("Stage status updated.");
      qc.invalidateQueries({ queryKey: ["project-stages", projectId] });
    },
    onError: (err: any) => toast.error(err?.response?.data?.error || "Failed to update stage."),
  });

  const toggleMilestone = useMutation({
    mutationFn: async (m: any) => {
      const next = m.status === "completed" ? "pending" : "completed";
      const { data } = await api.patch(`/api/v1/field-service/milestones/${m.id}/`, { status: next });
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["project-stages", projectId] });
      qc.invalidateQueries({ queryKey: ["project-detail"] });
    },
  });

  const addScopeItem = useMutation({
    mutationFn: async () => {
      const { data } = await api.post("/api/v1/field-service/project-scope/", {
        project: projectId,
        name: newScopeName.trim(),
        owner_label: newScopeOwner.trim() || "Implementation Team",
        in_scope: true,
        status: "not_started",
      });
      return data;
    },
    onSuccess: () => {
      setNewScopeName("");
      qc.invalidateQueries({ queryKey: ["project-scope", projectId] });
      toast.success("Scope item added.");
    },
  });

  const updateScopeStatus = useMutation({
    mutationFn: async ({ id, status, progress_value }: { id: number; status: string; progress_value: number }) => {
      const { data } = await api.patch(`/api/v1/field-service/project-scope/${id}/`, { status, progress_value });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["project-scope", projectId] }),
  });

  return (
    <div className="space-y-5">
      {/* Sub-view Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex bg-slate-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => setSubView("methodology")}
            className={cn(
              "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition",
              subView === "methodology" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
            )}
          >
            <Layers className="size-3.5" /> Standard Methodology ({stageList.length})
          </button>
          <button
            type="button"
            onClick={() => setSubView("scope")}
            className={cn(
              "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition",
              subView === "scope" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"
            )}
          >
            <ListChecks className="size-3.5" /> Scope &amp; Deliverables ({(scopeItems as any[]).length})
          </button>
        </div>

        {stageList.length === 0 && !loadingStages && canEdit && (
          <div className="flex flex-wrap items-center gap-2">
            {(methodologies as any[]).map((m: any) => (
              <button
                key={m.id}
                type="button"
                onClick={() => applyMethodology.mutate(m.id)}
                disabled={applyMethodology.isPending}
                className="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700"
              >
                Apply: {m.name}
              </button>
            ))}
            {(methodologies as any[]).length === 0 && (
              <button
                type="button"
                onClick={() => applyMethodology.mutate(undefined)}
                disabled={applyMethodology.isPending}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
              >
                {applyMethodology.isPending && <Loader2 className="size-3.5 animate-spin" />}
                Initialize Standard 6-Stage Methodology
              </button>
            )}
          </div>
        )}
      </div>

      {/* VIEW 1: 2-COLUMN METHODOLOGY EXECUTION */}
      {subView === "methodology" && (
        <>
          {loadingStages ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400">
              <Loader2 className="size-5 animate-spin mx-auto mb-2" /> Loading methodology stages...
            </div>
          ) : stageList.length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center text-xs text-slate-400">
              No methodology applied to {projectName || "this project"} yet. Click{" "}
              <strong>Initialize Standard 6-Stage Methodology</strong> above to auto-generate all stages and milestones.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* LEFT 65% (7 cols): Ordered Methodology Stages + Milestones */}
              <div className="lg:col-span-7 space-y-3">
                {stageList.map((st: any) => {
                  const isSelected = activeStage?.id === st.id;
                  const isLocked = st.status === "locked";
                  const isComplete = st.status === "completed";
                  const milestones: any[] = st.milestones || [];
                  const doneCount = milestones.filter((m) => m.status === "completed").length;

                  return (
                    <div
                      key={st.id}
                      onClick={() => {
                        setSelectedStageId(st.id);
                        setStageStatus(st.status === "locked" ? "in_progress" : st.status);
                        setProgressNotes(st.progress_notes || "");
                        setEvidenceUrl(st.evidence_url || "");
                      }}
                      className={cn(
                        "bg-white rounded-2xl border p-4 sm:p-5 transition cursor-pointer",
                        isSelected
                          ? "border-blue-500 ring-2 ring-blue-100 shadow-sm"
                          : "border-slate-200 hover:border-slate-300",
                        isLocked && "opacity-75 bg-slate-50/70"
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={cn(
                              "size-8 rounded-xl flex items-center justify-center shrink-0",
                              isComplete
                                ? "bg-emerald-100 text-emerald-700"
                                : isLocked
                                ? "bg-slate-200 text-slate-500"
                                : "bg-blue-100 text-blue-700"
                            )}
                          >
                            {isComplete ? (
                              <CheckCircle2 className="size-4" />
                            ) : isLocked ? (
                              <Lock className="size-4" />
                            ) : (
                              <Clock className="size-4" />
                            )}
                          </div>
                          <div>
                            <h3 className="text-sm font-black text-slate-900">
                              {st.order_index}. {st.name}
                            </h3>
                            <p className="text-[11px] text-slate-500">
                              Planned: {st.planned_start || "TBD"} → {st.planned_end || "TBD"}
                              {st.completed_at ? ` • Completed ${String(st.completed_at).slice(0, 10)}` : ""}
                            </p>
                          </div>
                        </div>

                        <span
                          className={cn(
                            "px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase",
                            isComplete
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : isLocked
                              ? "bg-slate-100 text-slate-500 border border-slate-200"
                              : "bg-blue-50 text-blue-700 border border-blue-200"
                          )}
                        >
                          {st.status.replace("_", " ")}
                        </span>
                      </div>

                      {st.progress_notes && (
                        <p className="text-xs text-slate-700 mt-2.5 bg-slate-50 rounded-xl px-3 py-2">
                          {st.progress_notes}
                        </p>
                      )}

                      {st.evidence_hint && (
                        <p className="text-[11px] text-slate-400 mt-2">{st.evidence_hint}</p>
                      )}

                      {/* Stage Milestones Checklist */}
                      {milestones.length > 0 && (
                        <div className="mt-3 pt-3 border-t border-slate-100 space-y-1.5">
                          <div className="text-[10px] font-bold uppercase text-slate-400">
                            Stage Milestones ({doneCount}/{milestones.length})
                          </div>
                          {milestones.map((m: any) => (
                            <button
                              key={m.id}
                              type="button"
                              disabled={isLocked || !canEdit}
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleMilestone.mutate(m);
                              }}
                              className="w-full flex items-center gap-2 text-left text-xs py-1 hover:bg-slate-50 rounded-lg px-1.5"
                            >
                              {m.status === "completed" ? (
                                <CheckSquare className="size-3.5 text-emerald-600 shrink-0" />
                              ) : (
                                <Square className="size-3.5 text-slate-300 shrink-0" />
                              )}
                              <span
                                className={cn(
                                  "flex-1",
                                  m.status === "completed" ? "line-through text-slate-400" : "text-slate-700 font-medium"
                                )}
                              >
                                {m.title}
                              </span>
                              {m.due_date && <span className="text-[10px] text-slate-400">{m.due_date}</span>}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* RIGHT 35% (5 cols): Sticky Stage Update & Document Card */}
              <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-6">
                {activeStage && (
                  <>
                    {activeStage.document_label && (
                      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-2.5">
                        <h4 className="text-sm font-black text-slate-900">{activeStage.document_label}</h4>
                        <p className="text-xs text-slate-500">
                          Generate or attach the standard deliverable document for stage {activeStage.order_index}.
                        </p>
                        <a
                          href="/documents"
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold"
                        >
                          <FileText className="size-3.5" /> {activeStage.document_label}
                        </a>
                      </div>
                    )}

                    <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
                      <div>
                        <h4 className="text-base font-black text-slate-900">
                          Update stage {activeStage.order_index}
                        </h4>
                        <p className="text-xs text-slate-500 mt-0.5">{activeStage.name}</p>
                      </div>

                      {activeStage.status === "locked" ? (
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500 flex items-center gap-2">
                          <Lock className="size-4 shrink-0" />
                          Complete the previous stage to unlock this stage.
                        </div>
                      ) : (
                        <>
                          <div>
                            <label className="text-[11px] font-bold uppercase text-slate-500">Status</label>
                            <select
                              value={stageStatus}
                              onChange={(e) => setStageStatus(e.target.value)}
                              disabled={!canEdit}
                              className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-white"
                            >
                              <option value="pending">Pending</option>
                              <option value="in_progress">In Progress</option>
                              <option value="completed">Completed</option>
                            </select>
                          </div>

                          <div>
                            <label className="text-[11px] font-bold uppercase text-slate-500">
                              Evidence / Document Link{" "}
                              {activeStage.evidence_requirement !== "none" ? "(Required to complete)" : "(Optional)"}
                            </label>
                            <input
                              type="url"
                              value={evidenceUrl}
                              onChange={(e) => setEvidenceUrl(e.target.value)}
                              placeholder="https://drive.google.com/..."
                              disabled={!canEdit}
                              className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                            />
                          </div>

                          <div>
                            <label className="text-[11px] font-bold uppercase text-slate-500">
                              Progress / Blocker Details
                            </label>
                            <textarea
                              rows={3}
                              value={progressNotes}
                              onChange={(e) => setProgressNotes(e.target.value)}
                              placeholder="Summarize stage progress or blockers..."
                              disabled={!canEdit}
                              className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                            />
                          </div>

                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => updateStage.mutate()}
                              disabled={updateStage.isPending}
                              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center justify-center gap-2"
                            >
                              {updateStage.isPending && <Loader2 className="size-3.5 animate-spin" />}
                              Save Status
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* VIEW 2: SCOPE & CONFIGURATION RESPONSIBILITY MATRIX */}
      {subView === "scope" && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          {canEdit && (
            <div className="p-4 border-b border-slate-100 flex flex-wrap items-center gap-2 bg-slate-50/70">
              <input
                type="text"
                value={newScopeName}
                onChange={(e) => setNewScopeName(e.target.value)}
                placeholder="Add module, site zone, or deliverable..."
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs flex-1 min-w-[200px] bg-white"
              />
              <input
                type="text"
                value={newScopeOwner}
                onChange={(e) => setNewScopeOwner(e.target.value)}
                placeholder="Configuration Owner"
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs w-48 bg-white"
              />
              <button
                type="button"
                onClick={() => newScopeName.trim() && addScopeItem.mutate()}
                disabled={addScopeItem.isPending || !newScopeName.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
              >
                <Plus className="size-3.5" /> Add Scope Item
              </button>
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#0f2b5b] text-white text-[11px] font-bold uppercase">
                  <th className="py-3 px-4">Module / Deliverable</th>
                  <th className="py-3 px-4">In Scope</th>
                  <th className="py-3 px-4">Configuration Owner</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Progress %</th>
                  <th className="py-3 px-4">Confirmation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loadingScope ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">Loading scope items...</td>
                  </tr>
                ) : (scopeItems as any[]).length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      No scope modules or deliverables added yet.
                    </td>
                  </tr>
                ) : (
                  (scopeItems as any[]).map((item: any) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-bold text-slate-900">{item.name}</td>
                      <td className="py-3 px-4">{item.in_scope ? "Yes" : "No"}</td>
                      <td className="py-3 px-4 text-slate-600">{item.owner_label || "Implementation Team"}</td>
                      <td className="py-3 px-4">
                        <select
                          value={item.status}
                          disabled={!canEdit}
                          onChange={(e) =>
                            updateScopeStatus.mutate({
                              id: item.id,
                              status: e.target.value,
                              progress_value: e.target.value === "completed" || e.target.value === "verified" ? 100 : item.progress_value,
                            })
                          }
                          className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-semibold bg-white"
                        >
                          <option value="not_started">Not Started</option>
                          <option value="in_progress">In Progress</option>
                          <option value="completed">Completed</option>
                          <option value="verified">Verified</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right font-bold">{item.progress_value ?? 0}%</td>
                      <td className="py-3 px-4 text-slate-500">
                        {item.evidence_url ? (
                          <a href={item.evidence_url} target="_blank" rel="noreferrer" className="text-blue-600 inline-flex items-center gap-1 hover:underline">
                            Evidence <ExternalLink className="size-3" />
                          </a>
                        ) : (
                          item.confirmation_notes || "—"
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
    </div>
  );
}
