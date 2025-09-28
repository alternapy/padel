const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

export interface Player {
  id: number;
  first_name: string;
  last_name: string;
  country_name: string;
  country_code: string;
  country_flag?: string;
  profile_image_url?: string;
  birth_date?: string;
  height?: number;
  weight?: number;
  ranking_position?: number;
  points?: number;
  created_at: string;
  updated_at: string;
}

export interface PlayerFilters {
  page?: number;
  limit?: number;
  search?: string;
  country?: string;
  sort?: string;
  order?: 'asc' | 'desc';
}

class PlayerService {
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

  async getPlayers(filters: PlayerFilters = {}): Promise<{
    success: boolean;
    data: Player[];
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
    const endpoint = queryString ? `/players?${queryString}` : '/players';
    
    return this.request(endpoint);
  }

  async getPlayer(id: number): Promise<{
    success: boolean;
    data: Player;
  }> {
    return this.request(`/players/${id}`);
  }
}

export const playerService = new PlayerService();
export default playerService;
