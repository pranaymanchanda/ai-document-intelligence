"use client";
import Link from "next/link";
import { FileText, Image, Trash2, ExternalLink, Clock } from "lucide-react";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { formatBytes, formatRelativeDate } from "@/lib/utils";
import { useDeleteDocument } from "@/hooks/useDocuments";
import type { Document } from "@/types";

interface DocumentCardProps {
  document: Document;
}

export function DocumentCard({ document }: DocumentCardProps) {
  const deleteMutation = useDeleteDocument();

  const handleDelete = (e: React.MouseEvent) => {
    e.preventDefault();
    if (confirm(`Delete "${document.title}"?`)) {
      deleteMutation.mutate(document.id);
    }
  };

  const FileIcon = document.file_type === "pdf" ? FileText : Image;

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 hover:shadow-md transition-shadow group">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 flex-1 min-w-0">
          <div className="flex-shrink-0 w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center">
            <FileIcon className="h-5 w-5 text-blue-600" />
          </div>
          <div className="flex-1 min-w-0">
            <Link
              href={`/documents/${document.id}`}
              className="text-sm font-semibold text-gray-900 hover:text-blue-600 truncate block"
            >
              {document.title}
            </Link>
            <p className="text-xs text-gray-400 truncate mt-0.5">{document.filename}</p>
          </div>
        </div>
        <StatusBadge status={document.status} />
      </div>

      <div className="mt-4 flex items-center justify-between text-xs text-gray-500">
        <div className="flex items-center gap-3">
          <span>{formatBytes(document.file_size)}</span>
          {document.page_count && <span>{document.page_count} pages</span>}
        </div>
        <div className="flex items-center gap-1">
          <Clock className="h-3 w-3" />
          <span>{formatRelativeDate(document.created_at)}</span>
        </div>
      </div>

      {document.summary && (
        <p className="mt-3 text-xs text-gray-500 line-clamp-2">{document.summary}</p>
      )}

      <div className="mt-4 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
        <Link href={`/documents/${document.id}`} className="flex-1">
          <Button variant="outline" size="sm" className="w-full">
            <ExternalLink className="h-3.5 w-3.5" />
            Open
          </Button>
        </Link>
        <Button
          variant="danger"
          size="sm"
          onClick={handleDelete}
          isLoading={deleteMutation.isPending}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
