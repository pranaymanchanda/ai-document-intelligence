"use client";
import { useState, useRef } from "react";
import { Search, Zap, X } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { searchApi, getErrorMessage } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { StatusBadge } from "@/components/ui/Badge";
import { formatBytes } from "@/lib/utils";
import Link from "next/link";

type SearchMode = "fulltext" | "semantic";

export function SearchBar() {
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<SearchMode>("fulltext");
  const [submitted, setSubmitted] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ["search", mode, submitted],
    queryFn: async () => {
      if (!submitted || submitted.length < 2) return null;
      if (mode === "fulltext") {
        const { data } = await searchApi.fullText(submitted);
        return data;
      } else {
        const { data } = await searchApi.semantic(submitted);
        return data;
      }
    },
    enabled: !!submitted && submitted.length >= 2,
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim().length >= 2) setSubmitted(query.trim());
  };

  const handleClear = () => {
    setQuery("");
    setSubmitted("");
    inputRef.current?.focus();
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Mode toggle */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setMode("fulltext")}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            mode === "fulltext"
              ? "bg-blue-600 text-white"
              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
          }`}
        >
          <Search className="h-4 w-4" />
          Full-text
        </button>
        <button
          type="button"
          onClick={() => setMode("semantic")}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
            mode === "semantic"
              ? "bg-purple-600 text-white"
              : "bg-gray-100 text-gray-700 hover:bg-gray-200"
          }`}
        >
          <Zap className="h-4 w-4" />
          Semantic (AI)
        </button>
      </div>

      {/* Search form */}
      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              mode === "fulltext"
                ? "Search by keywords…"
                : "Describe what you're looking for…"
            }
            className="w-full pl-9 pr-9 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {query && (
            <button
              type="button"
              onClick={handleClear}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <Button type="submit" disabled={query.trim().length < 2}>
          Search
        </Button>
      </form>

      {/* Results */}
      {isLoading && <div className="flex justify-center py-8"><Spinner /></div>}

      {error && (
        <p className="text-red-500 text-sm">Error: {getErrorMessage(error)}</p>
      )}

      {data && (
        <div>
          <p className="text-sm text-gray-500 mb-3">
            {data.total ?? data.items?.length ?? 0} result(s) for &quot;{submitted}&quot;
          </p>
          <div className="space-y-3">
            {data.items?.map((doc: any) => (
              <Link
                key={doc.id}
                href={`/documents/${doc.id}`}
                className="block bg-white border border-gray-200 rounded-lg p-4 hover:border-blue-400 hover:shadow-sm transition-all"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium text-gray-900">{doc.title}</p>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {doc.similarity !== undefined && (
                      <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">
                        {Math.round(doc.similarity * 100)}% match
                      </span>
                    )}
                    <StatusBadge status={doc.status} />
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-1">{doc.filename} · {formatBytes(doc.file_size)}</p>
                {doc.summary && (
                  <p className="text-sm text-gray-600 mt-2 line-clamp-2">{doc.summary}</p>
                )}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
