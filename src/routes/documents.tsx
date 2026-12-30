import React, { useState, useEffect, useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import {
  Palette,
  FileText,
  Image as ImageIcon,
  Archive,
  Sparkles,
  Save,
  Eye,
  CheckCircle2,
  Star,
  Plus,
  Trash2,
  Upload,
  X,
  ArrowLeft,
  LayoutTemplate,
  Ruler,
  Table as TableIcon,
  Stamp,
  RefreshCw,
} from "lucide-react";
import {
  useDocumentBranding,
  useUpdateDocumentBranding,
  useDocumentTemplates,
  useCreateDocumentTemplate,
  useUpdateDocumentTemplate,
  usePublishDocumentTemplate,
  useSetDefaultDocumentTemplate,
  useSeedDefaultTemplates,
  useDocumentAssets,
  useUploadDocumentAsset,
  useDeleteDocumentAsset,
  useGeneratedDocuments,
} from "../lib/api-documents";
import { api } from "../lib/api";
import { toast } from "sonner";
import { cn } from "../lib/utils";

export const Route = createFileRoute("/documents")({
  head: () => ({ meta: [{ title: "Document Studio — Fahari Nexus" }] }),
  component: DocumentStudioPage,
});

const CATEGORIES = [
  { value: "invoice", label: "Tax Invoice" },
  { value: "quotation", label: "Sales Quotation" },
  { value: "delivery_note", label: "Delivery Note" },
  { value: "receipt", label: "Official Receipt" },
  { value: "statement", label: "Client Statement" },
  { value: "project_report", label: "Project Report" },
  { value: "contract", label: "Service Contract" },
  { value: "employment_letter", label: "HR Letter" },
  { value: "general", label: "General Document" },
];

function DocumentStudioPage() {
  const [activeTab, setActiveTab] = useState<"designer" | "branding" | "assets" | "archive">("designer");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [editingTplId, setEditingTplId] = useState<number | null>(null);
  const [designerSection, setDesignerSection] = useState<"header" | "page" | "table" | "footer">("header");

  const { data: branding } = useDocumentBranding();
  const updateBranding = useUpdateDocumentBranding();
  const { data: templates = [], isLoading: tplLoading } = useDocumentTemplates();
  const createTemplate = useCreateDocumentTemplate();
  const updateTemplate = useUpdateDocumentTemplate();
  const publishTemplate = usePublishDocumentTemplate();
  const setDefaultTemplate = useSetDefaultDocumentTemplate();
  const seedDefaults = useSeedDefaultTemplates();
  const { data: assets = [] } = useDocumentAssets();
  const uploadAsset = useUploadDocumentAsset();
  const deleteAsset = useDeleteDocumentAsset();
  const { data: generated = [] } = useGeneratedDocuments();

  const [showNewTpl, setShowNewTpl] = useState(false);
  const [newTplForm, setNewTplForm] = useState({ name: "", category: "invoice", description: "" });
  const [previewPdfUrl, setPreviewPdfUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const [tplDraft, setTplDraft] = useState<any>(null);
  const [brandForm, setBrandForm] = useState({
    name: "",
    display_name: "",
    motto: "",
    address: "",
    phone: "",
    email: "",
    website: "",
    tax_id: "",
    registration_number: "",
    primary_color: "#16657A",
    secondary_color: "#EC5224",
    accent_color: "#C89B2A",
    text_color: "#1E293B",
    font_size_body: 10,
    footer_text: "",
  });
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [assetForm, setAssetForm] = useState<{ name: string; asset_type: string; file: File | null }>({
    name: "",
    asset_type: "stamp",
    file: null,
  });

  const tplList: any[] = Array.isArray(templates) ? templates : [];
  const assetList: any[] = Array.isArray(assets) ? assets : [];
  const genList: any[] = Array.isArray(generated) ? generated : [];

  const filteredTemplates = useMemo(() => {
    if (categoryFilter === "all") return tplList;
    return tplList.filter((t) => t.category === categoryFilter);
  }, [tplList, categoryFilter]);

  useEffect(() => {
    if (branding) {
      setBrandForm({
        name: branding.name || "",
        display_name: branding.display_name || "",
        motto: branding.motto || "",
        address: branding.address || "",
        phone: branding.phone || "",
        email: branding.email || "",
        website: branding.website || "",
        tax_id: branding.tax_id || "",
        registration_number: branding.registration_number || "",
        primary_color: branding.primary_color || "#16657A",
        secondary_color: branding.secondary_color || "#EC5224",
        accent_color: branding.accent_color || "#C89B2A",
        text_color: branding.text_color || "#1E293B",
        font_size_body: branding.font_size_body || 10,
        footer_text: branding.footer_text || "",
      });
    }
  }, [branding]);

  useEffect(() => {
    if (!editingTplId) {
      setTplDraft(null);
      return;
    }
    const found = tplList.find((t) => t.id === editingTplId);
    if (found) {
      const cloned = JSON.parse(JSON.stringify(found));
      setTplDraft(cloned);
      renderPreviewForDraft(cloned);
    }
  }, [editingTplId, templates]);

  const renderPreviewForDraft = async (draft: any) => {
    if (!draft) return;
    setPreviewLoading(true);
    try {
      const resp = await api.post(
        "/api/v1/documents/templates/preview-live/",
        {
          name: draft.name,
          category: draft.category,
          page_config: draft.page_config,
          header_config: draft.header_config,
          footer_config: draft.footer_config,
          watermark_config: draft.watermark_config,
          table_config: draft.table_config,
        },
        { responseType: "blob" }
      );
      setPreviewPdfUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(new Blob([resp.data], { type: "application/pdf" }));
      });
    } catch {
      toast.error("Failed to render live preview.");
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleSaveBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (logoFile) {
        const fd = new FormData();
        Object.entries(brandForm).forEach(([k, v]) => fd.append(k, String(v)));
        fd.append("logo", logoFile);
        await updateBranding.mutateAsync(fd);
        setLogoFile(null);
      } else {
        await updateBranding.mutateAsync(brandForm);
      }
      toast.success("Document branding profile saved.");
    } catch {
      toast.error("Failed to save branding profile.");
    }
  };

  const handleSaveTemplate = async () => {
    if (!tplDraft) return;
    try {
      await updateTemplate.mutateAsync({
        id: tplDraft.id,
        name: tplDraft.name,
        category: tplDraft.category,
        description: tplDraft.description,
        page_config: tplDraft.page_config,
        header_config: tplDraft.header_config,
        footer_config: tplDraft.footer_config,
        watermark_config: tplDraft.watermark_config,
        table_config: tplDraft.table_config,
      });
      toast.success("Template saved.");
      renderPreviewForDraft(tplDraft);
    } catch {
      toast.error("Failed to save template.");
    }
  };

  const handleCreateTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTplForm.name.trim()) return;
    try {
      const created = await createTemplate.mutateAsync(newTplForm);
      toast.success("Template created.");
      setShowNewTpl(false);
      setNewTplForm({ name: "", category: "invoice", description: "" });
      if (created?.id) setEditingTplId(created.id);
    } catch {
      toast.error("Failed to create template.");
    }
  };

  const handleUploadAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetForm.name.trim() || !assetForm.file) return;
    const fd = new FormData();
    fd.append("name", assetForm.name.trim());
    fd.append("asset_type", assetForm.asset_type);
    fd.append("file", assetForm.file);
    try {
      await uploadAsset.mutateAsync(fd);
      toast.success("Asset uploaded.");
      setAssetForm({ name: "", asset_type: "stamp", file: null });
    } catch {
      toast.error("Failed to upload asset.");
    }
  };

  const closeEditor = () => {
    setEditingTplId(null);
    if (previewPdfUrl) {
      URL.revokeObjectURL(previewPdfUrl);
      setPreviewPdfUrl(null);
    }
  };

  // INDEPENDENT FULL-WIDTH DOCUMENT DESIGNER (60% Designer / 40% Live Preview)
  if (activeTab === "designer" && editingTplId && tplDraft) {
    return (
      <div className="p-4 sm:p-6 space-y-5 bg-[#f1f5f9] min-h-screen font-sans">
        {/* Top Studio Toolbar */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-4 sm:px-6 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            <button
              type="button"
              onClick={closeEditor}
              className="h-9 px-3.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="size-3.5" /> Back to Templates
            </button>
            <input
              type="text"
              value={tplDraft.name || ""}
              onChange={(e) => setTplDraft({ ...tplDraft, name: e.target.value })}
              className="text-base sm:text-lg font-black text-slate-900 bg-transparent border-b border-transparent hover:border-slate-300 focus:border-indigo-500 focus:outline-none px-1"
            />
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold uppercase">
              {CATEGORIES.find((c) => c.value === tplDraft.category)?.label || tplDraft.category}
            </span>
            <span
              className={cn(
                "px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border",
                tplDraft.status === "published"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-slate-100 text-slate-600 border-slate-200"
              )}
            >
              {tplDraft.status}
            </span>
            {tplDraft.is_default && (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold inline-flex items-center gap-1">
                <Star className="size-3" /> Default
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => renderPreviewForDraft(tplDraft)}
              disabled={previewLoading}
              className="h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={cn("size-3.5", previewLoading && "animate-spin")} />
              {previewLoading ? "Rendering..." : "Refresh Preview"}
            </button>
            <button
              type="button"
              onClick={handleSaveTemplate}
              className="h-9 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="size-3.5" /> Save
            </button>
            <button
              type="button"
              onClick={async () => {
                await handleSaveTemplate();
                publishTemplate.mutate(tplDraft.id, {
                  onSuccess: (r: any) => toast.success(r?.message || "Template saved & published!"),
                });
              }}
              className="h-9 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="size-3.5" /> Save &amp; Publish
            </button>
            {!tplDraft.is_default && (
              <button
                type="button"
                onClick={() =>
                  setDefaultTemplate.mutate(tplDraft.id, {
                    onSuccess: () => toast.success("Set as active default for this category!"),
                  })
                }
                className="h-9 px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Star className="size-3.5" /> Set Default
              </button>
            )}
          </div>
        </div>

        {/* 60% Designer / 40% Live Preview Workspace */}
        <div className="grid grid-cols-1 xl:grid-cols-10 gap-5 items-start">
          {/* LEFT 60%: Sectioned Document Controls */}
          <div className="xl:col-span-6 bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs space-y-5">
            {/* Section Pills */}
            <div className="flex items-center gap-2 flex-wrap border-b border-slate-100 pb-4">
              {[
                { id: "header", label: "Header & Letterhead", icon: LayoutTemplate },
                { id: "page", label: "Page & Margins", icon: Ruler },
                { id: "table", label: "Table & Body", icon: TableIcon },
                { id: "footer", label: "Footer & Watermark", icon: Stamp },
              ].map((sec) => {
                const Icon = sec.icon;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setDesignerSection(sec.id as any)}
                    className={cn(
                      "h-9 px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors",
                      designerSection === sec.id
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    )}
                  >
                    <Icon className="size-3.5" /> {sec.label}
                  </button>
                );
              })}
            </div>

            {/* SECTION 1: HEADER DESIGNER */}
            {designerSection === "header" && (
              <div className="space-y-4 text-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <label className="flex items-center gap-2 font-bold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tplDraft.header_config?.show_header ?? true}
                      onChange={(e) =>
                        setTplDraft({
                          ...tplDraft,
                          header_config: { ...tplDraft.header_config, show_header: e.target.checked },
                        })
                      }
                    />
                    Show Branded Letterhead Header
                  </label>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() =>
                        setTplDraft({
                          ...tplDraft,
                          header_config: {
                            ...tplDraft.header_config,
                            show_header: true,
                            columns: {
                              left: { width: "25%", elements: [{ id: "h-logo", type: "logo", width: 100, max_height: 64 }] },
                              center: {
                                width: "45%",
                                elements: [
                                  { id: "h-name", type: "text", content: "{{company.name}}", font_size: 16, font_weight: "bold", color: "{{brand.primary}}" },
                                  { id: "h-motto", type: "text", content: "{{company.motto}}", font_size: 9.5, font_style: "italic", color: "{{brand.secondary}}" },
                                  { id: "h-addr", type: "text", content: "{{company.address}}", font_size: 8.5, color: "#475569" },
                                ],
                              },
                              right: {
                                width: "30%",
                                elements: [
                                  { id: "h-tel", type: "text", content: "Tel: {{company.phone}}", font_size: 8.5, color: "#475569" },
                                  { id: "h-email", type: "text", content: "{{company.email}}", font_size: 8.5, color: "#475569" },
                                  { id: "h-pin", type: "text", content: "PIN: {{company.tax_id}}", font_size: 8.5, font_weight: "bold", color: "#0f172a" },
                                ],
                              },
                            },
                          },
                        })
                      }
                      className="px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 font-bold cursor-pointer hover:bg-indigo-100"
                    >
                      3-Column Classic
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setTplDraft({
                          ...tplDraft,
                          header_config: {
                            ...tplDraft.header_config,
                            show_header: true,
                            columns: {
                              left: {
                                width: "60%",
                                elements: [
                                  { id: "h-logo", type: "logo", width: 90, max_height: 56 },
                                  { id: "h-name", type: "text", content: "{{company.name}}", font_size: 16, font_weight: "bold", color: "{{brand.primary}}" },
                                  { id: "h-motto", type: "text", content: "{{company.motto}}", font_size: 9, font_style: "italic", color: "#64748b" },
                                ],
                              },
                              center: { width: "5%", elements: [] },
                              right: {
                                width: "35%",
                                elements: [
                                  { id: "h-addr", type: "text", content: "{{company.address}}", font_size: 8.5, color: "#475569" },
                                  { id: "h-tel", type: "text", content: "{{company.phone}} • {{company.email}}", font_size: 8.5, color: "#475569" },
                                  { id: "h-pin", type: "text", content: "KRA PIN: {{company.tax_id}}", font_size: 8.5, font_weight: "bold", color: "#0f172a" },
                                ],
                              },
                            },
                          },
                        })
                      }
                      className="px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 font-bold cursor-pointer hover:bg-indigo-100"
                    >
                      Left-Right Split
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setTplDraft({
                          ...tplDraft,
                          header_config: {
                            ...tplDraft.header_config,
                            show_header: true,
                            columns: {
                              left: { width: "10%", elements: [] },
                              center: {
                                width: "80%",
                                elements: [
                                  { id: "h-logo", type: "logo", width: 95, max_height: 60 },
                                  { id: "h-name", type: "text", content: "{{company.name}}", font_size: 17, font_weight: "bold", color: "{{brand.primary}}" },
                                  { id: "h-motto", type: "text", content: "{{company.motto}}", font_size: 9.5, font_style: "italic", color: "{{brand.secondary}}" },
                                  { id: "h-meta", type: "text", content: "{{company.address}} • {{company.phone}} • PIN: {{company.tax_id}}", font_size: 8.5, color: "#475569" },
                                ],
                              },
                              right: { width: "10%", elements: [] },
                            },
                          },
                        })
                      }
                      className="px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 font-bold cursor-pointer hover:bg-indigo-100"
                    >
                      Centered
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setTplDraft({
                          ...tplDraft,
                          header_config: {
                            ...tplDraft.header_config,
                            show_header: true,
                            divider: { enabled: false },
                            columns: {
                              left: { width: "40%", elements: [] },
                              center: { width: "10%", elements: [] },
                              right: {
                                width: "50%",
                                elements: [{ id: "h-logo", type: "logo", width: 170, max_height: 75 }],
                              },
                            },
                          },
                        })
                      }
                      className="px-2.5 py-1 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 font-bold cursor-pointer hover:bg-indigo-100"
                    >
                      Logo Right
                    </button>
                  </div>
                </div>

                {(tplDraft.header_config?.show_header ?? true) && (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {(["left", "center", "right"] as const).map((colKey) => {
                        const col = tplDraft.header_config?.columns?.[colKey] || { width: "33%", elements: [] };
                        const elements: any[] = Array.isArray(col.elements) ? col.elements : [];
                        const updateCol = (nextCol: any) =>
                          setTplDraft({
                            ...tplDraft,
                            header_config: {
                              ...tplDraft.header_config,
                              columns: {
                                ...(tplDraft.header_config?.columns || {}),
                                [colKey]: nextCol,
                              },
                            },
                          });
                        return (
                          <div key={colKey} className="bg-slate-50/70 rounded-2xl border border-slate-200 p-3 space-y-2.5">
                            <div className="flex items-center justify-between border-b border-slate-200/70 pb-2">
                              <span className="font-black uppercase text-[10px] text-slate-600">{colKey} Column</span>
                              <input
                                type="text"
                                value={col.width || "33%"}
                                onChange={(e) => updateCol({ ...col, width: e.target.value })}
                                className="w-16 h-7 px-2 rounded-lg border border-slate-200 bg-white text-[11px] text-center font-mono"
                              />
                            </div>

                            <div className="space-y-2">
                              {elements.map((el, idx) => (
                                <div key={el.id || idx} className="p-2 rounded-xl bg-white border border-slate-200 space-y-1.5">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-bold uppercase text-indigo-600">
                                      {el.type === "logo" ? "Company Logo" : "Text / Token"}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => updateCol({ ...col, elements: elements.filter((_, i) => i !== idx) })}
                                      className="text-rose-500 hover:text-rose-700 cursor-pointer"
                                    >
                                      <X className="size-3.5" />
                                    </button>
                                  </div>
                                  {el.type === "logo" ? (
                                    <div className="grid grid-cols-2 gap-1.5">
                                      <input
                                        type="number"
                                        value={el.width || 100}
                                        onChange={(e) => {
                                          const next = [...elements];
                                          next[idx] = { ...el, width: Number(e.target.value) };
                                          updateCol({ ...col, elements: next });
                                        }}
                                        placeholder="Width px"
                                        className="h-7 px-2 rounded-lg border border-slate-200 text-[11px]"
                                      />
                                      <input
                                        type="number"
                                        value={el.max_height || 65}
                                        onChange={(e) => {
                                          const next = [...elements];
                                          next[idx] = { ...el, max_height: Number(e.target.value) };
                                          updateCol({ ...col, elements: next });
                                        }}
                                        placeholder="Height px"
                                        className="h-7 px-2 rounded-lg border border-slate-200 text-[11px]"
                                      />
                                    </div>
                                  ) : (
                                    <>
                                      <input
                                        type="text"
                                        value={el.content || ""}
                                        onChange={(e) => {
                                          const next = [...elements];
                                          next[idx] = { ...el, content: e.target.value };
                                          updateCol({ ...col, elements: next });
                                        }}
                                        className="w-full h-7 px-2 rounded-lg border border-slate-200 text-[11px]"
                                      />
                                      <div className="flex items-center gap-1.5">
                                        <input
                                          type="number"
                                          value={el.font_size || 9}
                                          onChange={(e) => {
                                            const next = [...elements];
                                            next[idx] = { ...el, font_size: Number(e.target.value) };
                                            updateCol({ ...col, elements: next });
                                          }}
                                          className="w-12 h-7 px-1.5 rounded-lg border border-slate-200 text-[11px]"
                                        />
                                        <select
                                          value={el.font_weight || "normal"}
                                          onChange={(e) => {
                                            const next = [...elements];
                                            next[idx] = { ...el, font_weight: e.target.value };
                                            updateCol({ ...col, elements: next });
                                          }}
                                          className="h-7 px-1.5 rounded-lg border border-slate-200 bg-white text-[11px]"
                                        >
                                          <option value="normal">Normal</option>
                                          <option value="bold">Bold</option>
                                        </select>
                                        <input
                                          type="color"
                                          value={
                                            el.color === "{{brand.primary}}"
                                              ? brandForm.primary_color
                                              : el.color === "{{brand.secondary}}"
                                              ? brandForm.secondary_color
                                              : /^#[0-9A-Fa-f]{6}$/.test(el.color || "")
                                              ? el.color
                                              : "#1e293b"
                                          }
                                          onChange={(e) => {
                                            const next = [...elements];
                                            next[idx] = { ...el, color: e.target.value };
                                            updateCol({ ...col, elements: next });
                                          }}
                                          className="w-8 h-7 rounded-lg border border-slate-200 cursor-pointer p-0.5"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const next = [...elements];
                                            next[idx] = { ...el, color: "{{brand.primary}}" };
                                            updateCol({ ...col, elements: next });
                                          }}
                                          className="h-7 px-1.5 rounded-lg border border-slate-200 text-[10px] font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                                        >
                                          Brand
                                        </button>
                                      </div>
                                    </>
                                  )}
                                </div>
                              ))}
                            </div>

                            <div className="flex gap-1.5 pt-1">
                              <button
                                type="button"
                                onClick={() =>
                                  updateCol({
                                    ...col,
                                    elements: [...elements, { id: `txt-${Date.now()}`, type: "text", content: "{{company.name}}", font_size: 10, font_weight: "bold", color: "#0f172a" }],
                                  })
                                }
                                className="flex-1 h-7 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-[11px] cursor-pointer"
                              >
                                + Text
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateCol({
                                    ...col,
                                    elements: [...elements, { id: `logo-${Date.now()}`, type: "logo", width: 100, max_height: 60 }],
                                  })
                                }
                                className="flex-1 h-7 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-[11px] cursor-pointer"
                              >
                                + Logo
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="bg-slate-50 rounded-2xl border border-slate-200 p-3 flex items-center gap-2.5 flex-wrap">
                        <label className="flex items-center gap-1.5 font-bold text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={tplDraft.header_config?.divider?.enabled ?? true}
                            onChange={(e) =>
                              setTplDraft({
                                ...tplDraft,
                                header_config: {
                                  ...tplDraft.header_config,
                                  divider: { ...(tplDraft.header_config?.divider || {}), enabled: e.target.checked },
                                },
                              })
                            }
                          />
                          Divider
                        </label>
                        <select
                          value={tplDraft.header_config?.divider?.style || "solid"}
                          onChange={(e) =>
                            setTplDraft({
                              ...tplDraft,
                              header_config: {
                                ...tplDraft.header_config,
                                divider: { ...(tplDraft.header_config?.divider || {}), style: e.target.value },
                              },
                            })
                          }
                          className="h-7 px-2 rounded-lg border border-slate-200 bg-white text-[11px]"
                        >
                          <option value="solid">Solid</option>
                          <option value="dashed">Dashed</option>
                          <option value="double">Double</option>
                        </select>
                        <input
                          type="number"
                          min={1}
                          max={6}
                          value={tplDraft.header_config?.divider?.width || 2}
                          onChange={(e) =>
                            setTplDraft({
                              ...tplDraft,
                              header_config: {
                                ...tplDraft.header_config,
                                divider: { ...(tplDraft.header_config?.divider || {}), width: Number(e.target.value) },
                              },
                            })
                          }
                          className="w-12 h-7 px-2 rounded-lg border border-slate-200 bg-white text-[11px]"
                        />
                        <input
                          type="color"
                          value={
                            !tplDraft.header_config?.divider?.color ||
                            tplDraft.header_config?.divider?.color === "{{brand.primary}}"
                              ? brandForm.primary_color
                              : tplDraft.header_config?.divider?.color === "{{brand.secondary}}"
                              ? brandForm.secondary_color
                              : /^#[0-9A-Fa-f]{6}$/.test(tplDraft.header_config?.divider?.color || "")
                              ? tplDraft.header_config.divider.color
                              : "#16657A"
                          }
                          onChange={(e) =>
                            setTplDraft({
                              ...tplDraft,
                              header_config: {
                                ...tplDraft.header_config,
                                divider: { ...(tplDraft.header_config?.divider || {}), color: e.target.value },
                              },
                            })
                          }
                          className="w-9 h-7 rounded-lg border border-slate-200 bg-white cursor-pointer p-0.5"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setTplDraft({
                              ...tplDraft,
                              header_config: {
                                ...tplDraft.header_config,
                                divider: { ...(tplDraft.header_config?.divider || {}), color: "{{brand.primary}}" },
                              },
                            })
                          }
                          className="h-7 px-2 rounded-lg border border-slate-200 bg-white text-[10px] font-bold text-slate-600 cursor-pointer"
                        >
                          Brand
                        </button>
                      </div>
                      <div className="bg-slate-50 rounded-2xl border border-slate-200 p-3 text-[10px] text-slate-500 leading-relaxed">
                        <strong className="text-slate-700">Tokens:</strong> <code>{"{{company.name}}"}</code>,{" "}
                        <code>{"{{company.motto}}"}</code>, <code>{"{{company.address}}"}</code>,{" "}
                        <code>{"{{company.phone}}"}</code>, <code>{"{{company.email}}"}</code>,{" "}
                        <code>{"{{company.tax_id}}"}</code>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* SECTION 2: PAGE & MARGINS */}
            {designerSection === "page" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Paper Size</label>
                  <select
                    value={tplDraft.page_config?.size || "A4"}
                    onChange={(e) =>
                      setTplDraft({ ...tplDraft, page_config: { ...tplDraft.page_config, size: e.target.value } })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="A4">A4 (210 × 297 mm)</option>
                    <option value="Letter">Letter</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Orientation</label>
                  <select
                    value={tplDraft.page_config?.orientation || "portrait"}
                    onChange={(e) =>
                      setTplDraft({
                        ...tplDraft,
                        page_config: { ...tplDraft.page_config, orientation: e.target.value },
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="portrait">Portrait</option>
                    <option value="landscape">Landscape</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Top Margin</label>
                  <input
                    type="text"
                    value={tplDraft.page_config?.margin_top || "18mm"}
                    onChange={(e) =>
                      setTplDraft({
                        ...tplDraft,
                        page_config: { ...tplDraft.page_config, margin_top: e.target.value },
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Bottom Margin</label>
                  <input
                    type="text"
                    value={tplDraft.page_config?.margin_bottom || "18mm"}
                    onChange={(e) =>
                      setTplDraft({
                        ...tplDraft,
                        page_config: { ...tplDraft.page_config, margin_bottom: e.target.value },
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Left Margin</label>
                  <input
                    type="text"
                    value={tplDraft.page_config?.margin_left || "14mm"}
                    onChange={(e) =>
                      setTplDraft({
                        ...tplDraft,
                        page_config: { ...tplDraft.page_config, margin_left: e.target.value },
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Right Margin</label>
                  <input
                    type="text"
                    value={tplDraft.page_config?.margin_right || "14mm"}
                    onChange={(e) =>
                      setTplDraft({
                        ...tplDraft,
                        page_config: { ...tplDraft.page_config, margin_right: e.target.value },
                      })
                    }
                    className="w-full h-10 px-3 rounded-xl border border-slate-200"
                  />
                </div>
              </div>
            )}

            {/* SECTION 3: TABLE & BODY */}
            {designerSection === "table" && (
              <div className="space-y-4 text-xs">
                {/* Fonts & Typography */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Document Font Family</label>
                    <select
                      value={tplDraft.page_config?.font_family || "Inter, Arial, sans-serif"}
                      onChange={(e) =>
                        setTplDraft({
                          ...tplDraft,
                          page_config: { ...tplDraft.page_config, font_family: e.target.value },
                        })
                      }
                      className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
                    >
                      <option value="Inter, Arial, sans-serif">Inter / Clean Sans</option>
                      <option value="Arial, Helvetica, sans-serif">Arial / Helvetica</option>
                      <option value="Georgia, serif">Georgia (Classic Serif)</option>
                      <option value="'Times New Roman', serif">Times New Roman</option>
                      <option value="'Courier New', monospace">Courier New (Monospace)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Base Font Size (pt)</label>
                    <select
                      value={tplDraft.page_config?.font_size || 10}
                      onChange={(e) =>
                        setTplDraft({
                          ...tplDraft,
                          page_config: { ...tplDraft.page_config, font_size: Number(e.target.value) },
                        })
                      }
                      className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
                    >
                      <option value={9}>9 pt (Compact)</option>
                      <option value={10}>10 pt (Standard)</option>
                      <option value={11}>11 pt (Comfortable)</option>
                      <option value={12}>12 pt (Large)</option>
                    </select>
                  </div>
                </div>

                {/* Document Type Banner & Address Block (Client Left / Company Right) */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <label className="flex items-center gap-2 font-bold text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={tplDraft.table_config?.show_doc_title_banner ?? true}
                        onChange={(e) =>
                          setTplDraft({
                            ...tplDraft,
                            table_config: { ...tplDraft.table_config, show_doc_title_banner: e.target.checked },
                          })
                        }
                      />
                      Show Document Type Banner (below Header Separator)
                    </label>
                    <select
                      value={tplDraft.table_config?.doc_title_align || "left"}
                      onChange={(e) =>
                        setTplDraft({
                          ...tplDraft,
                          table_config: { ...tplDraft.table_config, doc_title_align: e.target.value },
                        })
                      }
                      className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white"
                    >
                      <option value="left">Align Left</option>
                      <option value="center">Align Center</option>
                    </select>
                  </div>

                  <label className="flex items-center gap-2 font-bold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tplDraft.table_config?.show_address_block ?? true}
                      onChange={(e) =>
                        setTplDraft({
                          ...tplDraft,
                          table_config: { ...tplDraft.table_config, show_address_block: e.target.checked },
                        })
                      }
                    />
                    Show Address Block (Client on Left, Company on Right)
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-bold text-slate-600 mb-1">Left Title (Client)</label>
                      <input
                        type="text"
                        value={tplDraft.table_config?.client_block_label ?? "To"}
                        onChange={(e) =>
                          setTplDraft({
                            ...tplDraft,
                            table_config: { ...tplDraft.table_config, client_block_label: e.target.value },
                          })
                        }
                        className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-600 mb-1">Right Title (Company)</label>
                      <input
                        type="text"
                        value={tplDraft.table_config?.company_block_label ?? ""}
                        onChange={(e) =>
                          setTplDraft({
                            ...tplDraft,
                            table_config: { ...tplDraft.table_config, company_block_label: e.target.value },
                          })
                        }
                        placeholder="Optional label"
                        className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-600 mb-1">Ref / Doc # Label</label>
                      <input
                        type="text"
                        value={tplDraft.table_config?.ref_label ?? "Ref#:"}
                        onChange={(e) =>
                          setTplDraft({
                            ...tplDraft,
                            table_config: { ...tplDraft.table_config, ref_label: e.target.value },
                          })
                        }
                        className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Auto-Number Format Pattern</label>
                    <input
                      type="text"
                      value={tplDraft.table_config?.number_format ?? ""}
                      onChange={(e) =>
                        setTplDraft({
                          ...tplDraft,
                          table_config: { ...tplDraft.table_config, number_format: e.target.value },
                        })
                      }
                      placeholder="e.g. Q/FAS/{CLIENT}{SEQ:2} or INV-{YYYY}-{SEQ:4} (default if blank)"
                      className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white font-mono"
                    />
                    <p className="text-[10px] text-slate-400 mt-1">
                      Tokens: <code>{"{YYYY}"}</code>, <code>{"{YY}"}</code>, <code>{"{MM}"}</code>, <code>{"{DD}"}</code>,{" "}
                      <code>{"{CLIENT}"}</code>, <code>{"{SEQ:2}"}</code> / <code>{"{SEQ:4}"}</code>
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-600 mb-1">Title Bar Background</label>
                      <input
                        type="color"
                        value={
                          /^#[0-9A-Fa-f]{6}$/.test(tplDraft.table_config?.title_bar_bg || "")
                            ? tplDraft.table_config.title_bar_bg
                            : "#a6a6a6"
                        }
                        onChange={(e) =>
                          setTplDraft({
                            ...tplDraft,
                            table_config: { ...tplDraft.table_config, title_bar_bg: e.target.value },
                          })
                        }
                        className="w-full h-9 rounded-xl border border-slate-200 bg-white cursor-pointer p-1"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-600 mb-1">Title Bar Text Color</label>
                      <input
                        type="color"
                        value={
                          /^#[0-9A-Fa-f]{6}$/.test(tplDraft.table_config?.title_bar_text || "")
                            ? tplDraft.table_config.title_bar_text
                            : "#0f172a"
                        }
                        onChange={(e) =>
                          setTplDraft({
                            ...tplDraft,
                            table_config: { ...tplDraft.table_config, title_bar_text: e.target.value },
                          })
                        }
                        className="w-full h-9 rounded-xl border border-slate-200 bg-white cursor-pointer p-1"
                      />
                    </div>
                  </div>
                </div>

                {/* Table Colors & Borders */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Table Header Background</label>
                    <input
                      type="color"
                      value={
                        /^#[0-9A-Fa-f]{6}$/.test(tplDraft.table_config?.header_bg || "")
                          ? tplDraft.table_config.header_bg
                          : brandForm.primary_color
                      }
                      onChange={(e) =>
                        setTplDraft({
                          ...tplDraft,
                          table_config: { ...tplDraft.table_config, header_bg: e.target.value },
                        })
                      }
                      className="w-full h-10 rounded-xl border border-slate-200 cursor-pointer p-1"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Table Header Text Color</label>
                    <input
                      type="color"
                      value={
                        /^#[0-9A-Fa-f]{6}$/.test(tplDraft.table_config?.header_text || "")
                          ? tplDraft.table_config.header_text
                          : "#ffffff"
                      }
                      onChange={(e) =>
                        setTplDraft({
                          ...tplDraft,
                          table_config: { ...tplDraft.table_config, header_text: e.target.value },
                        })
                      }
                      className="w-full h-10 rounded-xl border border-slate-200 cursor-pointer p-1"
                    />
                  </div>
                  <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tplDraft.table_config?.striped ?? true}
                      onChange={(e) =>
                        setTplDraft({
                          ...tplDraft,
                          table_config: { ...tplDraft.table_config, striped: e.target.checked },
                        })
                      }
                    />
                    Striped Alternating Rows
                  </label>
                  <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tplDraft.table_config?.bordered ?? true}
                      onChange={(e) =>
                        setTplDraft({
                          ...tplDraft,
                          table_config: { ...tplDraft.table_config, bordered: e.target.checked },
                        })
                      }
                    />
                    Show Table Row Borders
                  </label>
                  <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tplDraft.table_config?.show_amount_in_words ?? true}
                      onChange={(e) =>
                        setTplDraft({
                          ...tplDraft,
                          table_config: { ...tplDraft.table_config, show_amount_in_words: e.target.checked },
                        })
                      }
                    />
                    Show Total Amount in Words
                  </label>
                </div>

                {/* Payment Terms & Closing Tagline */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Payment Terms (below Table)</label>
                    <textarea
                      rows={2}
                      value={tplDraft.table_config?.payment_terms ?? "Payment due within 14 days via M-Pesa Paybill or Bank Transfer."}
                      onChange={(e) =>
                        setTplDraft({
                          ...tplDraft,
                          table_config: { ...tplDraft.table_config, payment_terms: e.target.value },
                        })
                      }
                      className="w-full p-2.5 rounded-xl border border-slate-200 bg-white"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Closing Tagline</label>
                    <input
                      type="text"
                      value={tplDraft.table_config?.closing_tagline ?? "Thank you for your business!"}
                      onChange={(e) =>
                        setTplDraft({
                          ...tplDraft,
                          table_config: { ...tplDraft.table_config, closing_tagline: e.target.value },
                        })
                      }
                      placeholder="e.g. Thank you for your service / business!"
                      className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* SECTION 4: FOOTER & WATERMARK */}
            {designerSection === "footer" && (
              <div className="space-y-4 text-xs">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                  <label className="flex items-center gap-2 font-bold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tplDraft.footer_config?.show_footer ?? true}
                      onChange={(e) =>
                        setTplDraft({
                          ...tplDraft,
                          footer_config: { ...tplDraft.footer_config, show_footer: e.target.checked },
                        })
                      }
                    />
                    Show Document Footer &amp; Page Numbers
                  </label>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Custom Footer Text / Bank Details</label>
                    <textarea
                      rows={2}
                      value={tplDraft.footer_config?.text || ""}
                      onChange={(e) =>
                        setTplDraft({
                          ...tplDraft,
                          footer_config: { ...tplDraft.footer_config, text: e.target.value },
                        })
                      }
                      placeholder="Optional custom footer note (uses Brand Identity footer if blank)"
                      className="w-full p-2.5 rounded-xl border border-slate-200 bg-white"
                    />
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
                  <label className="flex items-center gap-2 font-bold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(tplDraft.watermark_config?.enabled)}
                      onChange={(e) =>
                        setTplDraft({
                          ...tplDraft,
                          watermark_config: { ...tplDraft.watermark_config, enabled: e.target.checked },
                        })
                      }
                    />
                    Enable Diagonal Watermark
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={tplDraft.watermark_config?.text || "OFFICIAL"}
                      onChange={(e) =>
                        setTplDraft({
                          ...tplDraft,
                          watermark_config: { ...tplDraft.watermark_config, text: e.target.value },
                        })
                      }
                      placeholder="CONFIDENTIAL / ORIGINAL / DRAFT"
                      className="h-9 px-3 rounded-xl border border-slate-200 bg-white"
                    />
                    <input
                      type="number"
                      step="0.02"
                      min="0.02"
                      max="0.3"
                      value={tplDraft.watermark_config?.opacity ?? 0.08}
                      onChange={(e) =>
                        setTplDraft({
                          ...tplDraft,
                          watermark_config: { ...tplDraft.watermark_config, opacity: Number(e.target.value) },
                        })
                      }
                      className="h-9 px-3 rounded-xl border border-slate-200 bg-white"
                      title="Watermark Opacity (0.02 - 0.30)"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* RIGHT 40%: Sticky Live A4 Preview */}
          <div className="xl:col-span-4 bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-4 shadow-2xs xl:sticky xl:top-4 flex flex-col h-[calc(100vh-140px)] min-h-[540px]">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
              <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
                <Eye className="size-4 text-indigo-600" /> Live A4 Document Preview
              </span>
              <span className="text-[10px] font-bold text-slate-400">40% Viewport</span>
            </div>
            {previewPdfUrl ? (
              <iframe src={previewPdfUrl} className="w-full flex-1 rounded-xl border border-slate-200" title="Live A4 Preview" />
            ) : (
              <div className="flex-1 rounded-xl border border-dashed border-slate-200 flex items-center justify-center text-xs text-slate-400">
                {previewLoading ? "Generating live A4 PDF..." : "Click Refresh Preview to render PDF"}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // STANDARD STUDIO GALLERY & TABS
  return (
    <div className="p-4 sm:p-6 md:p-8 space-y-6 bg-[#f1f5f9] min-h-screen font-sans">
      {/* Header */}
      <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100 inline-flex items-center gap-1.5">
            <Palette className="size-3.5" /> Enterprise Print &amp; PDF Engine
          </span>
          <h1 className="text-2xl font-black text-slate-900 mt-2">Document Design Studio</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Click any template to open the full-width Document Designer, or manage brand colors, logos, and stamps.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {[
            { id: "designer", label: "Templates", icon: FileText },
            { id: "branding", label: "Brand Identity", icon: Palette },
            { id: "assets", label: "Logos & Stamps", icon: ImageIcon },
            { id: "archive", label: "Generated Archive", icon: Archive },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setActiveTab(t.id as any)}
                className={cn(
                  "h-9 px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors",
                  activeTab === t.id
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                )}
              >
                <Icon className="size-3.5" /> {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: FULL-WIDTH TEMPLATES GALLERY */}
      {activeTab === "designer" && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                onClick={() => setCategoryFilter("all")}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer",
                  categoryFilter === "all" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600"
                )}
              >
                All
              </button>
              {CATEGORIES.map((c) => (
                <button
                  key={c.value}
                  onClick={() => setCategoryFilter(c.value)}
                  className={cn(
                    "px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer",
                    categoryFilter === c.value ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-600"
                  )}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() =>
                  seedDefaults.mutate(undefined, {
                    onSuccess: (d: any) => toast.success(d?.message || "Default templates initialized."),
                  })
                }
                className="h-9 px-3.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="size-3.5" /> Initialize Starter Templates
              </button>
              <button
                onClick={() => setShowNewTpl(true)}
                className="h-9 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="size-3.5" /> New Template
              </button>
            </div>
          </div>

          {tplLoading ? (
            <div className="bg-white rounded-3xl p-12 text-center text-xs text-slate-400 border border-slate-200">
              Loading document templates...
            </div>
          ) : filteredTemplates.length === 0 ? (
            <div className="bg-white rounded-3xl p-12 text-center text-xs text-slate-400 border border-slate-200">
              No templates found. Click &ldquo;Initialize Starter Templates&rdquo; or &ldquo;New Template&rdquo; above.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredTemplates.map((tpl) => (
                <div
                  key={tpl.id}
                  onClick={() => setEditingTplId(tpl.id)}
                  className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs hover:shadow-md hover:border-indigo-400 transition-all cursor-pointer flex flex-col justify-between gap-4 group"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                        {CATEGORIES.find((c) => c.value === tpl.category)?.label || tpl.category}
                      </span>
                      {tpl.is_default && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold inline-flex items-center gap-0.5">
                          <Star className="size-2.5" /> Default
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-black text-slate-900 mt-3 group-hover:text-indigo-600 transition-colors">
                      {tpl.name}
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                      {tpl.description || "Click to open independent full-width document designer."}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-[11px]">
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded-full font-bold uppercase text-[10px]",
                        tpl.status === "published" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"
                      )}
                    >
                      {tpl.status}
                    </span>
                    <span className="font-bold text-indigo-600 group-hover:underline">Open Designer →</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: BRAND IDENTITY */}
      {activeTab === "branding" && (
        <form
          onSubmit={handleSaveBrand}
          className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs space-y-5 text-xs"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h2 className="text-base font-black text-slate-900">Company Letterhead &amp; Brand Colors</h2>
            <button
              type="submit"
              disabled={updateBranding.isPending}
              className="h-9 px-4 rounded-xl bg-indigo-600 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="size-3.5" /> Save Branding
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Trading Name</label>
              <input
                type="text"
                value={brandForm.name}
                onChange={(e) => setBrandForm({ ...brandForm, name: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Slogan / Motto</label>
              <input
                type="text"
                value={brandForm.motto}
                onChange={(e) => setBrandForm({ ...brandForm, motto: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Upload Document Logo</label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setLogoFile(e.target.files?.[0] || null)}
                className="w-full text-xs"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Primary Color</label>
              <input
                type="color"
                value={brandForm.primary_color}
                onChange={(e) => setBrandForm({ ...brandForm, primary_color: e.target.value })}
                className="w-full h-10 rounded-xl border border-slate-200 cursor-pointer"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Secondary Color</label>
              <input
                type="color"
                value={brandForm.secondary_color}
                onChange={(e) => setBrandForm({ ...brandForm, secondary_color: e.target.value })}
                className="w-full h-10 rounded-xl border border-slate-200 cursor-pointer"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Accent Color</label>
              <input
                type="color"
                value={brandForm.accent_color}
                onChange={(e) => setBrandForm({ ...brandForm, accent_color: e.target.value })}
                className="w-full h-10 rounded-xl border border-slate-200 cursor-pointer"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">KRA PIN / Tax ID</label>
              <input
                type="text"
                value={brandForm.tax_id}
                onChange={(e) => setBrandForm({ ...brandForm, tax_id: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border border-slate-200"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={brandForm.email}
                onChange={(e) => setBrandForm({ ...brandForm, email: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Phone</label>
              <input
                type="text"
                value={brandForm.phone}
                onChange={(e) => setBrandForm({ ...brandForm, phone: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Physical / Postal Address</label>
              <input
                type="text"
                value={brandForm.address}
                onChange={(e) => setBrandForm({ ...brandForm, address: e.target.value })}
                className="w-full h-10 px-3 rounded-xl border border-slate-200"
              />
            </div>
          </div>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Default Footer Legal / Payment Notice</label>
            <textarea
              rows={2}
              value={brandForm.footer_text}
              onChange={(e) => setBrandForm({ ...brandForm, footer_text: e.target.value })}
              className="w-full p-3 rounded-xl border border-slate-200"
            />
          </div>
        </form>
      )}

      {/* TAB 3: ASSETS */}
      {activeTab === "assets" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-xs">
          <form onSubmit={handleUploadAsset} className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-3 h-fit">
            <h2 className="text-sm font-black text-slate-900">Upload Stamp / Signature / Logo</h2>
            <input
              type="text"
              required
              value={assetForm.name}
              onChange={(e) => setAssetForm({ ...assetForm, name: e.target.value })}
              placeholder="Asset label (e.g. Official Stamp)"
              className="w-full h-9 px-3 rounded-xl border border-slate-200"
            />
            <select
              value={assetForm.asset_type}
              onChange={(e) => setAssetForm({ ...assetForm, asset_type: e.target.value })}
              className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
            >
              <option value="stamp">Official Stamp</option>
              <option value="signature">Authorized Signature</option>
              <option value="logo">Logo</option>
              <option value="watermark">Watermark Graphic</option>
            </select>
            <input
              type="file"
              required
              accept="image/*"
              onChange={(e) => setAssetForm({ ...assetForm, file: e.target.files?.[0] || null })}
              className="w-full"
            />
            <button type="submit" className="w-full h-9 rounded-xl bg-indigo-600 text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer">
              <Upload className="size-3.5" /> Upload Asset
            </button>
          </form>
          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {assetList.map((a) => (
              <div key={a.id} className="bg-white border border-slate-200/90 rounded-2xl p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-slate-900">{a.name}</div>
                  <div className="text-[10px] uppercase text-slate-400 font-bold">{a.asset_type}</div>
                </div>
                <button
                  onClick={() => deleteAsset.mutate(a.id)}
                  className="p-2 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: ARCHIVE */}
      {activeTab === "archive" && (
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-2xs overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-[10px] font-black uppercase tracking-wider text-slate-400">
                <th className="py-3.5 px-5">Document Title</th>
                <th className="py-3.5 px-4">Template</th>
                <th className="py-3.5 px-4">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {genList.length === 0 ? (
                <tr>
                  <td colSpan={3} className="py-10 text-center text-slate-400">
                    No archived documents generated yet.
                  </td>
                </tr>
              ) : (
                genList.map((g) => (
                  <tr key={g.id}>
                    <td className="py-3.5 px-5 font-bold text-slate-900">{g.title}</td>
                    <td className="py-3.5 px-4 text-slate-500">{g.template_name || "—"}</td>
                    <td className="py-3.5 px-4 text-slate-500">{String(g.created_at || "").slice(0, 10)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Template Modal */}
      {showNewTpl && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-base font-black text-slate-900">Create Document Template</h2>
              <button onClick={() => setShowNewTpl(false)} className="p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
                <X className="size-4 text-slate-500" />
              </button>
            </div>
            <form onSubmit={handleCreateTemplate} className="space-y-3 mt-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Template Name *</label>
                <input
                  type="text"
                  required
                  value={newTplForm.name}
                  onChange={(e) => setNewTplForm({ ...newTplForm, name: e.target.value })}
                  placeholder="e.g. Modern Tax Invoice"
                  className="w-full h-10 px-3 rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Document Category</label>
                <select
                  value={newTplForm.category}
                  onChange={(e) => setNewTplForm({ ...newTplForm, category: e.target.value })}
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowNewTpl(false)} className="h-9 px-4 rounded-xl border border-slate-200 font-bold">
                  Cancel
                </button>
                <button type="submit" className="h-9 px-4 rounded-xl bg-indigo-600 text-white font-bold cursor-pointer">
                  Create Template
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
