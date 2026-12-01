import apiClient, { getData } from './apiClient';
import { ENDPOINTS } from '../constants/apiEndpoints';
import type {
  GetPdfCategoriesParams,
  GetPdfsParams,
  PdfCategory,
  PdfDocument,
  PdfExamFolder,
  PdfFolderPdfsResponse,
  PdfListResponse,
  PdfPaginationMeta,
  PdfSubCategory,
  UploadPdfPayload,
} from '../types/pdf';

type RawRecord = Record<string, unknown>;

const asRecord = (val: unknown): RawRecord =>
  val && typeof val === 'object' && !Array.isArray(val) ? (val as RawRecord) : {};

const asString = (val: unknown, fallback = ''): string => {
  if (typeof val === 'string') return val;
  if (typeof val === 'number' && !Number.isNaN(val)) return String(val);
  return fallback;
};

const asNumber = (val: unknown, fallback = 0): number => {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim() !== '') {
    const parsed = Number(val);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
};

const getBaseUrl = (): string => {
  const envUrl = process.env.NEXT_PUBLIC_BASE_URL || '';
  return envUrl.replace(/\/+$/, '');
};

/**
 * Normalizes raw PDF document data from various backend response representations
 * (both snake_case from DB rows and camelCase from controller responses).
 */
export const normalizePdfDocument = (raw: unknown): PdfDocument => {
  const r = asRecord(raw);

  const id = asNumber(r.id, 0);
  const categoryId = asNumber(r.category_id ?? r.categoryId, 0);

  const rawCat = asRecord(r.category);
  const categoryName =
    asString(rawCat.name) ||
    asString(r.category_name) ||
    asString(r.categoryName) ||
    'General';

  const category = {
    id: asNumber(rawCat.id, categoryId),
    name: categoryName,
  };

  const title = asString(r.title) || asString(r.original_name) || asString(r.originalName) || 'Untitled Document';
  const description = r.description ? asString(r.description) : null;
  const fileName = asString(r.file_name) || asString(r.fileName) || '';
  const originalName = asString(r.original_name) || asString(r.originalName) || fileName || 'document.pdf';
  const filePath = asString(r.file_path) || asString(r.filePath) || '';
  const fileUrl = asString(r.file_url) || asString(r.fileUrl) || '';
  const fileSize = asNumber(r.file_size ?? r.fileSize, 0);
  const mimeType = asString(r.mime_type) || asString(r.mimeType) || 'application/pdf';
  const createdAt = asString(r.created_at) || asString(r.createdAt) || new Date().toISOString();
  const updatedAt = asString(r.updated_at) || asString(r.updatedAt) || undefined;

  const baseUrl = getBaseUrl();
  const resolveUrl = (rawUrl: string): string => {
    if (!rawUrl) return '';
    return rawUrl.startsWith('http')
      ? rawUrl
      : `${baseUrl}${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`;
  };

  let fullUrl = asString(r.fullUrl) || asString(r.full_url);
  if (!fullUrl && fileUrl) {
    fullUrl = resolveUrl(fileUrl);
  }

  const rawViewFullUrl = asString(r.viewFullUrl) || asString(r.view_full_url);
  const viewFullUrl = rawViewFullUrl ? resolveUrl(rawViewFullUrl) : null;

  const rawDownloadFullUrl = asString(r.downloadFullUrl) || asString(r.download_full_url);
  const downloadFullUrl = rawDownloadFullUrl ? resolveUrl(rawDownloadFullUrl) : null;

  return {
    id,
    categoryId,
    categoryName,
    category,
    title,
    description,
    fileName,
    originalName,
    filePath,
    fileUrl,
    fileSize,
    mimeType,
    createdAt,
    updatedAt,
    fullUrl: fullUrl || null,
    viewFullUrl,
    downloadFullUrl,
  };
};

/**
 * Normalizes raw category data
 */
export const normalizePdfCategory = (raw: unknown): PdfCategory => {
  const r = asRecord(raw);

  const id = asNumber(r.id, 0);
  const name = asString(r.name, 'Untitled Category');
  const description = r.description ? asString(r.description) : null;
  const createdAt = asString(r.created_at) || asString(r.createdAt) || undefined;
  const updatedAt = asString(r.updated_at) || asString(r.updatedAt) || undefined;

  const rawPdfs = Array.isArray(r.pdfs) ? r.pdfs : [];
  const pdfs = rawPdfs.map(normalizePdfDocument);
  const pdfCount = asNumber(r.pdfCount ?? r.pdf_count, pdfs.length);

  return {
    id,
    name,
    description,
    createdAt,
    updatedAt,
    pdfCount,
    pdfs,
  };
};

/**
 * Normalizes raw subcategory data inside an exam folder
 */
export const normalizePdfSubCategory = (raw: unknown): PdfSubCategory => {
  const r = asRecord(raw);
  const id = asNumber(r.id, 0);
  const name = asString(r.name, 'Untitled Subcategory');
  const description = r.description ? asString(r.description) : null;
  const parentIdRaw = r.parentId ?? r.parent_id;
  const parentId = parentIdRaw !== undefined && parentIdRaw !== null ? asNumber(parentIdRaw, 0) : null;
  const rawPdfs = Array.isArray(r.pdfs) ? r.pdfs : [];
  const pdfs = rawPdfs.length > 0 ? rawPdfs.map(normalizePdfDocument) : undefined;
  const pdfCount = asNumber(r.pdfCount ?? r.pdf_count, pdfs ? pdfs.length : 0);

  return {
    id,
    name,
    description,
    parentId,
    pdfCount,
    pdfs,
    createdAt: asString(r.created_at) || asString(r.createdAt) || undefined,
    updatedAt: asString(r.updated_at) || asString(r.updatedAt) || undefined,
  };
};

/**
 * Normalizes raw exam folder data (e.g. SSC, CG PSC, UPSC) with subCategories
 */
export const normalizePdfExamFolder = (raw: unknown): PdfExamFolder => {
  const r = asRecord(raw);
  const id = asNumber(r.id, 0);
  const name = asString(r.name, 'Untitled Exam');
  const description = r.description ? asString(r.description) : null;

  const rawSubs = Array.isArray(r.subCategories)
    ? r.subCategories
    : Array.isArray(r.sub_categories)
      ? r.sub_categories
      : Array.isArray(r.children)
        ? r.children
        : [];

  const subCategories = rawSubs.map(normalizePdfSubCategory);
  const computedSubCount = subCategories.reduce((sum, sub) => sum + (sub.pdfCount || 0), 0);
  const pdfCount = asNumber(r.pdfCount ?? r.pdf_count, computedSubCount);

  return {
    id,
    name,
    description,
    pdfCount,
    subCategories,
    createdAt: asString(r.created_at) || asString(r.createdAt) || undefined,
    updatedAt: asString(r.updated_at) || asString(r.updatedAt) || undefined,
  };
};

export const pdfService = {
  /**
   * Get all PDF categories with nested PDFs and pdfCount
   * GET /api/pdf-categories
   */
  async getAllCategories(params: GetPdfCategoriesParams = {}): Promise<PdfCategory[]> {
    const raw = await getData(ENDPOINTS.PDF_CATEGORIES, params as Record<string, unknown>);
    const rec = asRecord(raw);

    let list: unknown[] = [];
    if (Array.isArray(raw)) {
      list = raw;
    } else if (Array.isArray(rec.data)) {
      list = rec.data;
    } else if (Array.isArray(rec.categories)) {
      list = rec.categories;
    }

    return list.map(normalizePdfCategory);
  },

  /**
   * Get a single category by ID with its nested PDFs
   * GET /api/pdf-categories/:id
   */
  async getCategoryById(id: number | string): Promise<PdfCategory> {
    const raw = await getData(`${ENDPOINTS.PDF_CATEGORIES}/${id}`);
    const rec = asRecord(raw);
    const target = rec.data ? rec.data : rec;
    return normalizePdfCategory(target);
  },

  /**
   * Get all PDFs belonging to a specific category
   * GET /api/pdf-categories/:id/pdfs
   */
  async getCategoryPdfs(
    categoryId: number | string,
  ): Promise<{ category: { id: number; name: string }; count: number; pdfs: PdfDocument[] }> {
    const raw = await getData(`${ENDPOINTS.PDF_CATEGORIES}/${categoryId}/pdfs`);
    const rec = asRecord(raw);

    const catRec = asRecord(rec.category);
    const category = {
      id: asNumber(catRec.id, Number(categoryId)),
      name: asString(catRec.name, 'Category'),
    };

    let list: unknown[] = [];
    if (Array.isArray(rec.data)) {
      list = rec.data;
    } else if (Array.isArray(raw)) {
      list = raw;
    }

    const pdfs = list.map(normalizePdfDocument);
    const count = asNumber(rec.count, pdfs.length);

    return { category, count, pdfs };
  },

  /**
   * Fetch Exam Folders & Subcategories (SSC, CG PSC, UPSC -> Notes, Question Paper)
   * GET /api/pdfs
   */
  async getExamFolders(): Promise<PdfExamFolder[]> {
    const raw = await getData(ENDPOINTS.PDFS);
    const rec = asRecord(raw);

    let list: unknown[] = [];
    if (Array.isArray(raw)) {
      list = raw;
    } else if (Array.isArray(rec.data)) {
      list = rec.data;
    } else if (Array.isArray(rec.folders)) {
      list = rec.folders;
    }

    return list.map(normalizePdfExamFolder);
  },

  /**
   * Fetch PDFs inside a clicked subcategory
   * GET /api/pdfs?folderId={subCategoryId}
   */
  async getPdfsByFolder(folderId: number | string): Promise<PdfFolderPdfsResponse> {
    const raw = await getData(ENDPOINTS.PDFS, { folderId });
    const rec = asRecord(raw);

    const list = Array.isArray(rec.data)
      ? rec.data
      : Array.isArray(raw)
        ? raw
        : Array.isArray(rec.pdfs)
          ? rec.pdfs
          : [];

    const data = list.map(normalizePdfDocument);
    const count = asNumber(rec.count, data.length);

    const rawFolder = asRecord(rec.folder);
    const folder =
      Object.keys(rawFolder).length > 0
        ? {
            id: asNumber(rawFolder.id, Number(folderId)),
            name: asString(rawFolder.name, 'Subcategory'),
            parentId:
              rawFolder.parentId !== undefined || rawFolder.parent_id !== undefined
                ? asNumber(rawFolder.parentId ?? rawFolder.parent_id, 0)
                : null,
            parentName:
              asString(rawFolder.parentName) || asString(rawFolder.parent_name) || null,
          }
        : null;

    return {
      success: typeof rec.success === 'boolean' ? rec.success : true,
      folder,
      count,
      data,
    };
  },

  /**
   * Upload a PDF into Exam > Subcategory (Admin)
   * POST /api/pdfs (multipart/form-data)
   */
  async uploadPdf(payload: UploadPdfPayload): Promise<PdfDocument> {
    const formData = new FormData();
    formData.append('file', payload.file);

    if (payload.categoryId !== undefined && payload.categoryId !== '') {
      formData.append('categoryId', String(payload.categoryId));
    }
    if (payload.parentCategoryName) {
      formData.append('parentCategoryName', payload.parentCategoryName);
    }
    if (payload.categoryName) {
      formData.append('categoryName', payload.categoryName);
    }
    if (payload.title?.trim()) {
      formData.append('title', payload.title.trim());
    }
    if (payload.description?.trim()) {
      formData.append('description', payload.description.trim());
    }

    const response = await apiClient.post(ENDPOINTS.PDFS, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    const rec = asRecord(response.data);
    const target = rec.data ? rec.data : rec;
    return normalizePdfDocument(target);
  },

  /**
   * Get all PDFs with optional filtering, search, and pagination
   * GET /api/pdfs
   */
  async getAllPdfs(params: GetPdfsParams = {}): Promise<PdfListResponse> {
    const raw = await getData(ENDPOINTS.PDFS, params as Record<string, unknown>);
    const rec = asRecord(raw);

    let list: unknown[] = [];
    let pagination: PdfPaginationMeta | undefined;

    if (Array.isArray(raw)) {
      list = raw;
    } else if (Array.isArray(rec.data)) {
      list = rec.data;
      if (rec.totalPages !== undefined || rec.total !== undefined) {
        pagination = {
          total: asNumber(rec.total, list.length),
          page: asNumber(rec.page, 1),
          limit: asNumber(rec.limit, list.length),
          totalPages: asNumber(rec.totalPages, 1),
        };
      }
    } else if (Array.isArray(rec.pdfs)) {
      list = rec.pdfs;
    }

    const data = list.map(normalizePdfDocument);
    const total = pagination?.total ?? asNumber(rec.total ?? rec.count, data.length);
    const count = asNumber(rec.count, data.length);

    return {
      data,
      pagination,
      total,
      count,
    };
  },

  /**
   * Get details for a single PDF
   * GET /api/pdfs/:id
   */
  async getPdfById(id: number | string): Promise<PdfDocument> {
    const raw = await getData(`${ENDPOINTS.PDFS}/${id}`);
    const rec = asRecord(raw);
    const target = rec.data ? rec.data : rec;
    return normalizePdfDocument(target);
  },

  /**
   * Generates direct view URL for inline preview in browser
   * GET /api/pdfs/:id/view
   */
  getViewUrl(id: number | string): string {
    const baseUrl = getBaseUrl();
    return `${baseUrl}${ENDPOINTS.PDFS}/${id}/view`;
  },

  /**
   * Generates direct download URL
   * GET /api/pdfs/:id/download
   */
  getDownloadUrl(id: number | string): string {
    const baseUrl = getBaseUrl();
    return `${baseUrl}${ENDPOINTS.PDFS}/${id}/download`;
  },

  /**
   * Fetches the PDF file as a Blob using apiClient (carries auth headers)
   * and returns a localized object URL suitable for iframe / embed preview.
   * Remember to call URL.revokeObjectURL(url) when finished.
   */
  async getPdfBlobUrl(id: number | string, mode: 'view' | 'download' = 'view'): Promise<string> {
    const response = await apiClient.get<Blob>(`${ENDPOINTS.PDFS}/${id}/${mode}`, {
      responseType: 'blob',
    });
    return URL.createObjectURL(response.data);
  },

  /**
   * Downloads a PDF document programmatically using apiClient (with Bearer token)
   * falls back to window.open if blob download fails.
   */
  async downloadPdfFile(
    id: number | string,
    originalName?: string,
    downloadFullUrl?: string | null,
  ): Promise<void> {
    try {
      const response = await apiClient.get<Blob>(`${ENDPOINTS.PDFS}/${id}/download`, {
        responseType: 'blob',
      });

      const blob = new Blob([response.data], { type: 'application/pdf' });
      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = originalName || `document-${id}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
    } catch {
      // Fallback to direct navigation / download URL
      const directUrl = downloadFullUrl || this.getDownloadUrl(id);
      window.open(directUrl, '_blank');
    }
  },
};

/**
 * Format bytes to readable size (e.g. 1.25 MB, 450 KB)
 */
export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0 || !Number.isFinite(bytes)) return 'Unknown size';
  const units = ['B', 'KB', 'MB', 'GB'];
  let size = bytes;
  let unitIndex = 0;
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }
  return `${size.toFixed(unitIndex === 0 ? 0 : 1)} ${units[unitIndex]}`;
}

/**
 * Format date for PDF metadata display
 */
export function formatPdfDate(dateStr?: string): string {
  if (!dateStr) return '';
  try {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}
