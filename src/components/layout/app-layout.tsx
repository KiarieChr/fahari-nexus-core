import type { ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { ShieldAlert } from "lucide-react";
import { AppSidebar } from "./sidebar";
import { Topbar } from "./topbar";
import { ReleaseNotesModal } from "./ReleaseNotesModal";
import { useCompany, useUserProfile } from "@/lib/api-hooks";
import { WORKSPACES, getWorkspacePolicy, isRouteAllowedForPolicy, useWorkspaceStore } from "@/lib/workspaces";

export function AppLayout({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const isAuthPage = ["/login", "/register"].includes(pathname);
  const isQuotePortal = pathname.startsWith("/quote/");
  const { data: profile } = useUserProfile();
  const { data: company } = useCompany();
  const selectedWorkspace = useWorkspaceStore((s) => s.selectedWorkspace);

  if (isAuthPage || isQuotePortal) {
    return <main className="min-h-dvh flex flex-col">{children}</main>;
  }

  const policy = getWorkspacePolicy(profile, selectedWorkspace, company);
  const allowed = !profile || isRouteAllowedForPolicy(pathname, policy);
  const fallbackRoute = WORKSPACES[policy.assignedWorkspaces[0]]?.defaultRoute || "/";

  return (
    <div className="min-h-dvh flex bg-background text-foreground">
      <ReleaseNotesModal />
      <AppSidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar />
        <main className="flex-1 overflow-y-auto">
          {allowed ? (
            children
          ) : (
            <div className="min-h-[70vh] bg-[#f1f5f9] flex items-center justify-center p-6">
              <div className="bg-white border border-slate-200 rounded-3xl p-8 max-w-md w-full text-center shadow-2xs space-y-4">
                <div className="size-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
                  <ShieldAlert className="size-6" />
                </div>
                <div>
                  <h2 className="text-lg font-black text-slate-900">Workspace Access Restricted</h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Your current role workspace does not include access to <span className="font-mono font-bold">{pathname}</span>.
                  </p>
                </div>
                <div className="flex items-center justify-center gap-2 pt-2">
                  <Link
                    to={fallbackRoute as any}
                    className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition-colors"
                  >
                    Go to My Workspace
                  </Link>
                  <Link
                    to="/"
                    className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold hover:bg-slate-200 transition-colors"
                  >
                    Overview
                  </Link>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
