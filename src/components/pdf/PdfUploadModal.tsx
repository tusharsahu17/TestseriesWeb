'use client';

import { useMemo, useState } from 'react';
import {
  AlertCircle,
  FileUp,
  FolderOpen,
  Loader2,
  Upload,
  X,
} from 'lucide-react';
import { formatFileSize, pdfService } from '../../services/pdfService';
import type { PdfExamFolder } from '../../types/pdf';

interface PdfUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  folders: PdfExamFolder[];
  defaultExamName?: string;
  defaultSubCategoryName?: string;
  onSuccess: () => void;
}

const DEFAULT_EXAMS = ['SSC', 'CG PSC', 'UPSC'];
const DEFAULT_SUBCATEGORIES = ['Notes', 'Question Paper'];

export function PdfUploadModal({
  isOpen,
  onClose,
  folders,
  defaultExamName,
  defaultSubCategoryName,
  onSuccess,
}: PdfUploadModalProps) {
  const examOptions = useMemo(() => {
    const names = folders.map((f) => f.name).filter(Boolean);
    for (const def of DEFAULT_EXAMS) {
      if (!names.some((n) => n.toLowerCase() === def.toLowerCase())) {
        names.push(def);
      }
    }
    return names;
  }, [folders]);

  const [parentCategoryName, setParentCategoryName] = useState(
    defaultExamName || examOptions[0] || 'SSC',
  );
  const [categoryName, setCategoryName] = useState(
    defaultSubCategoryName || 'Notes',
  );
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const subCategoryOptions = useMemo(() => {
    const matchedFolder = folders.find(
      (f) => f.name.toLowerCase() === parentCategoryName.toLowerCase(),
    );
    const names = matchedFolder
      ? matchedFolder.subCategories.map((s) => s.name).filter(Boolean)
      : [];
    for (const def of DEFAULT_SUBCATEGORIES) {
      if (!names.some((n) => n.toLowerCase() === def.toLowerCase())) {
        names.push(def);
      }
    }
    return names;
  }, [folders, parentCategoryName]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a PDF file to upload.');
      return;
    }
    if (!parentCategoryName.trim() || !categoryName.trim()) {
      setError('Please select both an exam folder and a subcategory.');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      await pdfService.uploadPdf({
        file,
        parentCategoryName: parentCategoryName.trim(),
        categoryName: categoryName.trim(),
        title: title.trim() || undefined,
        description: description.trim() || undefined,
      });
      onSuccess();
      onClose();
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Failed to upload PDF document.';
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 bg-slate-900 text-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
              <Upload size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold">Upload Study PDF</h3>
              <p className="text-[11px] text-slate-400">
                Add Notes or Question Paper to an Exam Folder
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              <AlertCircle size={15} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Exam Folder
              </label>
              <div className="relative">
                <FolderOpen
                  size={15}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                />
                <select
                  value={parentCategoryName}
                  onChange={(e) => setParentCategoryName(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                >
                  {examOptions.map((exam) => (
                    <option key={exam} value={exam}>
                      {exam}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Subcategory
              </label>
              <select
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
                className="w-full px-3 py-2 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              >
                {subCategoryOptions.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              PDF File <span className="text-rose-500">*</span>
            </label>
            <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50/70 hover:bg-indigo-50/40 hover:border-indigo-300 px-4 py-5 cursor-pointer transition">
              <FileUp size={24} className="text-indigo-500 mb-1.5" />
              {file ? (
                <div className="text-center">
                  <p className="text-xs font-semibold text-slate-800 truncate max-w-xs">
                    {file.name}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {formatFileSize(file.size)} • Click to change
                  </p>
                </div>
              ) : (
                <div className="text-center">
                  <p className="text-xs font-semibold text-slate-700">
                    Click to choose a PDF file
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Only .pdf files supported
                  </p>
                </div>
              )}
              <input
                type="file"
                accept="application/pdf,.pdf"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="hidden"
              />
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Title <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. SSC CGL Polity Notes"
              className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Description{' '}
              <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief summary of the document..."
              className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !file}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white shadow-sm cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Uploading...</span>
                </>
              ) : (
                <>
                  <Upload size={14} />
                  <span>Upload PDF</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
