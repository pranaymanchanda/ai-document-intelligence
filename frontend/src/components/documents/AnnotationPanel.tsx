"use client";
import { useState } from "react";
import { Plus, Trash2, MessageSquare, Highlighter } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useAnnotations, useCreateAnnotation, useDeleteAnnotation } from "@/hooks/useAnnotations";
import { formatRelativeDate } from "@/lib/utils";
import type { Annotation, AnnotationType } from "@/types";

interface AnnotationPanelProps {
  documentId: string;
  currentPage: number;
}

const ANNOTATION_COLORS = [
  "#FFEB3B", "#4CAF50", "#2196F3", "#F44336", "#FF9800", "#E91E63"
];

export function AnnotationPanel({ documentId, currentPage }: AnnotationPanelProps) {
  const { data: annotations = [], isLoading } = useAnnotations(documentId, currentPage);
  const createMutation = useCreateAnnotation(documentId);
  const deleteMutation = useDeleteAnnotation();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newComment, setNewComment] = useState("");
  const [selectedColor, setSelectedColor] = useState("#FFEB3B");

  const handleAddComment = async () => {
    if (!newComment.trim()) return;
    await createMutation.mutateAsync({
      page_number: currentPage,
      annotation_type: "comment" as AnnotationType,
      content: newComment,
      color: selectedColor,
      position: { x: 0, y: 0, width: 0, height: 0 },
    });
    setNewComment("");
    setIsAddOpen(false);
  };

  const handleDelete = (annotation: Annotation) => {
    if (confirm("Delete this annotation?")) {
      deleteMutation.mutate({ annotationId: annotation.id, documentId });
    }
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex items-center justify-between px-4 py-3 border-b">
        <h3 className="font-semibold text-gray-900 text-sm">
          Annotations {annotations.length > 0 && `(${annotations.length})`}
        </h3>
        <Button size="sm" variant="outline" onClick={() => setIsAddOpen(true)}>
          <Plus className="h-3.5 w-3.5" />
          Add
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {isLoading ? (
          <p className="text-sm text-gray-400 text-center py-8">Loading…</p>
        ) : annotations.length === 0 ? (
          <div className="text-center py-8">
            <MessageSquare className="h-8 w-8 text-gray-300 mx-auto mb-2" />
            <p className="text-sm text-gray-400">No annotations on this page</p>
          </div>
        ) : (
          annotations.map((ann) => (
            <div
              key={ann.id}
              className="bg-gray-50 rounded-lg p-3 border border-gray-200 group"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: ann.color }}
                  />
                  <span className="text-xs font-medium text-gray-600 capitalize">
                    {ann.annotation_type}
                  </span>
                </div>
                <button
                  onClick={() => handleDelete(ann)}
                  className="opacity-0 group-hover:opacity-100 text-gray-400 hover:text-red-500 transition-all"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              {ann.content && (
                <p className="text-sm text-gray-700 mt-2">{ann.content}</p>
              )}
              <p className="text-xs text-gray-400 mt-2">{formatRelativeDate(ann.created_at)}</p>
            </div>
          ))
        )}
      </div>

      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Add Comment">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Color</label>
            <div className="flex gap-2">
              {ANNOTATION_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setSelectedColor(color)}
                  className={`w-7 h-7 rounded-full border-2 transition-transform ${
                    selectedColor === color ? "border-gray-800 scale-125" : "border-transparent"
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Comment</label>
            <textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              rows={4}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Write your comment…"
            />
          </div>
          <div className="flex gap-2 justify-end">
            <Button variant="secondary" onClick={() => setIsAddOpen(false)}>Cancel</Button>
            <Button
              onClick={handleAddComment}
              isLoading={createMutation.isPending}
              disabled={!newComment.trim()}
            >
              Add Comment
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
