import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "./api";

export const useDocumentBranding = () =>
  useQuery({
    queryKey: ["document-branding"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/documents/branding/");
      return data;
    },
  });

export const useUpdateDocumentBranding = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: FormData | Record<string, any>) => {
      const { data } = await api.put("/api/v1/documents/branding/", payload, {
        headers: payload instanceof FormData ? { "Content-Type": "multipart/form-data" } : undefined,
      });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["document-branding"] }),
  });
};

export const useDocumentTemplates = () =>
  useQuery({
    queryKey: ["document-templates"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/documents/templates/");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });

export const useCreateDocumentTemplate = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: any) => {
      const { data } = await api.post("/api/v1/documents/templates/", payload);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["document-templates"] }),
  });
};

export const useUpdateDocumentTemplate = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: { id: number; [k: string]: any }) => {
      const { data } = await api.patch(`/api/v1/documents/templates/${id}/`, payload);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["document-templates"] }),
  });
};

export const usePublishDocumentTemplate = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const { data } = await api.post(`/api/v1/documents/templates/${id}/publish/`);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["document-templates"] }),
  });
};

export const useSetDefaultDocumentTemplate = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const { data } = await api.post(`/api/v1/documents/templates/${id}/set-default/`);
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["document-templates"] }),
  });
};

export const useSeedDefaultTemplates = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data } = await api.post("/api/v1/documents/templates/seed-defaults/");
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["document-templates"] }),
  });
};

export const useDocumentAssets = () =>
  useQuery({
    queryKey: ["document-assets"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/documents/assets/");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });

export const useUploadDocumentAsset = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (formData: FormData) => {
      const { data } = await api.post("/api/v1/documents/assets/", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["document-assets"] }),
  });
};

export const useDeleteDocumentAsset = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      await api.delete(`/api/v1/documents/assets/${id}/`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["document-assets"] }),
  });
};

export const useGeneratedDocuments = () =>
  useQuery({
    queryKey: ["document-generated"],
    queryFn: async () => {
      const { data } = await api.get("/api/v1/documents/generated/");
      return Array.isArray(data) ? data : data?.results || [];
    },
  });
