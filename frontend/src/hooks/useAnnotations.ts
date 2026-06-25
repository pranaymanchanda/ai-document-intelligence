"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { annotationsApi, getErrorMessage } from "@/lib/api";
import type { Annotation, AnnotationType } from "@/types";

export function useAnnotations(documentId: string, pageNumber?: number) {
  return useQuery<Annotation[]>({
    queryKey: ["annotations", documentId, pageNumber],
    queryFn: async () => {
      const { data } = await annotationsApi.list(documentId, pageNumber);
      return data;
    },
    enabled: !!documentId,
  });
}

export function useCreateAnnotation(documentId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: {
      page_number: number;
      annotation_type: AnnotationType;
      content?: string;
      color?: string;
      position: object;
    }) => annotationsApi.create(documentId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["annotations", documentId] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export function useUpdateAnnotation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      annotationId,
      documentId,
      data,
    }: {
      annotationId: string;
      documentId: string;
      data: { content?: string; color?: string; position?: object };
    }) => annotationsApi.update(annotationId, data),
    onSuccess: (_, { documentId }) => {
      queryClient.invalidateQueries({ queryKey: ["annotations", documentId] });
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export function useDeleteAnnotation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ annotationId, documentId }: { annotationId: string; documentId: string }) =>
      annotationsApi.delete(annotationId),
    onSuccess: (_, { documentId }) => {
      queryClient.invalidateQueries({ queryKey: ["annotations", documentId] });
      toast.success("Annotation deleted.");
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
    },
  });
}
