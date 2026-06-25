"use client";
import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, X, FileText, Image as ImageIcon } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useUploadDocument } from "@/hooks/useDocuments";
import { formatBytes } from "@/lib/utils";

const ALLOWED_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/tiff",
  "image/bmp",
  "image/gif",
  "image/webp",
];
const MAX_SIZE = 100 * 1024 * 1024;

const schema = z.object({
  title: z.string().min(1, "Title is required").max(500),
});

type FormValues = z.infer<typeof schema>;

export function DocumentUpload() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const uploadMutation = useUploadDocument();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      const f = acceptedFiles[0];
      if (!f) return;
      setFile(f);
      const baseName = f.name.replace(/\.[^/.]+$/, "").replace(/_/g, " ").replace(/-/g, " ");
      setValue("title", baseName, { shouldValidate: true });
    },
    [setValue]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: Object.fromEntries(ALLOWED_TYPES.map((t) => [t, []])),
    maxSize: MAX_SIZE,
    maxFiles: 1,
  });

  const onSubmit = async (values: FormValues) => {
    if (!file) return;
    const fd = new FormData();
    fd.append("title", values.title);
    fd.append("file", file);
    await uploadMutation.mutateAsync(fd);
    router.push("/documents");
  };

  return (
    <div className="max-w-xl mx-auto">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Drop zone */}
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${
            isDragActive
              ? "border-blue-500 bg-blue-50"
              : "border-gray-300 hover:border-blue-400 hover:bg-gray-50"
          }`}
        >
          <input {...getInputProps()} />
          <Upload className="h-10 w-10 text-gray-400 mx-auto mb-3" />
          {isDragActive ? (
            <p className="text-blue-600 font-medium">Drop the file here…</p>
          ) : (
            <>
              <p className="text-gray-700 font-medium">Drag & drop a file, or click to browse</p>
              <p className="text-gray-400 text-sm mt-1">PDF, JPEG, PNG, TIFF, BMP, GIF, WebP — up to 100 MB</p>
            </>
          )}
        </div>

        {/* Selected file */}
        {file && (
          <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
            {file.type === "application/pdf" ? (
              <FileText className="h-6 w-6 text-red-500 flex-shrink-0" />
            ) : (
              <ImageIcon className="h-6 w-6 text-blue-500 flex-shrink-0" />
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{file.name}</p>
              <p className="text-xs text-gray-500">{formatBytes(file.size)}</p>
            </div>
            <button
              type="button"
              onClick={() => setFile(null)}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Title */}
        <Input
          label="Document Title"
          placeholder="Enter a descriptive title"
          error={errors.title?.message}
          {...register("title")}
        />

        <Button
          type="submit"
          className="w-full"
          isLoading={uploadMutation.isPending}
          disabled={!file || uploadMutation.isPending}
        >
          <Upload className="h-4 w-4" />
          Upload Document
        </Button>
      </form>
    </div>
  );
}
