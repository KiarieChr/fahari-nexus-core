import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";

export const useInfrastructureDashboard = () =>
  useQuery({
    queryKey: ["infra-dashboard"],
    queryFn: async () => (await api.get("/api/v1/integrations/automation/dashboard/")).data,
    refetchInterval: 15000,
  });

export const useAutomationGateways = () =>
  useQuery({
    queryKey: ["infra-gateways"],
    queryFn: async () => (await api.get("/api/v1/integrations/automation/gateways/")).data,
  });

export const useCreateGateway = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: any) => (await api.post("/api/v1/integrations/automation/gateways/", payload)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["infra-gateways"] });
      qc.invalidateQueries({ queryKey: ["infra-dashboard"] });
    },
  });
};

export const useRotateGatewaySecret = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => (await api.post(`/api/v1/integrations/automation/gateways/${id}/rotate_secret/`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["infra-gateways"] }),
  });
};

export const useRevokeGateway = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => (await api.post(`/api/v1/integrations/automation/gateways/${id}/revoke/`)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["infra-gateways"] });
      qc.invalidateQueries({ queryKey: ["infra-dashboard"] });
    },
  });
};

export const useFacilityDevices = (params?: any) =>
  useQuery({
    queryKey: ["infra-devices", params],
    queryFn: async () => (await api.get("/api/v1/integrations/automation/devices/", { params })).data,
  });

export const useCreateDevice = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: any) => (await api.post("/api/v1/integrations/automation/devices/", payload)).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["infra-devices"] });
      qc.invalidateQueries({ queryKey: ["infra-dashboard"] });
    },
  });
};

export const useSendDeviceCommand = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ deviceId, command_type, payload }: { deviceId: number; command_type: string; payload?: any }) =>
      (await api.post(`/api/v1/integrations/automation/devices/${deviceId}/command/`, { command_type, payload })).data,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["infra-commands"] });
      qc.invalidateQueries({ queryKey: ["infra-logs"] });
      qc.invalidateQueries({ queryKey: ["infra-dashboard"] });
    },
  });
};

export const useAutomationRules = () =>
  useQuery({
    queryKey: ["infra-rules"],
    queryFn: async () => (await api.get("/api/v1/integrations/automation/rules/")).data,
  });

export const useCreateAutomationRule = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: any) => (await api.post("/api/v1/integrations/automation/rules/", payload)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["infra-rules"] }),
  });
};

export const useToggleAutomationRule = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => (await api.post(`/api/v1/integrations/automation/rules/${id}/toggle/`)).data,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["infra-rules"] }),
  });
};

export const useAutomationCommands = () =>
  useQuery({
    queryKey: ["infra-commands"],
    queryFn: async () => (await api.get("/api/v1/integrations/automation/commands/")).data,
    refetchInterval: 10000,
  });

export const useAutomationLogs = () =>
  useQuery({
    queryKey: ["infra-logs"],
    queryFn: async () => (await api.get("/api/v1/integrations/automation/logs/")).data,
  });

export const useInfrastructureAnalytics = (params?: { days?: number; kwh_rate?: number; water_rate?: number }) =>
  useQuery({
    queryKey: ["infra-analytics", params],
    queryFn: async () => (await api.get("/api/v1/integrations/automation/analytics/", { params })).data,
  });

export const useDeviceAnalytics = (deviceId: number | null, days = 30) =>
  useQuery({
    queryKey: ["infra-device-analytics", deviceId, days],
    enabled: Boolean(deviceId),
    queryFn: async () =>
      (await api.get(`/api/v1/integrations/automation/devices/${deviceId}/analytics/`, { params: { days } })).data,
  });
