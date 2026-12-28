import React, { useState, useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  User,
  Building2,
  Settings2,
  ShieldCheck,
  Bell,
  Save,
  Loader2,
  CheckCircle2,
  XCircle,
  Globe,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  FolderKanban,
  Utensils,
  Wine,
  Users,
  Zap,
  AlertCircle,
  Coins,
  History,
  TrendingUp,
  ExternalLink,
  Table as TableIcon,
  Sliders,
  Printer,
  Volume2,
  Monitor,
  Sparkles,
  BedDouble,
  Shield,
  KeyRound,
  Lock,
  Layers,
  ArrowRight,
} from "lucide-react";
import {
  useUserProfile,
  useUpdateProfile,
  useCompany,
  useUpdateCompany,
  useInventorySettings,
  useUpdateInventorySettings,
  useHRSettings,
  useUpdateHRSettings,
} from "@/lib/api-hooks";
import { useThemeStore } from "@/store/theme";
import { getWorkspacePolicy, useWorkspaceStore } from "@/lib/workspaces";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/settings")({
  validateSearch: (search: Record<string, unknown>): { tab?: string } => ({
    tab: (search.tab as string) || "account",
  }),
  head: () => ({
    meta: [
      { title: "Configuration & Preferences — Fahari Nexus" },
      {
        name: "description",
        content: "Manage personal workstation preferences, business operational settings, and module activations.",
      },
    ],
  }),
  component: SettingsPage,
});

type TabType = "account" | "business" | "pos" | "hr" | "crm" | "access";

const TABS: { id: TabType; label: string; icon: React.ComponentType<{ className?: string }>; description: string }[] = [
  { id: "account", label: "My Profile & Preferences", icon: User, description: "Personal identity, hardware & workstation setup" },
  { id: "business", label: "Business Organization", icon: Building2, description: "Company branding, legal name & KRA Tax PIN" },
  { id: "pos", label: "Operations & POS Policies", icon: Settings2, description: "Restaurant, Bar, Lodges & cashier safeguards" },
  { id: "hr", label: "HR & Payroll Setup", icon: Coins, description: "Shifts, payroll cycle, NSSF & NHIF compliance" },
  { id: "crm", label: "Loyalty & Rewards", icon: Sparkles, description: "Customer reward points & redemption rules" },
  { id: "access", label: "Team & Access Control", icon: ShieldCheck, description: "Staff directory & role permissions matrix" },
];

function SettingsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const [activeTab, setActiveTab] = useState<TabType>(() => {
    return (search.tab as TabType) || "account";
  });

  useEffect(() => {
    if (search.tab && TABS.some((t) => t.id === search.tab)) {
      setActiveTab(search.tab as TabType);
    }
  }, [search.tab]);

  const handleTabChange = (tabId: TabType) => {
    setActiveTab(tabId);
    navigate({ search: { tab: tabId }, replace: true });
  };

  const { data: profile, isLoading: loadingProfile } = useUserProfile();
  const { data: company, isLoading: loadingCompany } = useCompany();
  const selectedWorkspace = useWorkspaceStore((s) => s.selectedWorkspace);
  const policy = getWorkspacePolicy(profile, selectedWorkspace);
  const perms: string[] = Array.isArray((profile as any)?.permissions) ? (profile as any).permissions : [];
  const canManageSystem = Boolean(profile?.is_superuser) || policy.isUnrestricted || perms.includes("utility.change_company");
  const visibleTabs = TABS.filter((t) => t.id === "account" || canManageSystem);

  useEffect(() => {
    if (!canManageSystem && activeTab !== "account") {
      setActiveTab("account");
    }
  }, [canManageSystem, activeTab]);
  const updateProfile = useUpdateProfile();
  const updateCompany = useUpdateCompany();

  const { data: invSettings, isLoading: loadingInvSettings } = useInventorySettings();
  const updateInvSettings = useUpdateInventorySettings();

  const { data: hrSettings, isLoading: loadingHRSettings } = useHRSettings();
  const updateHRSettings = useUpdateHRSettings();

  const currentThemeMode = useThemeStore((s) => s.mode);
  const setThemeMode = useThemeStore((s) => s.setMode);

  // Local Form States
  const [profileForm, setProfileForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    bio: "",
    enable_2fa: false,
    two_factor_method: "none",
  });

  const [companyForm, setCompanyForm] = useState({
    name: "",
    email: "",
    phone_number: "",
    primary_address: "",
    city: "",
    country: "",
    tax_id: "",
    slogan: "",
    enable_retail_mode: true,
    enable_wholesale_mode: false,
    enable_restaurant_mode: false,
    enable_bar_mode: false,
    enable_hr_module: false,
    enable_accommodation_module: false,
    enable_consultation_mode: false,
    enable_project_management: false,
    tax_inclusive_pricing: false,
    require_manager_to_clear_cart: false,
    manager_pin: "0000",
    link_cash_register: false,
  });

  const [invForm, setInvForm] = useState({
    enable_loyalty_program: false,
    loyalty_points_per_unit: 100,
    loyalty_point_value: 1,
    min_points_to_redeem: 10,
  });

  const [hrForm, setHrForm] = useState({
    enable_leave_management: false,
    enable_shift_management: false,
    enable_payroll_management: false,
    enable_attendance_tracking: false,
    payroll_cycle: "monthly",
    kra_pin: "",
    nssf_code: "",
    nhif_code: "",
  });

  // Workstation / Local Preferences State
  const [workstationPrefs, setWorkstationPrefs] = useState({
    landingTerminal: localStorage.getItem("fahari-default-landing") || "/pos",
    scanAudio: localStorage.getItem("fahari-scan-sound") || "chime",
    receiptPrintPolicy: localStorage.getItem("fahari-receipt-print-policy") || "auto",
    cashDrawerPulse: localStorage.getItem("fahari-cash-drawer-pulse") === "true",
    tableDensity: localStorage.getItem("fahari-table-density") || "comfortable",
  });

  useEffect(() => {
    if (profile) {
      setProfileForm({
        first_name: profile.user?.first_name || "",
        last_name: profile.user?.last_name || "",
        email: profile.user?.email || "",
        phone: profile.phone || "",
        bio: profile.bio || "",
        enable_2fa: profile.enable_2fa || false,
        two_factor_method: profile.two_factor_method || "none",
      });
    }
  }, [profile]);

  useEffect(() => {
    if (company) {
      setCompanyForm({
        name: company.name || "",
        email: company.email || "",
        phone_number: company.phone_number || "",
        primary_address: company.primary_address || "",
        city: company.city || "",
        country: company.country || "",
        tax_id: company.tax_id || "",
        slogan: company.slogan || "",
        enable_retail_mode: company.enable_retail_mode ?? true,
        enable_wholesale_mode: company.enable_wholesale_mode || false,
        enable_restaurant_mode: company.enable_restaurant_mode || false,
        enable_bar_mode: company.enable_bar_mode || false,
        enable_hr_module: company.enable_hr_module || false,
        enable_accommodation_module: company.enable_accommodation_module || false,
        enable_consultation_mode: company.enable_consultation_mode || false,
        enable_project_management: company.enable_project_management || false,
        tax_inclusive_pricing: company.tax_inclusive_pricing || false,
        require_manager_to_clear_cart: company.require_manager_to_clear_cart || false,
        manager_pin: company.manager_pin || "0000",
        link_cash_register: company.link_cash_register || false,
      });
    }
  }, [company]);

  useEffect(() => {
    if (invSettings) {
      setInvForm({
        enable_loyalty_program: invSettings.enable_loyalty_program || false,
        loyalty_points_per_unit: invSettings.loyalty_points_per_unit || 100,
        loyalty_point_value: invSettings.loyalty_point_value || 1,
        min_points_to_redeem: invSettings.min_points_to_redeem || 10,
      });
    }
  }, [invSettings]);

  useEffect(() => {
    if (hrSettings) {
      setHrForm({
        enable_leave_management: hrSettings.enable_leave_management || false,
        enable_shift_management: hrSettings.enable_shift_management || false,
        enable_payroll_management: hrSettings.enable_payroll_management || false,
        enable_attendance_tracking: hrSettings.enable_attendance_tracking || false,
        payroll_cycle: hrSettings.payroll_cycle || "monthly",
        kra_pin: hrSettings.kra_pin || "",
        nssf_code: hrSettings.nssf_code || "",
        nhif_code: hrSettings.nhif_code || "",
      });
    }
  }, [hrSettings]);

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateProfile.mutateAsync(profileForm);
      // Persist workstation local settings
      localStorage.setItem("fahari-default-landing", workstationPrefs.landingTerminal);
      localStorage.setItem("fahari-scan-sound", workstationPrefs.scanAudio);
      localStorage.setItem("fahari-receipt-print-policy", workstationPrefs.receiptPrintPolicy);
      localStorage.setItem("fahari-cash-drawer-pulse", String(workstationPrefs.cashDrawerPulse));
      localStorage.setItem("fahari-table-density", workstationPrefs.tableDensity);

      toast.success("Profile and workstation preferences saved!");
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Failed to update profile");
    }
  };

  const handleCompanySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload =
        activeTab === "pos"
          ? {
              enable_retail_mode: companyForm.enable_retail_mode,
              enable_wholesale_mode: companyForm.enable_wholesale_mode,
              enable_restaurant_mode: companyForm.enable_restaurant_mode,
              enable_bar_mode: companyForm.enable_bar_mode,
              enable_hr_module: companyForm.enable_hr_module,
              enable_accommodation_module: companyForm.enable_accommodation_module,
              enable_consultation_mode: companyForm.enable_consultation_mode,
              enable_project_management: companyForm.enable_project_management,
              tax_inclusive_pricing: companyForm.tax_inclusive_pricing,
              require_manager_to_clear_cart: companyForm.require_manager_to_clear_cart,
              manager_pin: companyForm.manager_pin,
              link_cash_register: companyForm.link_cash_register,
            }
          : {
              name: companyForm.name,
              email: companyForm.email,
              phone_number: companyForm.phone_number,
              primary_address: companyForm.primary_address,
              tax_id: companyForm.tax_id,
              slogan: companyForm.slogan,
              city: companyForm.city,
              country: companyForm.country,
            };

      await updateCompany.mutateAsync(payload);
      toast.success("Business configuration updated successfully!");
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Failed to update business configuration");
    }
  };

  const handleHRSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateHRSettings.mutateAsync(hrForm);
      toast.success("HR and statutory settings updated!");
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Failed to update HR settings");
    }
  };

  const handleCRMSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateInvSettings.mutateAsync(invForm);
      toast.success("Loyalty reward parameters saved!");
    } catch (err: any) {
      toast.error(err.response?.data?.error || "Failed to update loyalty settings");
    }
  };

  const isLoading = loadingProfile || loadingCompany || loadingHRSettings;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f1f5f9] flex flex-col items-center justify-center font-sans">
        <div className="size-10 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs font-bold text-slate-500">Loading Configuration Settings...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f1f5f9] p-4 sm:p-6 lg:p-8 font-sans text-slate-800">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Executive Header */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                System Administration
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
              Configuration &amp; Personal Preferences
            </h1>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              Manage personal terminal options, organization details, operational module toggles, and staff privileges.
            </p>
          </div>

          {canManageSystem && (
          <div className="flex items-center gap-2.5 flex-wrap w-full sm:w-auto">
            <Link
              to="/settings/users"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 shadow-2xs transition-all cursor-pointer"
            >
              <Users className="size-3.5 text-indigo-600" />
              <span>Staff Users</span>
            </Link>
            <Link
              to="/settings/roles"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 shadow-2xs transition-all cursor-pointer"
            >
              <ShieldCheck className="size-3.5 text-purple-600" />
              <span>Access Roles</span>
            </Link>
            <Link
              to="/financials/accounts"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 shadow-2xs transition-all cursor-pointer"
            >
              <Layers className="size-3.5 text-emerald-600" />
              <span>Chart of Accounts</span>
            </Link>
            <Link
              to="/financials/settings"
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100 shadow-2xs transition-all cursor-pointer"
            >
              <Sliders className="size-3.5 text-indigo-600" />
              <span>GL Mapping</span>
            </Link>
          </div>
          )}
        </div>

        {/* Tab Selection Cards */}
        <div className={cn("grid gap-2.5", visibleTabs.length === 1 ? "grid-cols-1 max-w-xs" : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-6")}>
          {visibleTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => handleTabChange(tab.id)}
                className={cn(
                  "flex flex-col items-start p-3.5 rounded-2xl border text-left transition-all cursor-pointer shadow-2xs select-none",
                  isActive
                    ? "bg-slate-900 text-white border-slate-900 shadow-md ring-2 ring-indigo-500/20"
                    : "bg-white border-slate-200/90 text-slate-600 hover:border-indigo-300 hover:bg-slate-50/70"
                )}
              >
                <div
                  className={cn(
                    "size-8 rounded-xl flex items-center justify-center mb-2 shrink-0 transition-colors",
                    isActive ? "bg-white/10 text-white" : "bg-slate-100 text-slate-600"
                  )}
                >
                  <Icon className="size-4" />
                </div>
                <span className={cn("text-xs font-bold leading-tight", isActive ? "text-white" : "text-slate-800")}>
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Tab Panel */}
        <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-2xs overflow-hidden">
          {/* TAB 1: PERSONAL ACCOUNT & WORKSTATION PREFERENCES */}
          {activeTab === "account" && (
            <form onSubmit={handleProfileSubmit} className="divide-y divide-slate-100">
              <div className="p-6 sm:p-8 bg-gradient-to-r from-slate-900 via-slate-900 to-indigo-950 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="size-14 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-lg font-black text-indigo-200 shrink-0">
                    {`${(profileForm.first_name || profile?.username || "U")[0] || ""}${(profileForm.last_name || "")[0] || ""}`.toUpperCase()}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-black tracking-tight">
                        {profileForm.first_name || profileForm.last_name
                          ? `${profileForm.first_name} ${profileForm.last_name}`.trim()
                          : profile?.username || "Active User"}
                      </h3>
                      <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-200 border border-indigo-400/30">
                        {profile?.role || (profile?.is_superuser ? "Superuser" : "Staff Member")}
                      </span>
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5">
                      {company?.name || "Active Tenant"} • {profileForm.email || "No email set"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-xl border",
                      profileForm.enable_2fa
                        ? "bg-emerald-500/15 text-emerald-300 border-emerald-400/30"
                        : "bg-amber-500/15 text-amber-200 border-amber-400/30"
                    )}
                  >
                    <ShieldCheck className="size-3.5" />
                    {profileForm.enable_2fa ? "2FA Enabled" : "2FA Disabled"}
                  </span>
                </div>
              </div>

              <div className="p-6 sm:p-8 space-y-6">
                <div>
                  <h3 className="text-base font-black text-slate-900">Personal Identity &amp; Profile</h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">
                    Your personal user account information across Fahari Nexus.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">First Name</label>
                    <input
                      type="text"
                      value={profileForm.first_name}
                      onChange={(e) => setProfileForm({ ...profileForm, first_name: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Last Name</label>
                    <input
                      type="text"
                      value={profileForm.last_name}
                      onChange={(e) => setProfileForm({ ...profileForm, last_name: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Email Address</label>
                    <input
                      type="email"
                      value={profileForm.email}
                      onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Phone Number</label>
                    <input
                      type="text"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>

                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Staff Bio / Title</label>
                    <input
                      type="text"
                      value={profileForm.bio}
                      onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                      placeholder="e.g. Senior Bar Manager & Beverage Sommelier"
                      className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                </div>
              </div>

              {/* Workstation Hardware & POS Preferences */}
              <div className="p-6 sm:p-8 space-y-6 bg-slate-50/40">
                <div>
                  <h3 className="text-base font-black text-slate-900">Workstation &amp; Terminal Hardware</h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">
                    Configure your physical register, sound alerts, printing behavior, and default launch terminal.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {/* Default Launch Terminal */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <Monitor className="size-3.5 text-indigo-600" />
                      <span>Default Launch Screen</span>
                    </label>
                    <select
                      value={workstationPrefs.landingTerminal}
                      onChange={(e) => setWorkstationPrefs({ ...workstationPrefs, landingTerminal: e.target.value })}
                      className="w-full bg-white border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none cursor-pointer"
                    >
                      <option value="/pos">Retail POS Terminal (/pos)</option>
                      <option value="/restaurant">Restaurant Floor Plan (/restaurant)</option>
                      <option value="/pos?section=bar">Bar &amp; Beverage Mode (/pos?section=bar)</option>
                      <option value="/sales/dashboard">Sales Executive Dashboard (/sales/dashboard)</option>
                      <option value="/">Enterprise Overview (/)</option>
                    </select>
                  </div>

                  {/* Barcode Audio Feedback */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <Volume2 className="size-3.5 text-amber-600" />
                      <span>Scanner Audio Feedback</span>
                    </label>
                    <select
                      value={workstationPrefs.scanAudio}
                      onChange={(e) => setWorkstationPrefs({ ...workstationPrefs, scanAudio: e.target.value })}
                      className="w-full bg-white border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none cursor-pointer"
                    >
                      <option value="chime">Soft Chime (Recommended)</option>
                      <option value="beep">Standard Scanner Beep</option>
                      <option value="mute">Mute / Silent</option>
                    </select>
                  </div>

                  {/* Thermal Printing Policy */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <Printer className="size-3.5 text-emerald-600" />
                      <span>Receipt Print Behavior</span>
                    </label>
                    <select
                      value={workstationPrefs.receiptPrintPolicy}
                      onChange={(e) => setWorkstationPrefs({ ...workstationPrefs, receiptPrintPolicy: e.target.value })}
                      className="w-full bg-white border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none cursor-pointer"
                    >
                      <option value="auto">Always Auto-Print Receipt on Checkout</option>
                      <option value="prompt">Prompt Cashier for Print</option>
                      <option value="manual">Manual Print Only</option>
                    </select>
                  </div>

                  {/* Cash Drawer Pulse */}
                  <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-slate-200 bg-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={workstationPrefs.cashDrawerPulse}
                      onChange={(e) => setWorkstationPrefs({ ...workstationPrefs, cashDrawerPulse: e.target.checked })}
                      className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 size-4 cursor-pointer"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">Pulse Cash Drawer</span>
                      <span className="text-[10px] text-slate-500 leading-snug block mt-0.5">
                        Send automatic electronic pulse to open till when cash payment completes.
                      </span>
                    </div>
                  </label>

                  {/* Two-Factor Authentication */}
                  <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-slate-200 bg-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={profileForm.enable_2fa}
                      onChange={(e) => setProfileForm({ ...profileForm, enable_2fa: e.target.checked })}
                      className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 size-4 cursor-pointer"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">Two-Factor Authentication (2FA)</span>
                      <span className="text-[10px] text-slate-500 leading-snug block mt-0.5">
                        Require secondary one-time verification passcode on login.
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Action Footer */}
              <div className="p-6 bg-slate-50/80 flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">
                  Settings are saved per user profile and local workstation.
                </span>
                <button
                  type="submit"
                  disabled={updateProfile.isPending}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs shadow-indigo-500/20 cursor-pointer transition-all"
                >
                  {updateProfile.isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                  <span>Save Preferences</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: BUSINESS ORGANIZATION */}
          {activeTab === "business" && (
            <form onSubmit={handleCompanySubmit} className="divide-y divide-slate-100">
              <div className="p-6 sm:p-8 space-y-6">
                <div>
                  <h3 className="text-base font-black text-slate-900">Organization &amp; Tax Information</h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">
                    Official business branding, legal credentials, and statutory KRA Tax PIN.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Business Name</label>
                    <input
                      type="text"
                      value={companyForm.name}
                      onChange={(e) => setCompanyForm({ ...companyForm, name: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Official Email</label>
                    <input
                      type="email"
                      value={companyForm.email}
                      onChange={(e) => setCompanyForm({ ...companyForm, email: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Official Phone</label>
                    <input
                      type="text"
                      value={companyForm.phone_number}
                      onChange={(e) => setCompanyForm({ ...companyForm, phone_number: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">KRA Tax PIN / VAT #</label>
                    <input
                      type="text"
                      value={companyForm.tax_id}
                      onChange={(e) => setCompanyForm({ ...companyForm, tax_id: e.target.value })}
                      placeholder="e.g. P051234567Z"
                      className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Company Slogan / Motto</label>
                    <input
                      type="text"
                      value={companyForm.slogan}
                      onChange={(e) => setCompanyForm({ ...companyForm, slogan: e.target.value })}
                      placeholder="e.g. Excellence in Enterprise Solutions"
                      className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">City / Town</label>
                    <input
                      type="text"
                      value={companyForm.city}
                      onChange={(e) => setCompanyForm({ ...companyForm, city: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Country</label>
                    <input
                      type="text"
                      value={companyForm.country}
                      onChange={(e) => setCompanyForm({ ...companyForm, country: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>

                  <div className="sm:col-span-3 space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Physical Address</label>
                    <input
                      type="text"
                      value={companyForm.primary_address}
                      onChange={(e) => setCompanyForm({ ...companyForm, primary_address: e.target.value })}
                      placeholder="Building, Street, Floor, Suite"
                      className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                </div>
              </div>

              <div className="p-6 bg-slate-50/80 flex items-center justify-end">
                <button
                  type="submit"
                  disabled={updateCompany.isPending}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs shadow-indigo-500/20 cursor-pointer transition-all"
                >
                  {updateCompany.isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                  <span>Save Business Details</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: OPERATIONS & POS MODULES */}
          {activeTab === "pos" && (
            <form onSubmit={handleCompanySubmit} className="divide-y divide-slate-100">
              <div className="p-6 sm:p-8 space-y-6">
                <div>
                  <h3 className="text-base font-black text-slate-900">Operational Modules &amp; Sidebar Services</h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">
                    Enable or disable business modules. Active services appear automatically on the sidebar navigation.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <label className="flex items-start gap-3 p-4 rounded-2xl border border-slate-200/90 bg-slate-50/50 hover:bg-slate-50 cursor-pointer transition-colors">
                    <input
                      type="checkbox"
                      checked={companyForm.enable_retail_mode}
                      onChange={(e) => setCompanyForm({ ...companyForm, enable_retail_mode: e.target.checked })}
                      className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 size-4 cursor-pointer"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <Layers className="size-3.5 text-indigo-600" /> Retail POS
                      </span>
                      <span className="text-[10px] text-slate-500 leading-snug block mt-0.5">
                        Shows Point of Sale retail checkout &amp; barcode terminal on the sidebar.
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-3 p-4 rounded-2xl border border-slate-200/90 bg-slate-50/50 hover:bg-slate-50 cursor-pointer transition-colors">
                    <input
                      type="checkbox"
                      checked={companyForm.enable_wholesale_mode}
                      onChange={(e) => setCompanyForm({ ...companyForm, enable_wholesale_mode: e.target.checked })}
                      className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 size-4 cursor-pointer"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <TrendingUp className="size-3.5 text-emerald-600" /> Wholesale B2B
                      </span>
                      <span className="text-[10px] text-slate-500 leading-snug block mt-0.5">
                        Enables bulk pricing, credit sales, and wholesale returns/credit notes.
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-3 p-4 rounded-2xl border border-slate-200/90 bg-slate-50/50 hover:bg-slate-50 cursor-pointer transition-colors">
                    <input
                      type="checkbox"
                      checked={companyForm.enable_restaurant_mode}
                      onChange={(e) => setCompanyForm({ ...companyForm, enable_restaurant_mode: e.target.checked })}
                      className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 size-4 cursor-pointer"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <Utensils className="size-3.5 text-amber-600" /> Restaurant &amp; Kitchen
                      </span>
                      <span className="text-[10px] text-slate-500 leading-snug block mt-0.5">
                        Enables table layout, kitchen portions, KDS display, and KOT printing.
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-3 p-4 rounded-2xl border border-slate-200/90 bg-slate-50/50 hover:bg-slate-50 cursor-pointer transition-colors">
                    <input
                      type="checkbox"
                      checked={companyForm.enable_bar_mode}
                      onChange={(e) => setCompanyForm({ ...companyForm, enable_bar_mode: e.target.checked })}
                      className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 size-4 cursor-pointer"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <Wine className="size-3.5 text-purple-600" /> Bar &amp; Lounge Mode
                      </span>
                      <span className="text-[10px] text-slate-500 leading-snug block mt-0.5">
                        Fast beverage dispensing, bar tab tracking, and bottle stock deduction.
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-3 p-4 rounded-2xl border border-slate-200/90 bg-slate-50/50 hover:bg-slate-50 cursor-pointer transition-colors">
                    <input
                      type="checkbox"
                      checked={companyForm.enable_accommodation_module}
                      onChange={(e) => setCompanyForm({ ...companyForm, enable_accommodation_module: e.target.checked })}
                      className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 size-4 cursor-pointer"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <BedDouble className="size-3.5 text-emerald-600" /> Lodge Accommodation
                      </span>
                      <span className="text-[10px] text-slate-500 leading-snug block mt-0.5">
                        Room booking, night audits, housekeeping, and guest folios.
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-3 p-4 rounded-2xl border border-slate-200/90 bg-slate-50/50 hover:bg-slate-50 cursor-pointer transition-colors">
                    <input
                      type="checkbox"
                      checked={companyForm.enable_consultation_mode}
                      onChange={(e) => setCompanyForm({ ...companyForm, enable_consultation_mode: e.target.checked })}
                      className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 size-4 cursor-pointer"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <Briefcase className="size-3.5 text-sky-600" /> Consultation &amp; Service Provision
                      </span>
                      <span className="text-[10px] text-slate-500 leading-snug block mt-0.5">
                        Advisory, Fibre ISP, Automation/Ventilator field teams, daily/weekly dispatch, and retainers.
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-3 p-4 rounded-2xl border border-slate-200/90 bg-slate-50/50 hover:bg-slate-50 cursor-pointer transition-colors">
                    <input
                      type="checkbox"
                      checked={companyForm.enable_project_management}
                      onChange={(e) => setCompanyForm({ ...companyForm, enable_project_management: e.target.checked })}
                      className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 size-4 cursor-pointer"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <FolderKanban className="size-3.5 text-indigo-600" /> Project Management
                      </span>
                      <span className="text-[10px] text-slate-500 leading-snug block mt-0.5">
                        Full project lifecycle, onboarding status, custom milestones, PO linking, and site dispatch.
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-3 p-4 rounded-2xl border border-slate-200/90 bg-slate-50/50 hover:bg-slate-50 cursor-pointer transition-colors">
                    <input
                      type="checkbox"
                      checked={companyForm.enable_hr_module}
                      onChange={(e) => setCompanyForm({ ...companyForm, enable_hr_module: e.target.checked })}
                      className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 size-4 cursor-pointer"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                        <Users className="size-3.5 text-indigo-600" /> HR &amp; Payroll
                      </span>
                      <span className="text-[10px] text-slate-500 leading-snug block mt-0.5">
                        Employee rota shifts, leave management, and statutory payroll calculations.
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Safeguards & POS Policies */}
              <div className="p-6 sm:p-8 space-y-6 bg-slate-50/40">
                <div>
                  <h3 className="text-base font-black text-slate-900">Cashier Safeguards &amp; Checkout Rules</h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">
                    Prevent accidental losses and unauthorized cart clears during operational shifts.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <label className="flex items-start gap-3 p-4 rounded-2xl border border-slate-200 bg-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={companyForm.require_manager_to_clear_cart}
                      onChange={(e) => setCompanyForm({ ...companyForm, require_manager_to_clear_cart: e.target.checked })}
                      className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 size-4 cursor-pointer"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">Require PIN to Clear Cart</span>
                      <span className="text-[10px] text-slate-500 leading-snug block mt-0.5">
                        Demands manager authorization PIN when a cashier attempts to cancel a busy basket.
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-3 p-4 rounded-2xl border border-slate-200 bg-white cursor-pointer">
                    <input
                      type="checkbox"
                      checked={companyForm.tax_inclusive_pricing}
                      onChange={(e) => setCompanyForm({ ...companyForm, tax_inclusive_pricing: e.target.checked })}
                      className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 size-4 cursor-pointer"
                    />
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">Tax-Inclusive Shelf Prices</span>
                      <span className="text-[10px] text-slate-500 leading-snug block mt-0.5">
                        Product catalog selling prices already incorporate statutory 16% VAT.
                      </span>
                    </div>
                  </label>

                  <div className="space-y-1.5 p-4 rounded-2xl border border-slate-200 bg-white">
                    <label className="text-xs font-bold text-slate-900 block">Manager Security Override PIN</label>
                    <input
                      type="password"
                      maxLength={6}
                      value={companyForm.manager_pin}
                      onChange={(e) => setCompanyForm({ ...companyForm, manager_pin: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-1.5 text-xs font-mono font-bold text-slate-900 focus:bg-white focus:outline-none"
                    />
                    <span className="text-[10px] text-slate-400 block">4 to 6 digit authorization PIN</span>
                  </div>
                </div>

                {/* Direct Financial GL Mapping Bridge */}
                <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-200 flex items-center justify-between gap-4">
                  <div>
                    <h4 className="text-xs font-black text-indigo-950">Multi-Channel General Ledger Posting</h4>
                    <p className="text-[11px] text-indigo-700 mt-0.5">
                      Configure ledger accounts for Wholesale, Retail, Restaurant food, Bar beverages, and Lodge checkouts.
                    </p>
                  </div>
                  <Link
                    to="/financials/settings"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs transition-all cursor-pointer shrink-0"
                  >
                    <span>Configure GL Mapping</span>
                    <ArrowRight className="size-3.5" />
                  </Link>
                </div>
              </div>

              <div className="p-6 bg-slate-50/80 flex items-center justify-end">
                <button
                  type="submit"
                  disabled={updateCompany.isPending}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs shadow-indigo-500/20 cursor-pointer transition-all"
                >
                  {updateCompany.isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                  <span>Save Operations Config</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 4: HR & STATUTORY */}
          {activeTab === "hr" && (
            <form onSubmit={handleHRSubmit} className="divide-y divide-slate-100">
              <div className="p-6 sm:p-8 space-y-6">
                <div>
                  <h3 className="text-base font-black text-slate-900">HR, Shifts &amp; Statutory Compliance</h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">
                    Configure staff attendance, payroll cycles, and statutory deduction codes.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Payroll Cycle</label>
                    <select
                      value={hrForm.payroll_cycle}
                      onChange={(e) => setHrForm({ ...hrForm, payroll_cycle: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none"
                    >
                      <option value="monthly">Monthly Salary Cycle</option>
                      <option value="biweekly">Bi-Weekly (Fortnightly)</option>
                      <option value="weekly">Weekly Casual Wage Cycle</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Employer NSSF Code</label>
                    <input
                      type="text"
                      value={hrForm.nssf_code}
                      onChange={(e) => setHrForm({ ...hrForm, nssf_code: e.target.value })}
                      placeholder="e.g. NSF-12345"
                      className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Employer SHIF / NHIF Code</label>
                    <input
                      type="text"
                      value={hrForm.nhif_code}
                      onChange={(e) => setHrForm({ ...hrForm, nhif_code: e.target.value })}
                      placeholder="e.g. NHF-98765"
                      className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-2">
                  <label className="flex items-start gap-2.5 p-3 rounded-2xl border border-slate-200 bg-slate-50/50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hrForm.enable_leave_management}
                      onChange={(e) => setHrForm({ ...hrForm, enable_leave_management: e.target.checked })}
                      className="mt-0.5 rounded border-slate-300 text-indigo-600 size-4"
                    />
                    <span className="text-xs font-bold text-slate-800">Leave Approvals</span>
                  </label>

                  <label className="flex items-start gap-2.5 p-3 rounded-2xl border border-slate-200 bg-slate-50/50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hrForm.enable_shift_management}
                      onChange={(e) => setHrForm({ ...hrForm, enable_shift_management: e.target.checked })}
                      className="mt-0.5 rounded border-slate-300 text-indigo-600 size-4"
                    />
                    <span className="text-xs font-bold text-slate-800">Shift Rota Scheduling</span>
                  </label>

                  <label className="flex items-start gap-2.5 p-3 rounded-2xl border border-slate-200 bg-slate-50/50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hrForm.enable_payroll_management}
                      onChange={(e) => setHrForm({ ...hrForm, enable_payroll_management: e.target.checked })}
                      className="mt-0.5 rounded border-slate-300 text-indigo-600 size-4"
                    />
                    <span className="text-xs font-bold text-slate-800">Payslip Generation</span>
                  </label>

                  <label className="flex items-start gap-2.5 p-3 rounded-2xl border border-slate-200 bg-slate-50/50 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hrForm.enable_attendance_tracking}
                      onChange={(e) => setHrForm({ ...hrForm, enable_attendance_tracking: e.target.checked })}
                      className="mt-0.5 rounded border-slate-300 text-indigo-600 size-4"
                    />
                    <span className="text-xs font-bold text-slate-800">Biometric Clock-In</span>
                  </label>
                </div>
              </div>

              <div className="p-6 bg-slate-50/80 flex items-center justify-end">
                <button
                  type="submit"
                  disabled={updateHRSettings.isPending}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs shadow-indigo-500/20 cursor-pointer transition-all"
                >
                  {updateHRSettings.isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                  <span>Save HR Policies</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 5: CRM & LOYALTY */}
          {activeTab === "crm" && (
            <form onSubmit={handleCRMSubmit} className="divide-y divide-slate-100">
              <div className="p-6 sm:p-8 space-y-6">
                <div>
                  <h3 className="text-base font-black text-slate-900">Loyalty Program &amp; Customer Points</h3>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">
                    Reward returning retail and dining guests with redeemable loyalty point cash-backs.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Spend Required for 1 Point (KES)
                    </label>
                    <input
                      type="number"
                      value={invForm.loyalty_points_per_unit}
                      onChange={(e) => setInvForm({ ...invForm, loyalty_points_per_unit: Number(e.target.value) })}
                      className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Value of 1 Point at Redemption (KES)
                    </label>
                    <input
                      type="number"
                      value={invForm.loyalty_point_value}
                      onChange={(e) => setInvForm({ ...invForm, loyalty_point_value: Number(e.target.value) })}
                      className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Minimum Points Required to Redeem
                    </label>
                    <input
                      type="number"
                      value={invForm.min_points_to_redeem}
                      onChange={(e) => setInvForm({ ...invForm, min_points_to_redeem: Number(e.target.value) })}
                      className="w-full bg-slate-50 border border-slate-200/90 rounded-xl px-3.5 py-2 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <label className="flex items-start gap-3 p-4 rounded-2xl border border-slate-200 bg-slate-50/50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={invForm.enable_loyalty_program}
                    onChange={(e) => setInvForm({ ...invForm, enable_loyalty_program: e.target.checked })}
                    className="mt-0.5 rounded border-slate-300 text-indigo-600 size-4 cursor-pointer"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-900 block">Enable Automated Customer Loyalty</span>
                    <span className="text-[10px] text-slate-500 leading-snug block mt-0.5">
                      Automatically accredits loyalty points to customer profiles upon receipt settlement.
                    </span>
                  </div>
                </label>
              </div>

              <div className="p-6 bg-slate-50/80 flex items-center justify-end">
                <button
                  type="submit"
                  disabled={updateInvSettings.isPending}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-2xs shadow-indigo-500/20 cursor-pointer transition-all"
                >
                  {updateInvSettings.isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                  <span>Save Loyalty Rules</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 6: TEAM & ACCESS CONTROL SHORTCUTS */}
          {activeTab === "access" && (
            <div className="p-6 sm:p-8 space-y-6">
              <div>
                <h3 className="text-base font-black text-slate-900">Team, Staff &amp; Access Control</h3>
                <p className="text-xs text-slate-500 font-medium mt-0.5">
                  Manage individual cashier profiles, system access credentials, and granular permission matrices.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Link
                  to="/settings/users"
                  className="p-6 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-indigo-400 hover:shadow-md transition-all group flex items-start justify-between cursor-pointer"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="size-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold shrink-0">
                      <Users className="size-6" />
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-slate-900 group-hover:text-indigo-600 transition-colors">
                        Staff &amp; User Accounts
                      </h4>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        Provision employee login credentials, set passwords, link to HR records, and assign operational branches.
                      </p>
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 mt-3">
                        <span>Open Staff Directory</span>
                        <ArrowRight className="size-3" />
                      </span>
                    </div>
                  </div>
                </Link>

                <Link
                  to="/settings/roles"
                  className="p-6 rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-purple-400 hover:shadow-md transition-all group flex items-start justify-between cursor-pointer"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="size-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold shrink-0">
                      <ShieldCheck className="size-6" />
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-slate-900 group-hover:text-purple-600 transition-colors">
                        Roles &amp; Security Permissions
                      </h4>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                        Define role privilege matrices for Super Admins, Cashiers, Waiters, Chefs, and inventory controllers.
                      </p>
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-600 mt-3">
                        <span>Open Roles Matrix</span>
                        <ArrowRight className="size-3" />
                      </span>
                    </div>
                  </div>
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
