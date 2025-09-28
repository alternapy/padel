import api from './api';

export interface News {
  id: number;
  title: string;
  content: string;
  featured_image: string | null;
  status: 'draft' | 'published' | 'archived';
  created_at: string;
  updated_at: string;
  published_at: string | null;
  author_id: number;
  author_first_name: string;
  author_last_name: string;
}

export interface NewsFilters {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
}

export const newsService = {
  async getNews(filters: NewsFilters = {}): Promise<{
    success: boolean;
    data: News[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  }> {
    const params = new URLSearchParams();
    
    if (filters.page) params.append('page', filters.page.toString());
    if (filters.limit) params.append('limit', filters.limit.toString());
    if (filters.search) params.append('search', filters.search);
    if (filters.status) params.append('status', filters.status);

    const response = await api.get(`/news?${params}`);
    return response.data;
  },

  async getPublishedNews(limit: number = 6): Promise<{
    success: boolean;
    data: News[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  }> {
    const response = await api.get(`/news?status=published&limit=${limit}`);
    return response.data;
  },

  async getNewsById(id: number): Promise<{
    success: boolean;
    data: News;
  }> {
    const response = await api.get(`/news/${id}`);
    return response.data;
  }
};
