import React, { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Sparkles, X, CheckCircle2, History } from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

const SEEN_VERSION_KEY = "fahari-seen-release-version";

export function useReleaseNotesData() {
  const hasToken = typeof window !== "undefined" && !!localStorage.getItem("fahari-token");
  return useQuery({
    queryKey: ["release-notes"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/release-notes/");
      return data;
    },
    enabled: hasToken,
    staleTime: 1000 * 60 * 10,
  });
}

export function ReleaseNotesModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [showAllHistory, setShowAllHistory] = useState(false);

  const { data: release } = useReleaseNotesData();

  useEffect(() => {
    const handler = () => {
      setShowAllHistory(true);
      setIsOpen(true);
    };
    window.addEventListener("fahari:open-release-notes", handler);
    return () => window.removeEventListener("fahari:open-release-notes", handler);
  }, []);

  useEffect(() => {
    if (!release?.version || !Array.isArray(release?.items) || release.items.length === 0) return;
    const seen = localStorage.getItem(SEEN_VERSION_KEY);
    if (seen !== release.version) {
      setShowAllHistory(false);
      setIsOpen(true);
    }
  }, [release]);

  const handleDismiss = () => {
    if (release?.version) {
      localStorage.setItem(SEEN_VERSION_KEY, release.version);
    }
    setIsOpen(false);
  };

  if (!isOpen || !release) return null;

  const versionsToShow = showAllHistory && Array.isArray(release.history) && release.history.length > 0
    ? release.history
    : [release];

  return (
    <div className="fixed inset-0 z-[120] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-3xl shadow-2xl w-full max-w-xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="px-6 py-5 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="size-10 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center shrink-0">
              {showAllHistory ? <History className="size-5 text-indigo-300" /> : <Sparkles className="size-5 text-indigo-300" />}
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                {showAllHistory ? "All Platform Updates" : `What's New • v${release.version}`}
              </span>
              <h2 className="text-base sm:text-lg font-black mt-1.5 leading-snug">
                {showAllHistory ? `Release History (Current: v${release.version})` : release.title}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
          {versionsToShow.map((ver: any) => (
            <div key={ver.version} className="space-y-3">
              {showAllHistory && (
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <span className="font-black text-slate-900 text-sm">v{ver.version} — {ver.title}</span>
                </div>
              )}
              {ver.summary && (
                <p className="text-slate-600 leading-relaxed bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 font-medium">
                  {ver.summary}
                </p>
              )}
              <div className="space-y-2">
                {(ver.items || []).map((item: any) => (
                  <div key={item.id} className="p-3.5 rounded-2xl border border-slate-200/80 bg-white flex items-start gap-3">
                    <span
                      className={cn(
                        "px-2 py-0.5 rounded-full text-[9px] font-black uppercase shrink-0 mt-0.5 border",
                        item.change_type === "new"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : item.change_type === "fixed"
                          ? "bg-rose-50 text-rose-700 border-rose-200"
                          : "bg-indigo-50 text-indigo-700 border-indigo-200"
                      )}
                    >
                      {item.change_type}
                    </span>
                    <div className="space-y-1">
                      <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                        {item.module}
                      </span>
                      <p className="text-slate-800 font-medium leading-relaxed">{item.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setShowAllHistory((v) => !v)}
            className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
          >
            {showAllHistory ? "Show Latest Only" : "View All Versions"}
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <CheckCircle2 className="size-4" /> Got it, Continue
          </button>
        </div>
      </div>
    </div>
  );
}
