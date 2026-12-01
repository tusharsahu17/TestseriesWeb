import apiClient from './apiClient';

export interface StudentExamCategory {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  status: string;
  totalPdfCount: number;
  notesCount: number;
  questionPapersCount: number;
}

export interface StudentPdfSubcategory {
  id: number;
  name: string;
  slug: string;
  pdfCount: number;
}

export interface StudentExamPdf {
  id: number;
  examCategoryId: number;
  categoryName: string;
  categorySlug: string;
  subcategoryId: number;
  subcategoryName: string;
  subcategorySlug: string;
  title: string;
  description: string | null;
  fileName: string;
  originalName: string;
  fileUrl: string;
  viewUrl: string;
  downloadUrl: string;
  viewFullUrl?: string;
  downloadFullUrl?: string;
  fileSize: number;
  mimeType: string;
  status: string;
  uploadedAt: string;
  updatedAt: string;
}

const BASE_URL = (process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:5001').replace(/\/+$/, '');

export const formatBytes = (bytes: number): string => {
  if (!bytes || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / Math.pow(1024, idx)).toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
};

export const formatDate = (dateStr: string): string => {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const examPdfService = {
  getCategories: async (search?: string): Promise<StudentExamCategory[]> => {
    const res = await apiClient.get('/api/exam-pdfs/categories', {
      params: search ? { search } : undefined,
    });
    return res.data?.data || [];
  },

  getCategorySubcategories: async (
    categoryId: number
  ): Promise<{ category: StudentExamCategory; subcategories: StudentPdfSubcategory[] }> => {
    const res = await apiClient.get(`/api/exam-pdfs/${categoryId}/subcategories`);
    return {
      category: res.data?.category,
      subcategories: res.data?.data || [],
    };
  },

  getPdfs: async (params: {
    categoryId: number;
    subcategoryId: number;
    search?: string;
    sortBy?: string;
    order?: 'ASC' | 'DESC';
    page?: number;
    limit?: number;
  }): Promise<{
    pdfs: StudentExamPdf[];
    pagination: { total: number; page: number; limit: number; totalPages: number };
  }> => {
    const res = await apiClient.get('/api/exam-pdfs', { params });
    return {
      pdfs: res.data?.data || [],
      pagination: res.data?.pagination || { total: 0, page: 1, limit: 20, totalPages: 1 },
    };
  },

  getViewUrl: (id: number): string => `${BASE_URL}/api/exam-pdfs/${id}/view`,

  getDownloadUrl: (id: number): string => `${BASE_URL}/api/exam-pdfs/${id}/download`,
};
