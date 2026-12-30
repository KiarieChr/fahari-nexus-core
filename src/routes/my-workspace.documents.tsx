import React from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { FolderOpen, FileDown } from "lucide-react";
import { useMyProjectsList } from "@/lib/api-my-workspace";
import { api } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/my-workspace/documents")({
  head: () => ({ meta: [{ title: "My Documents — My Workspace" }] }),
  component: MyDocumentsPage,
});

function MyDocumentsPage() {
  const { data: myProjects = [], isLoading: loadingProjects } = useMyProjectsList();
  const clientIds = Array.from(
    new Set((myProjects as any[]).map((p) => p.client).filter(Boolean))
  );

  const { data: clientDocs = [], isLoading: loadingDocs } = useQuery({
    queryKey: ["my-workspace", "documents", clientIds.join(",")],
    queryFn: async () => {
      if (clientIds.length === 0) return [];
      const { data } = await api.get("/api/v1/clients_management/documents/");
      const all = Array.isArray(data) ? data : data?.results || [];
      return all.filter((d: any) => clientIds.includes(d.client));
    },
    enabled: clientIds.length > 0,
  });

  return (
    <div className="p-4 sm:p-6 md:p-8 bg-[#f1f5f9] min-h-screen font-sans">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-6 shadow-2xs">
          <span className="text-[10px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-100 inline-flex items-center gap-1.5">
            <FolderOpen className="size-3.5" /> My Workspace
          </span>
          <h1 className="text-2xl font-black text-slate-900 mt-2">My Project Documents</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Technical drawings, site specifications, and documents belonging to your assigned projects.
          </p>
        </div>

        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-3 text-xs">
          {loadingProjects || loadingDocs ? (
            <Skeleton className="h-24 w-full rounded-xl" />
          ) : (clientDocs as any[]).length === 0 ? (
            <div className="py-10 text-center text-slate-400">
              No project documents are linked to your assigned projects yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {(clientDocs as any[]).map((doc: any) => (
                <div key={doc.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-slate-900">{doc.title || doc.document_type || "Project Document"}</div>
                    <div className="text-[11px] text-slate-500">{doc.description || doc.document_type}</div>
                  </div>
                  {doc.file && (
                    <a
                      href={doc.file}
                      target="_blank"
                      rel="noreferrer"
                      className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold inline-flex items-center gap-1"
                    >
                      <FileDown className="size-3.5" /> Open
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
