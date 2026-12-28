import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";

export const useLedgers = (params?: any) => {
  return useQuery({
    queryKey: ["ledgers", params],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/accounting/ledgers/", { params });
      return data;
    },
  });
};

// --- Aggregated Financials ---
export const useFinancials = (filters?: any) => {
  return useQuery({
    queryKey: ["financials", filters],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/accounting/transactions/aggregated/", { params: filters });
      return data;
    },
  });
};

export const useVerifyTransaction = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number | string) => {
      const { data } = await api.post(`/api/v1/accounting/transactions/${id}/verify/`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["financials"] });
    },
  });
};

export const useAutopostTransactions = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data } = await api.post(`/api/v1/accounting/transactions/autopost/`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["financials"] });
    },
  });
};

export const useSyncSalesLedger = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data } = await api.post(`/api/v1/accounting/transactions/sync_sales_ledger/`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["financials"] });
    },
  });
};

// --- Financial Reports ---
export const useProfitAndLoss = (period?: string) => {
  return useQuery({
    queryKey: ["profit-and-loss", period],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/accounting/reports/profit-and-loss/", { params: { period } });
      return data;
    },
  });
};

export const useBalanceSheet = (as_of_date?: string) => {
  return useQuery({
    queryKey: ["balance-sheet", as_of_date],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/accounting/reports/balance-sheet/", { params: { as_of_date } });
      return data;
    },
  });
};

export const useLedgerReport = () => {
  return useQuery({
    queryKey: ["ledger-report"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/accounting/reports/ledger/");
      return data;
    },
  });
};

export const useCashFlowStatement = (period?: string) => {
  return useQuery({
    queryKey: ["cash-flow", period],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/accounting/reports/cash-flow/", { params: { period } });
      return data;
    },
  });
};

export const useCashAnalysis = (period?: string) => {
  return useQuery({
    queryKey: ["cash-analysis", period],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/accounting/reports/cash-analysis/", { params: { period } });
      return data;
    },
  });
};
export const useExpenses = (params?: any) => {
  return useQuery({
    queryKey: ["expenses", params],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/accounting/expenses/", { params });
      return data;
    },
  });
};

export const useCreateExpense = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (expenseData: any) => {
      const { data } = await api.post("/api/v1/accounting/expenses/", expenseData);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
    },
  });
};

export const useUpdateExpense = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...updateData }: any) => {
      const { data } = await api.patch(`/api/v1/accounting/expenses/${id}/`, updateData);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
    },
  });
};

// --- Multi-Channel GL Mapping & Automation Config ---
export interface FinancialMappingData {
  id?: number;
  inventory_asset_account?: number | null;
  kitchen_inventory_account?: number | null;
  bar_inventory_account?: number | null;
  wholesale_revenue_account?: number | null;
  retail_revenue_account?: number | null;
  restaurant_revenue_account?: number | null;
  bar_revenue_account?: number | null;
  accommodation_revenue_account?: number | null;
  consulting_revenue_account?: number | null;
  cogs_wholesale_account?: number | null;
  cogs_retail_account?: number | null;
  cogs_food_account?: number | null;
  cogs_bar_account?: number | null;
  subcontractor_cost_account?: number | null;
  write_off_expense_account?: number | null;
  expired_disposal_account?: number | null;
  accounts_payable_account?: number | null;
  accounts_receivable_account?: number | null;
  cash_account?: number | null;
  mpesa_account?: number | null;
  retainer_liability_account?: number | null;
  wht_receivable_account?: number | null;
  wht_payable_account?: number | null;
  auto_post_sales: boolean;
  auto_recognize_cogs: boolean;
  auto_post_grn: boolean;
  auto_post_accommodation: boolean;
  auto_recognize_retainers?: boolean;
  enable_wht_on_invoices?: boolean;

  inventory_asset_account_name?: string;
  kitchen_inventory_account_name?: string;
  bar_inventory_account_name?: string;
  wholesale_revenue_account_name?: string;
  retail_revenue_account_name?: string;
  restaurant_revenue_account_name?: string;
  bar_revenue_account_name?: string;
  accommodation_revenue_account_name?: string;
  consulting_revenue_account_name?: string;
  cogs_wholesale_account_name?: string;
  cogs_retail_account_name?: string;
  cogs_food_account_name?: string;
  cogs_bar_account_name?: string;
  subcontractor_cost_account_name?: string;
  write_off_expense_account_name?: string;
  expired_disposal_account_name?: string;
  accounts_payable_account_name?: string;
  accounts_receivable_account_name?: string;
  cash_account_name?: string;
  mpesa_account_name?: string;
  retainer_liability_account_name?: string;
  wht_receivable_account_name?: string;
  wht_payable_account_name?: string;
}

export const useFinancialMapping = () => {
  return useQuery<FinancialMappingData>({
    queryKey: ["financial-mapping"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/accounting/gl-mapping/current/");
      return data;
    },
  });
};

export const useUpdateFinancialMapping = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (mappingData: Partial<FinancialMappingData>) => {
      const { data } = await api.patch("/api/v1/accounting/gl-mapping/current/", mappingData);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["financial-mapping"] });
      queryClient.invalidateQueries({ queryKey: ["profit-and-loss"] });
      queryClient.invalidateQueries({ queryKey: ["balance-sheet"] });
    },
  });
};

export const useApplyAccountingProfile = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (profile: "retail_wholesale" | "hospitality" | "consultation" | "mixed") => {
      const { data } = await api.post("/api/v1/accounting/gl-mapping/apply-profile/", { profile });
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["financial-mapping"] });
      queryClient.invalidateQueries({ queryKey: ["ledgers"] });
      queryClient.invalidateQueries({ queryKey: ["account-types"] });
      queryClient.invalidateQueries({ queryKey: ["company"] });
    },
  });
};

export const useSyncAccommodationLedger = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data } = await api.post(`/api/v1/accounting/transactions/sync_accommodation_ledger/`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["financials"] });
      queryClient.invalidateQueries({ queryKey: ["profit-and-loss"] });
      queryClient.invalidateQueries({ queryKey: ["balance-sheet"] });
    },
  });
};

// --- Chart of Accounts (Account Types & Ledgers) ---
export interface AccountTypeItem {
  id: number;
  name: string;
  slug?: string;
  parent_type?: number | null;
}

export interface LedgerItem {
  id: number;
  code: string;
  name: string;
  account_type: number;
  account_type_name?: string;
  parent_account?: number | null;
  parent_account_name?: string | null;
  description?: string;
  is_group?: boolean;
  is_system?: boolean;
  total_debit?: string | number;
  total_credit?: string | number;
  balance?: string | number;
  last_update_date?: string | null;
}

export const useAccountTypes = () => {
  return useQuery<AccountTypeItem[]>({
    queryKey: ["account-types"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/accounting/account-types/");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });
};

export const useCreateLedger = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: Partial<LedgerItem>) => {
      const { data } = await api.post("/api/v1/accounting/ledgers/", payload);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ledgers"] });
      queryClient.invalidateQueries({ queryKey: ["balance-sheet"] });
      queryClient.invalidateQueries({ queryKey: ["profit-and-loss"] });
    },
  });
};

export const useUpdateLedger = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: Partial<LedgerItem> & { id: number }) => {
      const { data } = await api.patch(`/api/v1/accounting/ledgers/${id}/`, payload);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ledgers"] });
      queryClient.invalidateQueries({ queryKey: ["balance-sheet"] });
      queryClient.invalidateQueries({ queryKey: ["profit-and-loss"] });
    },
  });
};

export const useDeleteLedger = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const { data } = await api.delete(`/api/v1/accounting/ledgers/${id}/`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ledgers"] });
    },
  });
};

// --- Expense Approve / Reject ---
export const useApproveExpense = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number | string) => {
      const { data } = await api.post(`/api/v1/accounting/expenses/${id}/approve/`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      queryClient.invalidateQueries({ queryKey: ["financials"] });
      queryClient.invalidateQueries({ queryKey: ["profit-and-loss"] });
      queryClient.invalidateQueries({ queryKey: ["balance-sheet"] });
      queryClient.invalidateQueries({ queryKey: ["ledgers"] });
    },
  });
};

export const useRejectExpense = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number | string) => {
      const { data } = await api.post(`/api/v1/accounting/expenses/${id}/reject/`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      queryClient.invalidateQueries({ queryKey: ["financials"] });
    },
  });
};

// --- Supplier Payment Vouchers ---
export const useSupplierVouchers = (params?: any) => {
  return useQuery({
    queryKey: ["supplier-vouchers", params],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/accounting/supplier-vouchers/", { params });
      return Array.isArray(data) ? data : data?.results || [];
    },
  });
};

export const useCreateSupplierVoucher = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: any) => {
      const { data } = await api.post("/api/v1/accounting/supplier-vouchers/", payload);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["supplier-vouchers"] });
      queryClient.invalidateQueries({ queryKey: ["financials"] });
      queryClient.invalidateQueries({ queryKey: ["balance-sheet"] });
      queryClient.invalidateQueries({ queryKey: ["ledgers"] });
    },
  });
};

export const useVoidSupplierVoucher = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number | string) => {
      const { data } = await api.post(`/api/v1/accounting/supplier-vouchers/${id}/void/`);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["supplier-vouchers"] });
      queryClient.invalidateQueries({ queryKey: ["financials"] });
      queryClient.invalidateQueries({ queryKey: ["balance-sheet"] });
      queryClient.invalidateQueries({ queryKey: ["ledgers"] });
    },
  });
};

export async function downloadFinancialPdf(endpoint: string, filename: string, params?: Record<string, any>) {
  const res = await api.get(endpoint, {
    params: { ...params, export: "pdf" },
    responseType: "blob",
  });
  const blob = new Blob([res.data], { type: "application/pdf" });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}

