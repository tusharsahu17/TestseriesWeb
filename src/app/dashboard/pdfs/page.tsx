"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  ChevronRight,
  Download,
  ExternalLink,
  Eye,
  FileQuestion,
  FileText,
  FolderOpen,
  Loader2,
  NotebookPen,
  Search,
  X,
} from "lucide-react";
import {
  examPdfService,
  formatBytes,
  formatDate,
  type StudentExamCategory,
  type StudentExamPdf,
  type StudentPdfSubcategory,
} from "../../../services/examPdfService";

function getCategoryAccent(name: string) {
  const upper = name.toUpperCase();
  if (upper.includes("SSC")) {
    return "from-indigo-500 to-blue-600 shadow-indigo-200";
  }
  if (upper.includes("RAILWAY") || upper.includes("RRB")) {
    return "from-emerald-500 to-teal-600 shadow-emerald-200";
  }
  if (
    upper.includes("BANK") ||
    upper.includes("IBPS") ||
    upper.includes("SBI")
  ) {
    return "from-amber-500 to-orange-600 shadow-amber-200";
  }
  return "from-purple-500 to-violet-600 shadow-purple-200";
}

function StudyMaterialsContent() {
  const [categories, setCategories] = useState<StudentExamCategory[]>([]);
  const [selectedCategory, setSelectedCategory] =
    useState<StudentExamCategory | null>(null);
  const [subcategories, setSubcategories] = useState<StudentPdfSubcategory[]>(
    [],
  );
  const [selectedSubcategory, setSelectedSubcategory] =
    useState<StudentPdfSubcategory | null>(null);

  const [pdfs, setPdfs] = useState<StudentExamPdf[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOption, setSortOption] = useState<
    "uploaded_at:DESC" | "uploaded_at:ASC" | "title:ASC"
  >("uploaded_at:DESC");

  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadingSubcategories, setLoadingSubcategories] = useState(false);
  const [loadingPdfs, setLoadingPdfs] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [previewPdf, setPreviewPdf] = useState<StudentExamPdf | null>(null);

  const loadCategories = useCallback(async () => {
    setLoadingCategories(true);
    setError(null);
    try {
      const data = await examPdfService.getCategories();
      setCategories(data);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load study material categories",
      );
    } finally {
      setLoadingCategories(false);
    }
  }, []);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  const loadPdfsForSubcategory = useCallback(
    async (
      categoryId: number,
      subcategoryId: number,
      search = "",
      sort = sortOption,
    ) => {
      setLoadingPdfs(true);
      setError(null);
      try {
        const [sortBy, order] = sort.split(":") as [string, "ASC" | "DESC"];
        const res = await examPdfService.getPdfs({
          categoryId,
          subcategoryId,
          search: search.trim() || undefined,
          sortBy,
          order,
          limit: 100,
        });
        setPdfs(res.pdfs);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to load PDFs");
        setPdfs([]);
      } finally {
        setLoadingPdfs(false);
      }
    },
    [sortOption],
  );

  const handleSelectCategory = async (category: StudentExamCategory) => {
    setSelectedCategory(category);
    setSelectedSubcategory(null);
    setPdfs([]);
    setSearchQuery("");
    setLoadingSubcategories(true);
    setError(null);
    try {
      const res = await examPdfService.getCategorySubcategories(category.id);
      setSubcategories(res.subcategories);
      if (res.subcategories.length > 0) {
        const firstSub = res.subcategories[0];
        setSelectedSubcategory(firstSub);
        await loadPdfsForSubcategory(category.id, firstSub.id, "", sortOption);
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Failed to load subcategories",
      );
    } finally {
      setLoadingSubcategories(false);
    }
  };

  const handleSelectSubcategory = async (sub: StudentPdfSubcategory) => {
    if (!selectedCategory) return;
    setSelectedSubcategory(sub);
    await loadPdfsForSubcategory(
      selectedCategory.id,
      sub.id,
      searchQuery,
      sortOption,
    );
  };

  const handleBackToCategories = () => {
    setSelectedCategory(null);
    setSelectedSubcategory(null);
    setSubcategories([]);
    setPdfs([]);
    setSearchQuery("");
    setError(null);
  };

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.description && c.description.toLowerCase().includes(q)),
    );
  }, [categories, searchQuery]);

  const filteredPdfs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? pdfs.filter(
          (p) =>
            p.title.toLowerCase().includes(q) ||
            (p.description && p.description.toLowerCase().includes(q)) ||
            p.originalName.toLowerCase().includes(q),
        )
      : [...pdfs];

    list.sort((a, b) => {
      if (sortOption === "title:ASC") return a.title.localeCompare(b.title);
      if (sortOption === "uploaded_at:ASC") {
        return (
          new Date(a.uploadedAt).getTime() - new Date(b.uploadedAt).getTime()
        );
      }
      return (
        new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime()
      );
    });
    return list;
  }, [pdfs, searchQuery, sortOption]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3">
        {selectedCategory && (
          <div>
            <button
              onClick={handleBackToCategories}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="w-4 h-4" />
              Go Back
            </button>
          </div>
        )}
        <div>
          {/* <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <button
              onClick={handleBackToCategories}
              className="hover:text-indigo-600 font-medium"
            >
              Study Materials
            </button>
            {selectedCategory && (
              <>
                <ChevronRight className="w-3.5 h-3.5" />
                <span className="text-slate-800 font-semibold">
                  {selectedCategory.name}
                </span>
              </>
            )}
            {selectedSubcategory && (
              <>
                <ChevronRight className="w-3.5 h-3.5" />
                <span className="text-indigo-600 font-semibold">
                  {selectedSubcategory.name}
                </span>
              </>
            )}
          </div> */}
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2.5">
            <BookOpen className="w-6 h-6 text-indigo-600" />
            {selectedCategory
              ? `${selectedCategory.name} — Study Materials`
              : "Study Materials & PDF Library"}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {selectedCategory
              ? "Switch between Notes and Question Papers to view or download PDFs."
              : "Select an exam category to browse Notes and Question Papers."}
          </p>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2.5 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Search & Sort Bar */}

      {/* Step 1: Exam Categories Grid */}
      {!selectedCategory && (
        <>
          {loadingCategories ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
            </div>
          ) : filteredCategories.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-slate-200">
              <FolderOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-slate-800">
                No exam categories available
              </h3>
              <p className="text-sm text-slate-500 mt-1">
                Check back soon for new study materials and question papers.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredCategories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => void handleSelectCategory(cat)}
                  className="text-left group bg-white rounded-2xl border border-slate-200 p-5 hover:border-indigo-300 hover:shadow-md transition-all"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`w-12 h-12 rounded-xl bg-gradient-to-br ${getCategoryAccent(
                        cat.name,
                      )} text-white flex items-center justify-center shadow-sm`}
                    >
                      <BookOpen className="w-6 h-6" />
                    </div>
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                      {cat.totalPdfCount} PDFs
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-900 mt-4 group-hover:text-indigo-600 transition-colors">
                    {cat.name}
                  </h3>
                  {cat.description && (
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                      {cat.description}
                    </p>
                  )}

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <NotebookPen className="w-3.5 h-3.5 text-indigo-500" />
                      Notes ({cat.notesCount})
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <FileQuestion className="w-3.5 h-3.5 text-emerald-500" />
                      Question Papers ({cat.questionPapersCount})
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {/* Step 2 & 3: Subcategory Tabs & PDFs */}
      {selectedCategory && (
        <div className="space-y-5">
          {loadingSubcategories ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
            </div>
          ) : (
            <div className="flex flex-wrap gap-3">
              {subcategories.map((sub) => {
                const isSelected = sub.id === selectedSubcategory?.id;
                const Icon = sub.slug === "notes" ? NotebookPen : FileQuestion;
                return (
                  <button
                    key={sub.id}
                    onClick={() => void handleSelectSubcategory(sub)}
                    className={`flex items-center gap-2.5 px-5 py-3 rounded-xl border text-sm font-semibold transition-all ${
                      isSelected
                        ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{sub.name}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs ${
                        isSelected
                          ? "bg-white/20 text-white"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {sub.pdfCount}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {loadingPdfs ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-7 h-7 animate-spin text-indigo-600" />
            </div>
          ) : filteredPdfs.length === 0 ? (
            <div className="text-center py-16 bg-white rounded-2xl border border-slate-200">
              <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-slate-800">
                No PDFs in {selectedCategory.name} → {selectedSubcategory?.name}
              </h3>
              <p className="text-sm text-slate-500 mt-1">
                {searchQuery
                  ? "Try clearing your search query."
                  : "Documents uploaded by admin will appear here."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredPdfs.map((pdf) => (
                <div
                  key={pdf.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between hover:border-indigo-200 hover:shadow-sm transition-all"
                >
                  <div>
                    <div className="flex items-start gap-3">
                      <div className="w-11 h-11 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                        <FileText className="w-6 h-6" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-semibold text-slate-900 line-clamp-2">
                          {pdf.title}
                        </h3>
                        <p className="text-xs text-slate-500 mt-1 truncate">
                          {pdf.originalName}
                        </p>
                      </div>
                    </div>
                    {pdf.description && (
                      <p className="text-xs text-slate-600 mt-3 line-clamp-2">
                        {pdf.description}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>{formatBytes(pdf.fileSize)}</span>
                      <span>{formatDate(pdf.uploadedAt)}</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setPreviewPdf(pdf)}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        View PDF
                      </button>
                      <a
                        href={examPdfService.getDownloadUrl(pdf.id)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* PDF Preview Modal */}
      {previewPdf && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
              <div className="min-w-0">
                <h3 className="font-semibold text-slate-900 truncate">
                  {previewPdf.title}
                </h3>
                <p className="text-xs text-slate-500">
                  {previewPdf.categoryName} → {previewPdf.subcategoryName} ·{" "}
                  {formatBytes(previewPdf.fileSize)}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={examPdfService.getViewUrl(previewPdf.id)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Open Tab
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href={examPdfService.getDownloadUrl(previewPdf.id)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-xs font-medium text-white hover:bg-indigo-700"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download
                </a>
                <button
                  onClick={() => setPreviewPdf(null)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <iframe
              src={examPdfService.getViewUrl(previewPdf.id)}
              title={previewPdf.title}
              className="w-full h-[76vh] bg-slate-100"
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default function PdfsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center min-h-[60vh]">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        </div>
      }
    >
      <StudyMaterialsContent />
    </Suspense>
  );
}
