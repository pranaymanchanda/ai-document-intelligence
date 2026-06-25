import { Navbar } from "@/components/layout/Navbar";
import { DocumentUpload } from "@/components/documents/DocumentUpload";

export default function UploadPage() {
  return (
    <>
      <Navbar title="Upload Document" />
      <div className="flex-1 p-6">
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-gray-900">Upload a Document</h2>
          <p className="text-gray-500 text-sm mt-1">
            Supports PDF and image files. OCR and AI summarization will run automatically.
          </p>
        </div>
        <DocumentUpload />
      </div>
    </>
  );
}
