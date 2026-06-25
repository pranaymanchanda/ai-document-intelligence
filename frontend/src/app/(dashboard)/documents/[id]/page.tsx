"use client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Brain, RefreshCw, Pencil, Check, X } from "lucide-react";
import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/Badge";
import { Spinner, PageLoader } from "@/components/ui/Spinner";
import { DocumentViewer } from "@/components/documents/DocumentViewer";
import {
  useDocument,
  useDocumentUrl,
  useSummarizeDocument,
  useAskDocument,
  useUpdateDocument,
} from "@/hooks/useDocuments";
import { formatBytes, formatDate } from "@/lib/utils";

export default function DocumentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const { data: document, isLoading } = useDocument(id);
  const { data: urlData } = useDocumentUrl(id);
  const summarizeMutation = useSummarizeDocument();
  const askMutation = useAskDocument();
  const updateMutation = useUpdateDocument();

  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [activeTab, setActiveTab] = useState<"view" | "text" | "summary" | "qa">("view");

  if (isLoading) return <PageLoader />;
  if (!document) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <p className="text-gray-500">Document not found.</p>
        <Button onClick={() => router.back()} variant="outline">Go back</Button>
      </div>
    );
  }

  const handleSaveTitle = () => {
    if (editTitle.trim() && editTitle !== document.title) {
      updateMutation.mutate({ id, data: { title: editTitle } });
    }
    setIsEditingTitle(false);
  };

  const handleAsk = async () => {
    if (!question.trim()) return;
    const { data } = await askMutation.mutateAsync({ id, question });
    setAnswer(data.answer);
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <Navbar />
      <div className="flex items-center gap-3 px-6 py-3 bg-white border-b">
        <Link href="/documents">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>

        {isEditingTitle ? (
          <div className="flex items-center gap-2 flex-1">
            <input
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="border border-blue-400 rounded px-2 py-1 text-sm flex-1 max-w-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              autoFocus
              onKeyDown={(e) => { if (e.key === "Enter") handleSaveTitle(); if (e.key === "Escape") setIsEditingTitle(false); }}
            />
            <Button size="sm" onClick={handleSaveTitle}><Check className="h-3.5 w-3.5" /></Button>
            <Button size="sm" variant="ghost" onClick={() => setIsEditingTitle(false)}><X className="h-3.5 w-3.5" /></Button>
          </div>
        ) : (
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <h1 className="font-semibold text-gray-900 truncate">{document.title}</h1>
            <button onClick={() => { setEditTitle(document.title); setIsEditingTitle(true); }} className="text-gray-400 hover:text-gray-600 flex-shrink-0">
              <Pencil className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <div className="flex items-center gap-3 flex-shrink-0">
          <StatusBadge status={document.status} />
          <span className="text-xs text-gray-400">{formatBytes(document.file_size)}</span>
          {document.page_count && <span className="text-xs text-gray-400">{document.page_count}p</span>}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 px-6 py-2 bg-white border-b">
        {(["view", "text", "summary", "qa"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium capitalize transition-colors ${
              activeTab === tab ? "bg-blue-600 text-white" : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            {tab === "qa" ? "Q&A" : tab}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {activeTab === "view" && urlData && (
          <DocumentViewer document={document} fileUrl={urlData.url} />
        )}

        {activeTab === "view" && !urlData && (
          <div className="flex items-center justify-center h-full">
            <Spinner size="lg" />
          </div>
        )}

        {activeTab === "text" && (
          <div className="h-full overflow-auto p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Extracted Text</h3>
            {document.extracted_text ? (
              <pre className="whitespace-pre-wrap text-sm text-gray-700 font-mono bg-gray-50 rounded-lg p-4 border">
                {document.extracted_text}
              </pre>
            ) : (
              <p className="text-gray-400 italic">
                {document.status === "ready" ? "No text extracted." : "Text extraction in progress…"}
              </p>
            )}
          </div>
        )}

        {activeTab === "summary" && (
          <div className="h-full overflow-auto p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900">AI Summary</h3>
              <Button
                size="sm"
                onClick={() => summarizeMutation.mutate({ id })}
                isLoading={summarizeMutation.isPending}
                disabled={!document.extracted_text}
              >
                <Brain className="h-4 w-4" />
                {document.summary ? "Re-generate" : "Generate"}
              </Button>
            </div>
            {document.summary ? (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-5 text-sm text-gray-700 leading-relaxed">
                {document.summary}
              </div>
            ) : (
              <p className="text-gray-400 italic">
                {!document.extracted_text
                  ? "Wait for text extraction to finish."
                  : "Click 'Generate' to create an AI summary."}
              </p>
            )}
          </div>
        )}

        {activeTab === "qa" && (
          <div className="h-full overflow-auto p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Ask a Question</h3>
            {!document.extracted_text ? (
              <p className="text-gray-400 italic">Text extraction must complete first.</p>
            ) : (
              <div className="space-y-4 max-w-2xl">
                <div className="flex gap-2">
                  <input
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Ask anything about this document…"
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    onKeyDown={(e) => { if (e.key === "Enter") handleAsk(); }}
                  />
                  <Button onClick={handleAsk} isLoading={askMutation.isPending} disabled={!question.trim()}>
                    Ask
                  </Button>
                </div>
                {answer && (
                  <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-sm text-gray-700 leading-relaxed">
                    <p className="font-medium text-green-800 mb-2">Answer:</p>
                    {answer}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
