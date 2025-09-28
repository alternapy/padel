const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

export interface Tournament {
  id: number;
  name: string;
  location: string;
  city: string;
  start_date: string;
  end_date: string;
  prize_money?: number;
  surface?: string;
  status: 'upcoming' | 'live' | 'completed' | 'cancelled';
  created_at: string;
  updated_at: string;
}

export interface TournamentFilters {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  surface?: string;
  sort?: string;
  order?: 'asc' | 'desc';
}

class TournamentService {
  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const token = localStorage.getItem('token');
    
    const config: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
      ...options,
    };

    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.message || `Error ${response.status}: ${response.statusText}`);
    }

    return response.json();
  }

  async getTournaments(filters: TournamentFilters = {}): Promise<{
    success: boolean;
    data: Tournament[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      pages: number;
    };
  }> {
    const params = new URLSearchParams();
    
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.append(key, value.toString());
      }
    });

    const queryString = params.toString();
    const endpoint = queryString ? `/tournaments?${queryString}` : '/tournaments';
    
    return this.request(endpoint);
  }

  async getTournament(id: number): Promise<{
    success: boolean;
    data: Tournament;
  }> {
    return this.request(`/tournaments/${id}`);
  }
}

export const tournamentService = new TournamentService();
export default tournamentService;
