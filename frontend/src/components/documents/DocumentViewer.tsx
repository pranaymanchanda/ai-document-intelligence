"use client";
import { useState } from "react";
import { Document as PdfDocument, Page, pdfjs } from "react-pdf";
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, RotateCcw, Download } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { AnnotationPanel } from "./AnnotationPanel";
import type { Document } from "@/types";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface DocumentViewerProps {
  document: Document;
  fileUrl: string;
}

export function DocumentViewer({ document, fileUrl }: DocumentViewerProps) {
  const [numPages, setNumPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [scale, setScale] = useState(1.2);
  const [showAnnotations, setShowAnnotations] = useState(true);

  const isImage = document.file_type === "image";

  if (isImage) {
    return (
      <div className="flex h-full">
        <div className="flex-1 flex items-center justify-center bg-gray-100 overflow-auto p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={fileUrl}
            alt={document.title}
            className="max-w-full max-h-full object-contain shadow-lg rounded"
          />
        </div>
        {showAnnotations && (
          <div className="w-72 border-l bg-white flex-shrink-0">
            <AnnotationPanel documentId={document.id} currentPage={1} />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 bg-white border-b shadow-sm">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
            disabled={currentPage <= 1}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm text-gray-600 min-w-[80px] text-center">
            {currentPage} / {numPages || "—"}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCurrentPage((p) => Math.min(numPages, p + 1))}
            disabled={currentPage >= numPages}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" onClick={() => setScale((s) => Math.max(0.5, s - 0.1))}>
            <ZoomOut className="h-4 w-4" />
          </Button>
          <span className="text-xs text-gray-500 min-w-[48px] text-center">
            {Math.round(scale * 100)}%
          </span>
          <Button variant="ghost" size="sm" onClick={() => setScale((s) => Math.min(3, s + 0.1))}>
            <ZoomIn className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setScale(1.2)}>
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowAnnotations((v) => !v)}
          >
            {showAnnotations ? "Hide" : "Show"} Notes
          </Button>
          <a href={fileUrl} download={document.filename}>
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4" />
              Download
            </Button>
          </a>
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-1 overflow-hidden">
        <div className="flex-1 overflow-auto bg-gray-200 flex justify-center py-6">
          <PdfDocument
            file={fileUrl}
            onLoadSuccess={({ numPages: n }) => setNumPages(n)}
            loading={<div className="flex items-center justify-center h-96"><Spinner size="lg" /></div>}
            error={<p className="text-red-500 p-4">Failed to load PDF</p>}
          >
            <Page
              pageNumber={currentPage}
              scale={scale}
              className="shadow-2xl"
              renderTextLayer
              renderAnnotationLayer
            />
          </PdfDocument>
        </div>

        {showAnnotations && (
          <div className="w-72 border-l bg-white flex-shrink-0">
            <AnnotationPanel documentId={document.id} currentPage={currentPage} />
          </div>
        )}
      </div>
    </div>
  );
}
