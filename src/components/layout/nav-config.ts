import {
  LayoutDashboard,
  ShoppingCart,
  Boxes,
  PackagePlus,
  Layers,
  Truck,
  Users,
  Receipt,
  BarChart3,
  Settings,
  Building2,
  Utensils,
  Wine,
  UserCheck,
  ShieldCheck,
  Cpu,
  Wrench,
  Briefcase,
  FolderKanban,
  Palette,
  CheckSquare,
  Wallet,
  Clock,
  CalendarOff,
  FileText,
  FolderOpen,
  type LucideIcon,
} from "lucide-react";

export interface NavChild {
  id?: string;
  label: string;
  to: string;
  search?: string;
}

export interface NavSection {
  id: string;
  label: string;
  icon: LucideIcon;
  to?: string;
  search?: string;
  children?: NavChild[];
}

export const navSections: NavSection[] = [
  { id: "my-overview", label: "My Overview", icon: LayoutDashboard, to: "/my-workspace" },
  { id: "my-tasks", label: "My Tasks", icon: CheckSquare, to: "/my-workspace/tasks" },
  { id: "my-projects", label: "My Projects", icon: FolderKanban, to: "/my-workspace/projects" },
  { id: "my-facilitations", label: "My Facilitations", icon: Wallet, to: "/my-workspace/facilitations" },
  { id: "my-attendance", label: "Attendance", icon: Clock, to: "/my-workspace/attendance" },
  { id: "my-leave", label: "Leave Management", icon: CalendarOff, to: "/my-workspace/leave" },
  { id: "my-reports", label: "My Reports", icon: FileText, to: "/my-workspace/reports" },
  { id: "my-documents", label: "My Documents", icon: FolderOpen, to: "/my-workspace/documents" },
  { id: "overview", label: "Overview", icon: LayoutDashboard, to: "/" },
  { id: "pos", label: "Point of Sale", icon: ShoppingCart, to: "/pos" },
  { id: "restaurant-pro", label: "Restaurant Pro", icon: Utensils, to: "/restaurant" },
  { id: "bar-pro", label: "Bar Mode", icon: Wine, to: "/pos", search: "?section=bar" },
  {
    id: "inventory",
    label: "Inventory",
    icon: Boxes,
    children: [
      { label: "Products", to: "/inventory/products" },
      { label: "Categories", to: "/inventory/categories" },
      { label: "Batches", to: "/inventory/batches" },
      { label: "Stock Adjustments", to: "/inventory/adjustments" },
      { label: "Stock Transfers", to: "/inventory/transfers" },
      { id: "recipes", label: "Recipe Management", to: "/inventory/recipes" },
      { label: "Inventory Settings", to: "/inventory/settings" },
    ],
  },
  {
    id: "purchases",
    label: "Purchases",
    icon: PackagePlus,
    children: [
      { label: "Overview", to: "/purchases/stock-in" },
      { label: "Suppliers", to: "/purchases/suppliers" },
      { label: "Payment Vouchers", to: "/purchases/vouchers" },
      { label: "Casuals & B2C Payouts", to: "/purchases/casuals" },
      { label: "Purchase Orders", to: "/procurement/purchases" },
      { id: "rfq", label: "RFQ / Sourcing", to: "/procurement/rfq" },
      { id: "grn", label: "Goods Received (GRN)", to: "/procurement/grns" },
      { id: "inspection", label: "Quality Inspection", to: "/procurement/inspections" },
    ],
  },
  {
    id: "sales",
    label: "Sales",
    icon: Receipt,
    children: [
      { label: "Sales Dashboard", to: "/sales/dashboard" },
      { label: "Leads & Follow-ups", to: "/sales/leads" },
      { label: "Quotations", to: "/sales/quotations" },
      { label: "Customer POs (LPOs)", to: "/sales/customer-orders" },
      { label: "Customer Invoices", to: "/sales/invoices" },
      { label: "Service Catalog", to: "/sales/services" },
      { label: "All Sales (Ledger)", to: "/sales" },
      { label: "M-Pesa Transactions", to: "/sales/mpesa" },
      { label: "Summaries Report", to: "/sales/summaries" },
      { label: "Settings", to: "/sales/settings" },
    ],
  },
  { id: "customers", label: "Customers", icon: Users, to: "/customers" },
  {
    id: "hr",
    label: "Human Resources",
    icon: Users, // Reuse Users icon or import another one
    children: [
      { label: "HR Overview", to: "/hr" },
      { label: "Employees", to: "/hr/employees" },
      { label: "Casuals & B2C Schedule", to: "/hr/casuals" },
      { label: "Clock-In / Attendance", to: "/hr/attendance" },
      { label: "Shifts & Rota", to: "/hr/shifts" },
      { label: "Payroll", to: "/hr/payroll" },
      { label: "Leave", to: "/hr/leave" },
    ],
  },
  {
    id: "accommodation",
    label: "Accommodation",
    icon: Building2,
    children: [
      { label: "Floor Plan", to: "/accommodation/floor-plan" },
      { label: "Bookings", to: "/accommodation/bookings" },
      { label: "Rooms", to: "/accommodation/rooms" },
    ],
  },
  { id: "logistics", label: "Logistics", icon: Truck, to: "/logistics" },
  {
    id: "field-service",
    label: "Teams & Field Dispatch",
    icon: Wrench,
    children: [
      { label: "Overview", to: "/field-service" },
      { label: "Dispatch Board", to: "/field-service/dispatch" },
      { label: "Teams & Personnel", to: "/field-service/teams" },
      { label: "Work Plans", to: "/field-service/work-plans" },
      { label: "Facilitations", to: "/field-service/facilitations" },
      { label: "Contracts & Retainers", to: "/field-service/contracts" },
    ],
  },
  { id: "consultations", label: "Consultations & Bills", icon: Briefcase, to: "/consultations" },
  {
    id: "projects",
    label: "Project Management",
    icon: FolderKanban,
    children: [
      { label: "Dashboard", to: "/projects" },
      { label: "All Projects", to: "/projects/list" },
      { label: "Methodologies", to: "/projects/methodologies" },
      { label: "Kanban Board", to: "/projects/kanban" },
      { label: "Calendar", to: "/projects/calendar" },
      { label: "Time & Attendance", to: "/projects/time-tracking" },
      { label: "Reports", to: "/projects/reports" },
    ],
  },
  { id: "documents", label: "Document Studio", icon: Palette, to: "/documents" },
  { id: "approvals", label: "Approval Centre", icon: ShieldCheck, to: "/approvals" },
  { id: "infrastructure", label: "Smart Infrastructure", icon: Cpu, to: "/infrastructure" },
  {
    id: "financials",
    label: "Financials",
    icon: Receipt, // Using Receipt icon, can be Wallet or similar
    children: [
      { label: "Dashboard", to: "/financials" },
      { label: "Chart of Accounts", to: "/financials/accounts" },
      { label: "Utilities & Expenses", to: "/financials/expenses" },
      { label: "Profit & Loss", to: "/financials/profit-and-loss" },
      { label: "Balance Sheet", to: "/financials/balance-sheet" },
      { label: "Cash Flow & Cash Analysis", to: "/financials/cash-flow" },
      { label: "Ledger Report", to: "/financials/ledger" },
    ],
  },
  { id: "reports", label: "Reports", icon: BarChart3, to: "/reports" },
  { id: "company", label: "Company", icon: Building2, to: "/company" },
  {
    id: "access",
    label: "Team & Access",
    icon: UserCheck,
    children: [
      { label: "Staff & Users", to: "/settings/users" },
      { label: "Roles & Permissions", to: "/settings/roles" },
      { label: "Audit Trails", to: "/settings/audit" },
    ],
  },
  { 
    id: "settings", 
    label: "Settings", 
    icon: Settings,
    children: [
      { label: "Profile & Preferences", to: "/settings", search: "?tab=account" },
      { label: "System Configuration", to: "/settings", search: "?tab=business" },
      { label: "Financial GL Mapping", to: "/financials/settings" },
    ]
  },
];

// Unused icon hint to satisfy tree-shaking expectations
export const _allIcons = { Layers };
