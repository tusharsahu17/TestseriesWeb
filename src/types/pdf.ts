export interface PdfCategory {
  id: number;
  name: string;
  description?: string | null;
  createdAt?: string;
  updatedAt?: string;
  pdfCount: number;
  pdfs?: PdfDocument[];
}

export interface PdfSubCategory {
  id: number;
  name: string;
  description?: string | null;
  parentId?: number | null;
  pdfCount: number;
  pdfs?: PdfDocument[];
  createdAt?: string;
  updatedAt?: string;
}

export interface PdfExamFolder {
  id: number;
  name: string;
  description?: string | null;
  pdfCount: number;
  subCategories: PdfSubCategory[];
  createdAt?: string;
  updatedAt?: string;
}

export interface PdfDocument {
  id: number;
  categoryId: number;
  categoryName?: string;
  category?: {
    id: number;
    name: string;
  };
  title: string;
  description?: string | null;
  fileName: string;
  originalName: string;
  filePath?: string;
  fileUrl: string;
  fileSize: number;
  mimeType: string;
  createdAt: string;
  updatedAt?: string;
  fullUrl?: string | null;
  viewFullUrl?: string | null;
  downloadFullUrl?: string | null;
}

export interface PdfPaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PdfListResponse {
  data: PdfDocument[];
  pagination?: PdfPaginationMeta;
  count?: number;
  total?: number;
}

export interface PdfFolderPdfsResponse {
  success?: boolean;
  folder?: {
    id: number;
    name: string;
    parentId?: number | null;
    parentName?: string | null;
  } | null;
  count: number;
  data: PdfDocument[];
}

export interface UploadPdfPayload {
  file: File;
  parentCategoryName?: string;
  categoryName?: string;
  categoryId?: number | string;
  title?: string;
  description?: string;
}

export interface GetPdfsParams {
  folderId?: number | string;
  categoryId?: number | string;
  categoryName?: string;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: 'id' | 'title' | 'created_at' | 'updated_at' | 'file_size';
  order?: 'ASC' | 'DESC';
}

export interface GetPdfCategoriesParams {
  search?: string;
  includePdfs?: boolean;
  sortBy?: 'id' | 'name' | 'created_at' | 'updated_at';
  order?: 'ASC' | 'DESC';
}
