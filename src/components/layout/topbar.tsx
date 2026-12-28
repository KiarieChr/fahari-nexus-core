import { useEffect, useState, useRef } from "react";
import { Link } from "@tanstack/react-router";
import {
  Bell,
  Search,
  PanelLeft,
  Sun,
  Moon,
  LayoutPanelLeft,
  Zap,
  ShieldAlert,
  AlertTriangle,
  MapPin,
  Clock,
  Sparkles,
  ChevronDown,
  User,
  Settings,
  LogOut,
  UserCheck,
  Download,
  WifiOff,
} from "lucide-react";
import { usePwaInstall } from "@/lib/use-pwa-install";
import { useThemeStore, type ThemeMode } from "@/store/theme";
import { useBranchStore } from "@/store/branch";
import { Button } from "@/components/ui/button";
import { cn, playAlertSound } from "@/lib/utils";
import {
  useBatchAnalytics,
  useBranches,
  useCompany,
  useUserProfile,
  useInventorySettings,
} from "@/lib/api-hooks";
import { getWorkspacePolicy, useWorkspaceStore } from "@/lib/workspaces";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";

const modes: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "compact", label: "Compact", icon: LayoutPanelLeft },
];

export function Topbar() {
  const toggleSidebar = useThemeStore((s) => s.toggleSidebar);
  const mode = useThemeStore((s) => s.mode);
  const setMode = useThemeStore((s) => s.setMode);

  const { data: analytics } = useBatchAnalytics();
  const [hasPlayedSound, setHasPlayedSound] = useState(false);
  const { data: branchesData } = useBranches();
  const { data: company } = useCompany();
  const { data: profile } = useUserProfile();
  const { data: settings } = useInventorySettings();
  const { canInstall, isOnline, promptInstall } = usePwaInstall();
  const selectedWorkspace = useWorkspaceStore((s) => s.selectedWorkspace);
  const policy = getWorkspacePolicy(profile, selectedWorkspace);
  const showInventoryAlerts = policy.receivesInventoryAlerts;
  const branches = branchesData?.results || (Array.isArray(branchesData) ? branchesData : []);

  const userRole = (profile as any)?.role || (profile as any)?.groups?.[0]?.name || "Staff Member";
  const firstName = (profile as any)?.first_name || (profile as any)?.username || "Account";
  const initials = firstName ? firstName.substring(0, 2).toUpperCase() : "AC";

  const handleSwitchCompany = (companyId: number, companyName: string) => {
    localStorage.setItem("fahari-company-id", String(companyId));
    toast.success(`Switched tenant context to ${companyName}`);
    window.location.reload();
  };

  const selectedBranch = useBranchStore((s) => s.selectedBranch);
  const setSelectedBranch = useBranchStore((s) => s.setSelectedBranch);

  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (profile && profile.can_switch_branches === false) {
      if (profile.primary_branch_id && selectedBranch !== profile.primary_branch_id.toString()) {
        setSelectedBranch(profile.primary_branch_id.toString());
      }
    }
  }, [profile, selectedBranch, setSelectedBranch]);

  useEffect(() => {
    if (showInventoryAlerts && analytics?.summary?.total_alerts > 0 && !hasPlayedSound) {
      const soundType = settings?.alert_sound || "chime";
      playAlertSound(soundType);
      setHasPlayedSound(true);
    }
  }, [showInventoryAlerts, analytics, hasPlayedSound, settings]);

  return (
    <header className="h-16 shrink-0 border-b border-slate-200/90 bg-white/95 backdrop-blur-md sticky top-0 z-30 flex items-center px-4 md:px-6 gap-3 sm:gap-4 shadow-2xs">
      <Button
        variant="ghost"
        size="icon"
        onClick={toggleSidebar}
        className="text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl"
        aria-label="Toggle sidebar"
      >
        <PanelLeft className="size-4" />
      </Button>

      {/* Dynamic Tenant Badge & Switcher (Super Admin Only) */}
      {profile?.is_superuser && (
        <div className="flex items-center gap-2 pr-2">
          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/90 shadow-2xs hover:bg-slate-100 transition-colors cursor-pointer outline-none">
              <div className="size-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              <div className="flex flex-col text-left min-w-0">
                <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 leading-tight">
                  Active Tenant
                </span>
                <span className="text-xs font-black text-slate-900 leading-tight truncate max-w-[130px] sm:max-w-[180px]">
                  {company?.name || "Landmark Stores"}
                </span>
              </div>
              <ChevronDown className="size-3 text-slate-400 ml-1 shrink-0" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56 p-1.5 rounded-2xl bg-white text-slate-900 shadow-2xl border border-slate-200 font-sans">
              <div className="px-3 py-2 border-b border-slate-100 mb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Switch Active Company
                </span>
              </div>
              <DropdownMenuItem
                onClick={() => handleSwitchCompany(1, "Landmark Stores")}
                className="text-xs font-bold text-slate-800 p-2.5 rounded-xl cursor-pointer flex items-center justify-between focus:bg-slate-100 focus:text-slate-900 hover:bg-slate-100"
              >
                <span>Landmark Stores</span>
                {(company?.id === 1 || !company?.id) && <span className="size-1.5 rounded-full bg-emerald-500" />}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => handleSwitchCompany(2, "Royal Software Solutions")}
                className="text-xs font-bold text-slate-800 p-2.5 rounded-xl cursor-pointer flex items-center justify-between focus:bg-slate-100 focus:text-slate-900 hover:bg-slate-100"
              >
                <span>Royal Software Solutions</span>
                {company?.id === 2 && <span className="size-1.5 rounded-full bg-emerald-500" />}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}

      {/* Pill Search Bar */}
      <div className="hidden md:flex items-center gap-2 flex-1 max-w-md">
        <div className="relative w-full group">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400 group-focus-within:text-indigo-600 transition-colors" />
          <input
            type="text"
            placeholder="Search modules, actions..."
            className="w-full h-10 rounded-full bg-slate-100/80 border border-slate-200/80 pl-10 pr-12 text-xs font-medium text-slate-800 outline-none transition-all placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10"
          />
          <kbd className="hidden md:inline-flex absolute right-3 top-1/2 -translate-y-1/2 h-5 items-center gap-0.5 rounded-full border border-slate-200 bg-white px-2 font-sans text-[10px] font-semibold text-slate-400 shadow-2xs">
            ⌘K
          </kbd>
        </div>
      </div>

      <div className="flex-1 md:hidden" />

      {/* Live Status Pill */}
      <div className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        Live
      </div>

      {/* Branch Selector Pill */}
      <div className="hidden sm:flex items-center">
        <div className="relative">
          <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-indigo-600 pointer-events-none" />
          <select
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            disabled={profile && profile.can_switch_branches === false}
            className={cn(
              "h-9 rounded-full bg-slate-100/90 border border-slate-200 pl-8 pr-7 text-xs font-semibold text-slate-700 outline-none transition-all focus:bg-white focus:border-indigo-500 appearance-none cursor-pointer",
              profile && profile.can_switch_branches === false && "opacity-50 cursor-not-allowed"
            )}
          >
            <option value="all">All Branches</option>
            {branches.map((b: any) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 size-3 text-slate-400 pointer-events-none" />
        </div>
      </div>

      {/* Live Clock & Date */}
      <div className="hidden xl:flex items-center gap-1.5 px-3 h-9 rounded-full border border-slate-200 bg-slate-50 text-slate-600 text-xs font-medium">
        <Clock className="size-3.5 text-slate-400" />
        {currentTime.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })},{" "}
        {currentTime.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
      </div>

      {/* Offline Indicator & PWA Install App Button */}
      {!isOnline && (
        <span className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-bold">
          <WifiOff className="size-3.5" />
          <span className="hidden sm:inline">Offline</span>
        </span>
      )}
      {canInstall && (
        <button
          type="button"
          onClick={async () => {
            const ok = await promptInstall();
            if (ok) toast.success("Fahari Nexus installed!");
          }}
          className="inline-flex items-center gap-1.5 px-3 h-8 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold shadow-2xs transition-colors cursor-pointer"
          title="Install Fahari Nexus as an app"
        >
          <Download className="size-3.5" />
          <span className="hidden sm:inline">Install App</span>
        </button>
      )}

      {/* Theme Switcher */}
      <div className="flex items-center rounded-full border border-slate-200 bg-slate-100/80 p-0.5">
        {modes.map((m) => {
          const Icon = m.icon;
          const active = mode === m.id;
          return (
            <button
              key={m.id}
              onClick={() => setMode(m.id)}
              className={cn(
                "size-7 rounded-full flex items-center justify-center text-xs transition-all",
                active
                  ? "bg-white text-indigo-600 shadow-2xs font-semibold"
                  : "text-slate-500 hover:text-slate-800"
              )}
              title={m.label}
            >
              <Icon className="size-3.5" />
            </button>
          );
        })}
      </div>

      {/* Alerts Bell Dropdown (Inventory & Admin Roles) */}
      {showInventoryAlerts && (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="relative size-9 rounded-full text-slate-600 hover:bg-slate-100"
          >
            <Bell className="size-4" />
            {analytics?.summary?.total_alerts > 0 && (
              <span className="absolute top-2 right-2 size-2 rounded-full bg-rose-500 ring-2 ring-white animate-pulse" />
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-80 p-0 overflow-hidden rounded-2xl shadow-xl border-slate-200">
          <div className="p-3.5 bg-slate-900 text-white flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">Live Alerts</h4>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/20">
              {analytics?.summary?.total_alerts || 0} active
            </span>
          </div>
          <ScrollArea className="h-[260px]">
            <div className="divide-y divide-slate-100">
              {analytics?.alerts?.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400">All systems normal</div>
              ) : (
                analytics?.alerts?.map((alert: any, i: number) => (
                  <DropdownMenuItem key={i} className="p-3.5 flex gap-3 focus:bg-slate-50 cursor-pointer">
                    <div
                      className={cn(
                        "size-8 rounded-xl flex items-center justify-center shrink-0",
                        alert.type === "expired" ? "bg-rose-50 text-rose-600" : "bg-amber-50 text-amber-600"
                      )}
                    >
                      {alert.type === "expired" ? <ShieldAlert className="size-4" /> : <AlertTriangle className="size-4" />}
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-800 leading-snug">{alert.message}</p>
                      <span className="text-[10px] text-slate-400 uppercase tracking-wide">{alert.product}</span>
                    </div>
                  </DropdownMenuItem>
                ))
              )}
            </div>
          </ScrollArea>
          <div className="p-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] font-bold">
            <Link to="/inventory/batches" className="text-indigo-600 hover:underline">
              View Expiring Batches
            </Link>
            <Link to="/inventory/products" className="text-slate-600 hover:underline">
              Low Stock Items
            </Link>
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
      )}

      {/* User Avatar & Profile Dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label="Open user menu"
          title={`${firstName} — ${userRole}`}
          className="relative flex items-center justify-center rounded-full p-0.5 outline-none group cursor-pointer select-none ring-2 ring-slate-200/80 hover:ring-indigo-500/60 transition-all"
        >
          <div className="size-9 rounded-full bg-gradient-to-br from-indigo-600 to-indigo-800 grid place-items-center text-white text-xs font-bold shadow-sm group-hover:scale-105 transition-transform uppercase">
            {initials}
          </div>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          sideOffset={8}
          className="w-68 rounded-2xl bg-white text-slate-900 shadow-2xl border border-slate-200 p-2 font-sans z-50"
        >
          <div className="p-3 bg-slate-50 rounded-xl mb-1.5 border border-slate-200/80">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-full bg-indigo-600 grid place-items-center text-white text-xs font-bold shadow-xs uppercase shrink-0">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-slate-900 truncate">
                  {firstName} {(profile as any)?.last_name || ""}
                </p>
                <p className="text-[11px] text-slate-500 truncate font-medium">
                  {(profile as any)?.email || "user@faharinexus.com"}
                </p>
                <span className="mt-1 inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-indigo-100 text-indigo-700">
                  {userRole}
                </span>
              </div>
            </div>
          </div>

          <DropdownMenuItem asChild className="focus:bg-slate-100 focus:text-slate-900">
            <Link
              to="/settings"
              search={{ tab: "account" }}
              className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 rounded-xl cursor-pointer"
            >
              <User className="size-4 text-indigo-600" />
              <span>Profile &amp; Preferences</span>
            </Link>
          </DropdownMenuItem>

          <DropdownMenuItem asChild className="focus:bg-slate-100 focus:text-slate-900">
            <Link
              to="/settings/users"
              className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 rounded-xl cursor-pointer"
            >
              <UserCheck className="size-4 text-emerald-600" />
              <span>Team &amp; Access Control</span>
            </Link>
          </DropdownMenuItem>

          <DropdownMenuItem asChild className="focus:bg-slate-100 focus:text-slate-900">
            <Link
              to="/settings"
              className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 rounded-xl cursor-pointer"
            >
              <Settings className="size-4 text-slate-500" />
              <span>System Settings</span>
            </Link>
          </DropdownMenuItem>

          <DropdownMenuItem
            onClick={() => window.dispatchEvent(new CustomEvent("fahari:open-release-notes"))}
            className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-indigo-700 focus:bg-indigo-50 hover:bg-indigo-50 rounded-xl cursor-pointer"
          >
            <Sparkles className="size-4 text-indigo-600" />
            <span>Release Notes &amp; Updates</span>
          </DropdownMenuItem>

          <div className="h-px bg-slate-200/80 my-1.5" />

          <DropdownMenuItem
            onClick={() => {
              localStorage.removeItem("fahari-token");
              localStorage.removeItem("fahari-user");
              localStorage.removeItem("fahari-company-id");
              window.location.href = "/login";
            }}
            className="flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-rose-600 focus:bg-rose-50 focus:text-rose-700 hover:bg-rose-50 hover:text-rose-700 rounded-xl cursor-pointer"
          >
            <LogOut className="size-4" />
            <span>Sign Out</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
