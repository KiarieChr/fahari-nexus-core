import { create } from "zustand";
import { persist } from "zustand/middleware";

export type WorkspaceId =
  | "admin"
  | "cashier"
  | "chef"
  | "waiter"
  | "inventory"
  | "accountant"
  | "hr"
  | "accommodation";

export interface WorkspaceDefinition {
  id: WorkspaceId;
  label: string;
  shortLabel: string;
  description: string;
  defaultRoute: string;
  /** Section IDs in nav-config.ts allowed in this workspace, or "*" for all. */
  sections: string[] | "*";
  /** Optional per-section child restrictions (by child.id or child.to). */
  childAllowlist?: Record<string, string[]>;
  /** Whether this workspace receives low-stock & batch-expiry alerts. */
  receivesInventoryAlerts?: boolean;
}

export const WORKSPACES: Record<WorkspaceId, WorkspaceDefinition> = {
  admin: {
    id: "admin",
    label: "Administration",
    shortLabel: "Admin",
    description: "Full enterprise control across all active modules & settings.",
    defaultRoute: "/",
    sections: "*",
    receivesInventoryAlerts: true,
  },
  cashier: {
    id: "cashier",
    label: "Cashier & Terminals",
    shortLabel: "Cashier",
    description: "POS checkout terminals, sales ledger, M-Pesa & customer accounts.",
    defaultRoute: "/pos",
    sections: ["overview", "pos", "sales", "customers", "settings"],
    childAllowlist: {
      sales: ["/sales/dashboard", "/sales", "/sales/mpesa", "/sales/summaries"],
      settings: ["/settings"],
    },
  },
  chef: {
    id: "chef",
    label: "Kitchen & KDS",
    shortLabel: "Chef / KDS",
    description: "Live kitchen display orders, prep queue & recipe management.",
    defaultRoute: "/restaurant",
    sections: ["overview", "restaurant-pro", "inventory", "settings"],
    childAllowlist: {
      inventory: ["recipes"],
      settings: ["/settings"],
    },
  },
  waiter: {
    id: "waiter",
    label: "Restaurant & Bar",
    shortLabel: "Waiter / Bar",
    description: "Table floor plan, dining sessions, kitchen ordering & bar counter.",
    defaultRoute: "/restaurant",
    sections: ["overview", "restaurant-pro", "bar-pro", "customers", "settings"],
    childAllowlist: {
      settings: ["/settings"],
    },
  },
  inventory: {
    id: "inventory",
    label: "Inventory Control",
    shortLabel: "Inventory",
    description: "Products, batches, stock transfers, low-stock & expiry alerts.",
    defaultRoute: "/inventory/products",
    sections: ["overview", "inventory", "purchases", "logistics", "settings"],
    childAllowlist: {
      settings: ["/settings"],
    },
    receivesInventoryAlerts: true,
  },
  accountant: {
    id: "accountant",
    label: "Finance & Reports",
    shortLabel: "Accountant",
    description: "General ledger, Chart of Accounts, P&L, Balance Sheet, expenses & reports.",
    defaultRoute: "/financials",
    sections: ["overview", "financials", "reports", "purchases", "sales", "settings"],
    childAllowlist: {
      purchases: ["/purchases/vouchers", "/purchases/suppliers"],
      settings: ["/settings", "/financials/settings"],
    },
  },
  hr: {
    id: "hr",
    label: "HR & Payroll",
    shortLabel: "HR Admin",
    description: "Employee directory, shifts & rota, payroll runs & leave management.",
    defaultRoute: "/hr/employees",
    sections: ["overview", "hr", "settings"],
    childAllowlist: {
      settings: ["/settings"],
    },
  },
  accommodation: {
    id: "accommodation",
    label: "Accommodation Admin",
    shortLabel: "Lodge / Rooms",
    description: "Room floor plan, guest bookings, check-in/out & room inventory.",
    defaultRoute: "/accommodation/floor-plan",
    sections: ["overview", "accommodation", "customers", "settings"],
    childAllowlist: {
      settings: ["/settings"],
    },
  },
};

export interface WorkspaceState {
  /** "merged" shows union of all assigned workspaces; or a specific WorkspaceId to focus. */
  selectedWorkspace: "merged" | WorkspaceId;
  setSelectedWorkspace: (ws: "merged" | WorkspaceId) => void;
}

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set) => ({
      selectedWorkspace: "merged",
      setSelectedWorkspace: (selectedWorkspace) => set({ selectedWorkspace }),
    }),
    { name: "fahari-active-workspace" }
  )
);

function matchRoleToWorkspace(roleName: string): WorkspaceId | null {
  const r = roleName.trim().toLowerCase();
  if (!r) return null;
  if (r.includes("super") || r.includes("admin") || r.includes("owner") || r.includes("director") || r === "general manager") {
    return "admin";
  }
  if (r.includes("chef") || r.includes("kitchen") || r.includes("cook")) return "chef";
  if (r.includes("waiter") || r.includes("server") || r.includes("bartender") || r.includes("bar")) return "waiter";
  if (r.includes("cashier") || r.includes("teller") || r.includes("pos")) return "cashier";
  if (r.includes("inventory") || r.includes("stock") || r.includes("storekeeper") || r.includes("warehouse")) return "inventory";
  if (r.includes("account") || r.includes("finance") || r.includes("audit") || r.includes("bookkeeper")) return "accountant";
  if (r.includes("hr") || r.includes("human") || r.includes("payroll")) return "hr";
  if (r.includes("accommod") || r.includes("lodge") || r.includes("front desk") || r.includes("reception") || r.includes("housekeep")) {
    return "accommodation";
  }
  return null;
}

export function resolveUserWorkspaces(profile: any): WorkspaceId[] {
  if (!profile) return ["admin"];
  if (profile.is_superuser) return ["admin"];

  const rawRoles: string[] = [];
  if (Array.isArray(profile.roles)) {
    rawRoles.push(...profile.roles.map(String));
  }
  if (Array.isArray(profile.groups)) {
    for (const g of profile.groups) {
      if (typeof g === "string") rawRoles.push(g);
      else if (g?.name) rawRoles.push(String(g.name));
    }
  }
  if (profile.role && typeof profile.role === "string") {
    rawRoles.push(profile.role);
  }

  const matched = new Set<WorkspaceId>();
  for (const r of rawRoles) {
    const ws = matchRoleToWorkspace(r);
    if (ws) matched.add(ws);
  }

  if (matched.has("admin")) return ["admin"];
  if (matched.size === 0) return ["cashier"];
  return Array.from(matched);
}

export interface MergedWorkspacePolicy {
  assignedWorkspaces: WorkspaceId[];
  activeIds: WorkspaceId[];
  isUnrestricted: boolean;
  allowedSections: Set<string>;
  childAllowlist: Record<string, Set<string> | "*">;
  receivesInventoryAlerts: boolean;
}

export function getWorkspacePolicy(
  profile: any,
  selectedWorkspace: "merged" | WorkspaceId = "merged"
): MergedWorkspacePolicy {
  const assignedWorkspaces = resolveUserWorkspaces(profile);
  const activeIds =
    selectedWorkspace !== "merged" && assignedWorkspaces.includes(selectedWorkspace)
      ? [selectedWorkspace]
      : assignedWorkspaces;

  const isUnrestricted = activeIds.includes("admin");
  const allowedSections = new Set<string>();
  const childAllowlist: Record<string, Set<string> | "*"> = {};
  let receivesInventoryAlerts = false;

  for (const id of activeIds) {
    const def = WORKSPACES[id];
    if (!def) continue;
    if (def.receivesInventoryAlerts) receivesInventoryAlerts = true;

    if (def.sections === "*") {
      return {
        assignedWorkspaces,
        activeIds,
        isUnrestricted: true,
        allowedSections,
        childAllowlist,
        receivesInventoryAlerts: true,
      };
    }

    for (const sec of def.sections) {
      allowedSections.add(sec);
      const restricted = def.childAllowlist?.[sec];
      if (!restricted) {
        childAllowlist[sec] = "*";
      } else if (childAllowlist[sec] !== "*") {
        const existing = (childAllowlist[sec] as Set<string> | undefined) || new Set<string>();
        restricted.forEach((c) => existing.add(c));
        childAllowlist[sec] = existing;
      }
    }
  }

  return {
    assignedWorkspaces,
    activeIds,
    isUnrestricted,
    allowedSections,
    childAllowlist,
    receivesInventoryAlerts,
  };
}

const PUBLIC_OR_SELF_ROUTES = ["/", "/login", "/register", "/verify-link", "/changelog", "/settings"];

export function isRouteAllowedForPolicy(pathname: string, policy: MergedWorkspacePolicy): boolean {
  if (policy.isUnrestricted) return true;
  if (PUBLIC_OR_SELF_ROUTES.includes(pathname) || pathname.startsWith("/quote/")) return true;

  if (pathname === "/sales/settings") {
    return policy.allowedSections.has("company") || policy.allowedSections.has("financials");
  }

  if (pathname.startsWith("/pos")) return policy.allowedSections.has("pos") || policy.allowedSections.has("bar-pro");
  if (pathname.startsWith("/restaurant")) return policy.allowedSections.has("restaurant-pro");
  if (pathname.startsWith("/inventory")) {
    if (!policy.allowedSections.has("inventory")) return false;
    const allow = policy.childAllowlist["inventory"];
    if (allow === "*") return true;
    if (allow instanceof Set && allow.has("recipes") && pathname.startsWith("/inventory/recipes")) return true;
    return false;
  }
  if (pathname.startsWith("/purchases") || pathname.startsWith("/procurement")) {
    return policy.allowedSections.has("purchases");
  }
  if (pathname.startsWith("/sales")) return policy.allowedSections.has("sales");
  if (pathname.startsWith("/customers")) return policy.allowedSections.has("customers");
  if (pathname.startsWith("/hr")) return policy.allowedSections.has("hr");
  if (pathname.startsWith("/accommodation")) return policy.allowedSections.has("accommodation");
  if (pathname.startsWith("/logistics")) return policy.allowedSections.has("logistics");
  if (pathname.startsWith("/infrastructure")) return policy.allowedSections.has("infrastructure") || policy.allowedSections.has("company");
  if (pathname.startsWith("/financials")) return policy.allowedSections.has("financials");
  if (pathname.startsWith("/reports")) return policy.allowedSections.has("reports");
  if (pathname.startsWith("/company")) return policy.allowedSections.has("company");
  if (pathname.startsWith("/settings/")) return policy.allowedSections.has("access");

  return true;
}
