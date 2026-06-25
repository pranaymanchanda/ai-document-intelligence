"use client";
import { FileText, Clock, CheckCircle, AlertCircle, Upload, Search } from "lucide-react";
import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { DocumentCard } from "@/components/documents/DocumentCard";
import { useDocuments } from "@/hooks/useDocuments";
import { useAuth } from "@/hooks/useAuth";
import type { DocumentStatus } from "@/types";

const STATUS_ICONS: Record<DocumentStatus, React.ElementType> = {
  pending: Clock,
  processing: Clock,
  ready: CheckCircle,
  failed: AlertCircle,
};

export default function DashboardPage() {
  const { user } = useAuth();
  const { data, isLoading } = useDocuments({ size: 6 });

  const stats = data
    ? {
        total: data.total,
        ready: data.items.filter((d) => d.status === "ready").length,
        processing: data.items.filter((d) => d.status === "processing" || d.status === "pending").length,
        failed: data.items.filter((d) => d.status === "failed").length,
      }
    : { total: 0, ready: 0, processing: 0, failed: 0 };

  return (
    <>
      <Navbar title="Dashboard" />
      <div className="flex-1 p-6 overflow-auto">
        {/* Welcome */}
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-900">
            Welcome back, {user?.full_name?.split(" ")[0]} 👋
          </h2>
          <p className="text-gray-500 mt-1">Here&apos;s an overview of your documents.</p>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[
            { label: "Total Documents", value: data?.total ?? 0, icon: FileText, color: "blue" },
            { label: "Ready", value: stats.ready, icon: CheckCircle, color: "green" },
            { label: "Processing", value: stats.processing, icon: Clock, color: "yellow" },
            { label: "Failed", value: stats.failed, icon: AlertCircle, color: "red" },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">{label}</p>
                <div className={`w-9 h-9 bg-${color}-50 rounded-lg flex items-center justify-center`}>
                  <Icon className={`h-5 w-5 text-${color}-600`} />
                </div>
              </div>
              <p className="text-3xl font-bold text-gray-900 mt-2">{value}</p>
            </div>
          ))}
        </div>

        {/* Quick actions */}
        <div className="flex gap-3 mb-8">
          <Link href="/documents/upload">
            <Button>
              <Upload className="h-4 w-4" />
              Upload Document
            </Button>
          </Link>
          <Link href="/search">
            <Button variant="outline">
              <Search className="h-4 w-4" />
              Search
            </Button>
          </Link>
        </div>

        {/* Recent documents */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Recent Documents</h3>
            <Link href="/documents" className="text-sm text-blue-600 hover:underline">
              View all
            </Link>
          </div>

          {isLoading ? (
            <div className="flex justify-center py-10">
              <Spinner />
            </div>
          ) : data?.items.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-xl border border-dashed border-gray-300">
              <FileText className="h-10 w-10 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500 font-medium">No documents yet</p>
              <p className="text-gray-400 text-sm mt-1">Upload your first document to get started</p>
              <Link href="/documents/upload" className="mt-4 inline-block">
                <Button size="sm">
                  <Upload className="h-4 w-4" />
                  Upload
                </Button>
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {data?.items.map((doc) => (
                <DocumentCard key={doc.id} document={doc} />
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
