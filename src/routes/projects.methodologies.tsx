import React, { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { toast } from "sonner";
import { Layers, Plus, Trash2, Loader2, Sparkles, CheckCircle2 } from "lucide-react";

export const Route = createFileRoute("/projects/methodologies")({
  head: () => ({
    meta: [{ title: "Project Methodologies & Default Milestones — Fahari Nexus" }],
  }),
  component: MethodologiesBuilderPage,
});

function MethodologiesBuilderPage() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<any | null>(null);

  const { data: methodologies = [], isLoading } = useQuery({
    queryKey: ["project-methodologies"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/field-service/methodologies/");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });

  const seedStandard = useMutation({
    mutationFn: async () => {
      const { data } = await api.post("/api/v1/field-service/methodologies/seed-standard/");
      return data;
    },
    onSuccess: (data) => {
      toast.success("Standard 6-stage methodology ready.");
      qc.invalidateQueries({ queryKey: ["project-methodologies"] });
      setEditing(data);
    },
    onError: () => toast.error("Failed to seed standard methodology."),
  });

  const saveMethodology = useMutation({
    mutationFn: async (payload: any) => {
      if (payload.id) {
        const { data } = await api.put(`/api/v1/field-service/methodologies/${payload.id}/`, payload);
        return data;
      }
      const { data } = await api.post("/api/v1/field-service/methodologies/", payload);
      return data;
    },
    onSuccess: (data) => {
      toast.success("Methodology & default milestones saved.");
      setEditing(data);
      qc.invalidateQueries({ queryKey: ["project-methodologies"] });
    },
    onError: () => toast.error("Failed to save methodology."),
  });

  const startNew = () => {
    setEditing({
      name: "",
      description: "",
      enforce_sequential_stages: true,
      is_default: false,
      stages: [
        {
          order_index: 1,
          name: "Stage 1: Handover & Kick-off",
          evidence_requirement: "none",
          evidence_hint: "",
          document_label: "",
          weight_percent: 20,
          milestones: [{ order_index: 1, title: "Confirm Scope & Team", default_offset_days: 3, is_required: true }],
        },
      ],
    });
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] p-4 sm:p-6 lg:p-8 space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-blue-50 text-blue-700 border border-blue-200">
            <Layers className="size-3" /> Project Management • Methodology Templates
          </span>
          <h1 className="text-2xl font-black text-slate-900 mt-2">Standard Execution Methodologies</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure your implementation stages, evidence gates, and default milestones once — auto-applied to every new project.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => seedStandard.mutate()}
            disabled={seedStandard.isPending}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <Sparkles className="size-3.5 text-amber-500" /> Seed Standard 6-Stage
          </button>
          <button
            type="button"
            onClick={startNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
          >
            <Plus className="size-3.5" /> New Methodology
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Saved Methodologies */}
        <div className="lg:col-span-4 space-y-3">
          {isLoading ? (
            <div className="bg-white rounded-2xl border p-8 text-center text-slate-400">
              <Loader2 className="size-5 animate-spin mx-auto" />
            </div>
          ) : (methodologies as any[]).length === 0 ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-400">
              No methodologies yet. Click <strong>Seed Standard 6-Stage</strong> or <strong>New Methodology</strong>.
            </div>
          ) : (
            (methodologies as any[]).map((m: any) => (
              <div
                key={m.id}
                onClick={() => setEditing(JSON.parse(JSON.stringify(m)))}
                className={`bg-white rounded-2xl border p-4 cursor-pointer transition ${
                  editing?.id === m.id ? "border-blue-500 ring-2 ring-blue-100" : "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="font-black text-sm text-slate-900">{m.name}</div>
                  {m.is_default && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                      <CheckCircle2 className="size-3" /> Default
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-1">{m.description || "No description"}</p>
                <div className="text-[11px] font-bold text-slate-400 mt-2">
                  {(m.stages || []).length} stage(s) • {m.enforce_sequential_stages ? "Sequential Gated" : "Open Stages"}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Builder Form */}
        <div className="lg:col-span-8">
          {!editing ? (
            <div className="bg-white rounded-2xl border border-dashed border-slate-200 p-12 text-center text-xs text-slate-400">
              Select a methodology on the left to edit its stages and default milestones, or create a new one.
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-bold uppercase text-slate-500">Methodology Name *</label>
                  <input
                    type="text"
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                    placeholder="e.g. Standard ERP Implementation Methodology"
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-sm font-bold"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-[11px] font-bold uppercase text-slate-500">Description</label>
                  <input
                    type="text"
                    value={editing.description || ""}
                    onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                    className="w-full mt-1 px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.enforce_sequential_stages)}
                    onChange={(e) => setEditing({ ...editing, enforce_sequential_stages: e.target.checked })}
                  />
                  Enforce Sequential Stage Gating (Lock next stage until completed)
                </label>
                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.is_default)}
                    onChange={(e) => setEditing({ ...editing, is_default: e.target.checked })}
                  />
                  Set as Company Default Methodology
                </label>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black uppercase text-slate-500">Stages &amp; Default Milestones</h3>
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        stages: [
                          ...(editing.stages || []),
                          {
                            order_index: (editing.stages || []).length + 1,
                            name: `Stage ${(editing.stages || []).length + 1}`,
                            evidence_requirement: "none",
                            evidence_hint: "",
                            document_label: "",
                            weight_percent: 10,
                            milestones: [],
                          },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold"
                  >
                    <Plus className="size-3.5" /> Add Stage
                  </button>
                </div>

                {(editing.stages || []).map((st: any, sIdx: number) => (
                  <div key={sIdx} className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/40">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-blue-700">Stage {sIdx + 1}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setEditing({
                            ...editing,
                            stages: editing.stages.filter((_: any, i: number) => i !== sIdx),
                          })
                        }
                        className="text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={st.name}
                        onChange={(e) => {
                          const next = [...editing.stages];
                          next[sIdx] = { ...next[sIdx], name: e.target.value };
                          setEditing({ ...editing, stages: next });
                        }}
                        placeholder="Stage Name"
                        className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-bold bg-white"
                      />
                      <select
                        value={st.evidence_requirement || "none"}
                        onChange={(e) => {
                          const next = [...editing.stages];
                          next[sIdx] = { ...next[sIdx], evidence_requirement: e.target.value };
                          setEditing({ ...editing, stages: next });
                        }}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                      >
                        <option value="none">No Attachment Required</option>
                        <option value="url_link">Evidence Link Required</option>
                        <option value="file_upload">File Upload Required</option>
                        <option value="signoff">Client Sign-off Required</option>
                      </select>
                      <input
                        type="text"
                        value={st.document_label || ""}
                        onChange={(e) => {
                          const next = [...editing.stages];
                          next[sIdx] = { ...next[sIdx], document_label: e.target.value };
                          setEditing({ ...editing, stages: next });
                        }}
                        placeholder="Document Button Label (optional)"
                        className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                      />
                    </div>

                    {/* Default Milestones for this stage */}
                    <div className="pl-3 border-l-2 border-blue-200 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase text-slate-500">Default Milestones</span>
                        <button
                          type="button"
                          onClick={() => {
                            const next = [...editing.stages];
                            next[sIdx] = {
                              ...next[sIdx],
                              milestones: [
                                ...(next[sIdx].milestones || []),
                                { title: "", default_offset_days: 7, is_required: true },
                              ],
                            };
                            setEditing({ ...editing, stages: next });
                          }}
                          className="text-[11px] font-bold text-blue-600 hover:underline"
                        >
                          + Add Milestone
                        </button>
                      </div>
                      {(st.milestones || []).map((mt: any, mIdx: number) => (
                        <div key={mIdx} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={mt.title}
                            onChange={(e) => {
                              const next = [...editing.stages];
                              const ms = [...(next[sIdx].milestones || [])];
                              ms[mIdx] = { ...ms[mIdx], title: e.target.value };
                              next[sIdx] = { ...next[sIdx], milestones: ms };
                              setEditing({ ...editing, stages: next });
                            }}
                            placeholder="Milestone title..."
                            className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                          />
                          <input
                            type="number"
                            min="1"
                            value={mt.default_offset_days ?? 7}
                            onChange={(e) => {
                              const next = [...editing.stages];
                              const ms = [...(next[sIdx].milestones || [])];
                              ms[mIdx] = { ...ms[mIdx], default_offset_days: Number(e.target.value || 7) };
                              next[sIdx] = { ...next[sIdx], milestones: ms };
                              setEditing({ ...editing, stages: next });
                            }}
                            title="Due days from project start"
                            className="w-20 px-2 py-1.5 rounded-lg border border-slate-200 text-xs bg-white"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const next = [...editing.stages];
                              next[sIdx] = {
                                ...next[sIdx],
                                milestones: (next[sIdx].milestones || []).filter((_: any, i: number) => i !== mIdx),
                              };
                              setEditing({ ...editing, stages: next });
                            }}
                            className="text-slate-400 hover:text-red-600"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={() => saveMethodology.mutate(editing)}
                  disabled={saveMethodology.isPending || !editing.name.trim()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 disabled:opacity-50"
                >
                  {saveMethodology.isPending && <Loader2 className="size-3.5 animate-spin" />}
                  Save Methodology Template
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
