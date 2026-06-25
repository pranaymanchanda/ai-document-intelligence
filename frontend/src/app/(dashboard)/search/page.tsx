import { Navbar } from "@/components/layout/Navbar";
import { SearchBar } from "@/components/search/SearchBar";

export default function SearchPage() {
  return (
    <>
      <Navbar title="Search" />
      <div className="flex-1 p-6 overflow-auto">
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-gray-900">Search Documents</h2>
          <p className="text-gray-500 text-sm mt-1">
            Use full-text search for keyword matching, or semantic search to find documents by meaning.
          </p>
        </div>
        <SearchBar />
      </div>
    </>
  );
}
