"use client";
import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { documentsApi, getErrorMessage } from "@/lib/api";
import type { Document, DocumentDetail, DocumentListResponse } from "@/types";

export function useDocuments(params?: { page?: number; size?: number; status_filter?: string }) {
  return useQuery<DocumentListResponse>({
    queryKey: ["documents", params],
    queryFn: async () => {
      const { data } = await documentsApi.list(params);
      return data;
    },
  });
}

export function useDocument(id: string) {
  return useQuery<DocumentDetail>({
    queryKey: ["documents", id],
    queryFn: async () => {
      const { data } = await documentsApi.get(id);
      return data;
    },
    enabled: !!id,
  });
}

export function useDocumentUrl(id: string) {
  return useQuery<{ url: string; expires_in: number }>({
    queryKey: ["documents", id, "url"],
    queryFn: async () => {
      const { data } = await documentsApi.getUrl(id);
      return data;
    },
    enabled: !!id,
    staleTime: 50 * 60 * 1000,
  });
}

export function useUploadDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (formData: FormData) => documentsApi.upload(formData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["documents"] });
      toast.success("Document uploaded! Processing started.");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export function useUpdateDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: { title?: string; summary?: string } }) =>
      documentsApi.update(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ["documents", id] });
      queryClient.invalidateQueries({ queryKey: ["documents"] });
      toast.success("Document updated.");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export function useDeleteDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => documentsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["documents"] });
      toast.success("Document deleted.");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export function useSummarizeDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, prompt }: { id: string; prompt?: string }) =>
      documentsApi.summarize(id, prompt),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ["documents", id] });
      toast.success("Summary generated.");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export function useAskDocument() {
  return useMutation({
    mutationFn: ({ id, question }: { id: string; question: string }) =>
      documentsApi.ask(id, question),
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}
