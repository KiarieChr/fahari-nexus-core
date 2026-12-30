import { useEffect, useState, useMemo } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  ChevronRight,
  ChevronDown,
  Search,
  LogOut,
  Building2,
  Shield,
  Layers,
  Sparkles,
} from "lucide-react";
import { navSections, type NavSection } from "./nav-config";
import { useThemeStore } from "@/store/theme";
import { useCompany, useInventorySettings, useUserProfile } from "@/lib/api-hooks";
import { useReleaseNotesData } from "./ReleaseNotesModal";
import { WORKSPACES, getWorkspacePolicy, isServiceBusinessCompany, useWorkspaceStore, type WorkspaceId } from "@/lib/workspaces";
import { cn } from "@/lib/utils";

function parseChildSearch(search?: string): Record<string, string> | undefined {
  if (!search) return undefined;
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const obj: Record<string, string> = {};
  params.forEach((v, k) => {
    obj[k] = v;
  });
  return Object.keys(obj).length ? obj : undefined;
}

function isChildActive(
  child: { to: string; search?: string },
  pathname: string,
  searchStr: string
) {
  if (pathname !== child.to) return false;
  if (!child.search) return true;
  const expected = new URLSearchParams(child.search.startsWith("?") ? child.search.slice(1) : child.search);
  const actual = new URLSearchParams(searchStr.startsWith("?") ? searchStr.slice(1) : searchStr);
  if (child.to === "/settings" && !actual.get("tab")) {
    actual.set("tab", "account");
  }
  for (const [key, val] of expected.entries()) {
    if (actual.get(key) !== val) return false;
  }
  return true;
}

function isSectionActive(section: NavSection, pathname: string, searchStr: string) {
  if (section.to && (pathname === section.to || pathname === `${section.to}/`)) return true;
  if (section.children?.some((c) => isChildActive(c, pathname, searchStr) || (c.to !== "/settings" && pathname.startsWith(c.to)))) {
    return true;
  }
  if (section.to && section.to !== "/" && section.to !== "/my-workspace" && pathname.startsWith(section.to)) return true;
  return false;
}

export function AppSidebar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const searchStr = useRouterState({ select: (s) => s.location.searchStr || "" });
  const collapsed = useThemeStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useThemeStore((s) => s.toggleSidebar);
  const { data: company } = useCompany();
  const { data: settings } = useInventorySettings();
  const { data: profile } = useUserProfile();
  const { data: releaseInfo } = useReleaseNotesData();
  const selectedWorkspace = useWorkspaceStore((s) => s.selectedWorkspace);
  const setSelectedWorkspace = useWorkspaceStore((s) => s.setSelectedWorkspace);

  const [searchQuery, setSearchQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [wsMenuOpen, setWsMenuOpen] = useState(false);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    if (profile) {
      setUser(profile);
    } else {
      const savedUser = localStorage.getItem("fahari-user");
      if (savedUser) setUser(JSON.parse(savedUser));
    }
  }, [profile]);

  const activeProfile = profile || user;
  const policy = useMemo(
    () => getWorkspacePolicy(activeProfile, selectedWorkspace, company),
    [activeProfile, selectedWorkspace, company]
  );

  const filteredNav = useMemo(() => {
    const serviceMode = isServiceBusinessCompany(company);
    return navSections
      .filter((section) => {
        if (section.id === "overview") {
          const hasMyOverview =
            policy.activeIds.includes("my-workspace") &&
            (!policy.isUnrestricted || selectedWorkspace === "my-workspace");
          if (hasMyOverview) return false;
        }
        if (section.id.startsWith("my-")) {
          const inMyWorkspace = policy.activeIds.includes("my-workspace");
          if (!inMyWorkspace && !policy.isUnrestricted) return false;
          if (policy.isUnrestricted && selectedWorkspace !== "my-workspace") return false;
          if ((section.id === "my-attendance" || section.id === "my-leave") && !company?.enable_hr_module) return false;
          if (section.id === "my-projects" && !company?.enable_project_management) return false;
          if (
            (section.id === "my-tasks" || section.id === "my-facilitations") &&
            !company?.enable_teams_dispatch &&
            !company?.enable_project_management
          ) {
            return false;
          }
          return true;
        }
        if (section.id === "pos") return company?.enable_retail_mode || company?.enable_wholesale_mode;
        if (section.id === "inventory") {
          return true;
        }
        if (section.id === "restaurant-pro") return company?.enable_restaurant_mode;
        if (section.id === "bar-pro") return company?.enable_bar_mode;
        if (section.id === "hr") return company?.enable_hr_module;
        if (section.id === "accommodation") return company?.enable_accommodation_module;
        if (section.id === "field-service") {
          return Boolean(company?.enable_teams_dispatch);
        }
        if (section.id === "consultations") {
          return Boolean(company?.enable_consultation_mode || company?.business_profile === "consultation");
        }
        if (section.id === "projects") {
          return Boolean(company?.enable_project_management);
        }
        if (section.id === "infrastructure") {
          return Boolean(company?.enable_smart_infrastructure);
        }
        return true;
      })
      .filter((section) => {
        if (policy.isUnrestricted) return true;
        return policy.allowedSections.has(section.id);
      })
      .map((section) => {
        let nextLabel = section.label;
        let nextChildren = section.children;
        if (serviceMode) {
          if (section.id === "sales") nextLabel = "Client Sales & Orders";
          if (section.id === "inventory") nextLabel = "Equipment & Services";
          if (section.id === "customers") nextLabel = "Clients & Customers";
        }
        if (nextChildren && !policy.isUnrestricted) {
          const allow = policy.childAllowlist[section.id];
          if (allow && allow !== "*") {
            nextChildren = nextChildren.filter((c) => {
              const keyMatch = c.id ? allow.has(c.id) : false;
              const pathMatch = allow.has(c.to);
              // Keep Profile & Preferences for all users when settings is restricted to "/settings"
              if (section.id === "settings" && c.to === "/settings") {
                return c.search === "?tab=account" || !c.search;
              }
              return keyMatch || pathMatch;
            });
          }
        }
        if (section.id === "sales") {
          if (!activeProfile?.is_superuser) {
            nextChildren = nextChildren?.filter((child) => child.to !== "/sales/settings");
          }
          if (serviceMode) {
            // Hide retail POS receipt ledger in pure service mode while keeping leads, quotations, LPOs, invoices, services, M-Pesa & summaries
            nextChildren = nextChildren?.filter((child) => child.to !== "/sales");
          }
        }
        if (section.id === "settings") {
          if (!activeProfile?.is_superuser) {
            nextChildren = nextChildren?.filter(
              (child) => child.to === "/settings" && (child.search === "?tab=account" || !child.search)
            );
          }
        }
        if (section.id === "inventory") {
          if (!activeProfile?.is_superuser) {
            nextChildren = nextChildren?.filter((child) => child.to !== "/inventory/settings");
          }
          const hasPhysicalStock = Boolean(
            company?.enable_retail_mode ||
              company?.enable_wholesale_mode ||
              company?.enable_restaurant_mode ||
              company?.enable_bar_mode
          );
          const isServiceOnly =
            Boolean(company?.enable_consultation_mode || company?.business_profile === "consultation") &&
            !hasPhysicalStock;
          if (isServiceOnly || serviceMode) {
            nextChildren = nextChildren?.filter(
              (child) =>
                !["/inventory/batches", "/inventory/transfers", "/inventory/recipes"].includes(child.to)
            );
          } else if (!company?.enable_restaurant_mode && !company?.enable_bar_mode) {
            nextChildren = nextChildren?.filter((child) => child.id !== "recipes");
          }
        }
        if (section.id === "purchases" && (settings?.enable_simple_stockin ?? true)) {
          nextChildren = nextChildren?.filter(
            (child) => !["rfq", "grn", "inspection"].includes(child.id || "")
          );
        }
        return nextChildren === section.children && nextLabel === section.label
          ? section
          : { ...section, label: nextLabel, children: nextChildren };
      })
      .filter((section) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        const matchesSection = section.label.toLowerCase().includes(q);
        const matchesChildren = section.children?.some((c) => c.label.toLowerCase().includes(q));
        return matchesSection || matchesChildren;
      });
  }, [company, settings, searchQuery, policy]);

  useEffect(() => {
    const active = filteredNav.find((s) => s.children && isSectionActive(s, pathname, searchStr));
    if (active) setOpenId(active.id);
  }, [pathname, searchStr, filteredNav]);

  const handleLogout = () => {
    localStorage.removeItem("fahari-token");
    localStorage.removeItem("fahari-user");
    window.location.href = "/login";
  };

  return (
    <aside
      className={cn(
        "shrink-0 sticky top-0 h-dvh flex flex-col bg-[#0b132b] text-slate-200 border-r border-slate-800/80 transition-all duration-300 ease-in-out z-40 select-none",
        collapsed ? "w-[76px]" : "w-64"
      )}
    >
      {/* Brand Header */}
      <div className="h-16 px-4 border-b border-white/10 flex items-center gap-3">
        <div className="size-10 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center text-white shadow-lg shadow-indigo-600/30 shrink-0">
          <Layers className="size-5" />
        </div>
        {!collapsed && (
          <div className="min-w-0 flex-1">
            <h1 className="text-sm font-black text-white tracking-wider uppercase truncate">
              Fahari Nexus
            </h1>
            <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest truncate">
              Enterprise ERP {releaseInfo?.version ? `• v${releaseInfo.version}` : ""}
            </p>
          </div>
        )}
      </div>

      {!collapsed && (
        <div className="p-3 space-y-2.5 border-b border-white/5">
          {/* Workspace Pill & Multi-Role Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                if (policy.assignedWorkspaces.length > 1) {
                  setWsMenuOpen((v) => !v);
                }
              }}
              className={cn(
                "w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white font-medium transition-colors",
                policy.assignedWorkspaces.length > 1 && "hover:bg-white/[0.08] cursor-pointer"
              )}
            >
              <div className="flex items-center gap-2 truncate">
                <Shield className="size-3.5 text-indigo-400 shrink-0" />
                <span className="truncate">
                  {selectedWorkspace !== "merged" && policy.assignedWorkspaces.includes(selectedWorkspace)
                    ? WORKSPACES[selectedWorkspace].label
                    : policy.assignedWorkspaces.length > 1
                    ? `Combined (${policy.assignedWorkspaces.length} Roles)`
                    : WORKSPACES[policy.assignedWorkspaces[0]]?.label || "Workspace"}
                </span>
              </div>
              {policy.assignedWorkspaces.length > 1 && (
                <ChevronDown className={cn("size-3 text-slate-400 transition-transform", wsMenuOpen && "rotate-180")} />
              )}
            </button>

            {wsMenuOpen && policy.assignedWorkspaces.length > 1 && (
              <div className="absolute left-0 right-0 mt-1.5 rounded-xl bg-white text-slate-900 shadow-2xl border border-slate-200 p-1.5 z-50 space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedWorkspace("merged");
                    setWsMenuOpen(false);
                  }}
                  className={cn(
                    "w-full text-left px-2.5 py-2 rounded-lg text-xs font-bold flex items-center justify-between cursor-pointer",
                    selectedWorkspace === "merged"
                      ? "bg-indigo-50 text-indigo-700"
                      : "text-slate-700 hover:bg-slate-100"
                  )}
                >
                  <span>Combined Workspace</span>
                  <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700">
                    All ({policy.assignedWorkspaces.length})
                  </span>
                </button>
                <div className="border-t border-slate-100 my-1" />
                {policy.assignedWorkspaces.map((wsId: WorkspaceId) => {
                  const def = WORKSPACES[wsId];
                  const activeWs = selectedWorkspace === wsId;
                  return (
                    <button
                      key={wsId}
                      type="button"
                      onClick={() => {
                        setSelectedWorkspace(wsId);
                        setWsMenuOpen(false);
                      }}
                      className={cn(
                        "w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-between cursor-pointer",
                        activeWs ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100"
                      )}
                    >
                      <span className="truncate">{def.label}</span>
                      {activeWs && <span className="size-1.5 rounded-full bg-emerald-400" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quick Menu Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search menu..."
              className="w-full h-8 rounded-lg bg-white/[0.03] border border-white/10 pl-8 pr-3 text-xs text-slate-200 placeholder:text-slate-500 outline-none focus:bg-white/[0.08] focus:border-indigo-400/50 transition-all"
            />
          </div>
        </div>
      )}

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-1 custom-scrollbar">
        {filteredNav.map((section) => {
          const Icon = section.icon;
          const active = isSectionActive(section, pathname, searchStr);
          const hasChildren = !!section.children?.length;
          const isOpen = openId === section.id;

          if (hasChildren) {
            return (
              <div key={section.id} className="space-y-1">
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : section.id)}
                  className={cn(
                    "w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all",
                    active
                      ? "bg-indigo-600/20 text-white border-l-2 border-indigo-400 font-bold"
                      : "text-slate-400 hover:text-white hover:bg-white/[0.05]"
                  )}
                >
                  <div className="flex items-center gap-3 truncate">
                    <Icon className={cn("size-4 shrink-0", active ? "text-indigo-400" : "text-slate-400")} />
                    {!collapsed && <span className="truncate">{section.label}</span>}
                  </div>
                  {!collapsed && (
                    <ChevronRight
                      className={cn("size-3.5 text-slate-500 transition-transform", isOpen && "rotate-90")}
                    />
                  )}
                </button>

                {!collapsed && isOpen && (
                  <div className="pl-9 pr-2 py-1 space-y-1">
                    {section.children?.map((child) => {
                      const childActive = isChildActive(child, pathname, searchStr);
                      const searchObj = parseChildSearch(child.search);
                      return (
                        <Link
                          key={`${child.to}${child.search || ""}`}
                          to={child.to as any}
                          search={searchObj as any}
                          className={cn(
                            "block px-2.5 py-1.5 rounded-lg text-xs transition-all",
                            childActive
                              ? "text-white font-bold bg-indigo-500/20 border-l-2 border-indigo-400"
                              : "text-slate-400 hover:text-white hover:bg-white/[0.04]"
                          )}
                        >
                          {child.label}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          }

          return (
            <Link
              key={section.id}
              to={section.to || "/"}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all",
                active
                  ? "bg-indigo-600/25 text-white border-l-2 border-indigo-400 font-bold shadow-xs"
                  : "text-slate-400 hover:text-white hover:bg-white/[0.05]"
              )}
            >
              <Icon className={cn("size-4 shrink-0", active ? "text-indigo-400" : "text-slate-400")} />
              {!collapsed && <span className="truncate">{section.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Bottom Dock: User info & Red Logout Button */}
      <div className="p-3 border-t border-white/10 space-y-2">
        {!collapsed && user && (
          <div className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl bg-white/[0.03]">
            <div className="size-8 rounded-xl bg-indigo-600/30 text-indigo-300 font-bold text-xs flex items-center justify-center shrink-0">
              {user.username ? user.username.substring(0, 2).toUpperCase() : "AD"}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-white truncate">{user.username || "Administrator"}</p>
              <p className="text-[10px] text-slate-400 truncate">{company?.name || "Active Tenant"}</p>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 transition-all cursor-pointer"
        >
          <LogOut className="size-4" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
}
