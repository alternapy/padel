const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

export interface MatchParticipant {
  id: number;
  first_name: string;
  last_name: string;
  profile_image_url?: string;
  country_name: string;
  country_code: string;
  country_flag?: string;
  is_winner: boolean;
  seed?: number;
}

export interface Match {
  id: number;
  tournament_id: number;
  tournament_name: string;
  tournament_city: string;
  tournament_surface: string;
  round: string;
  court?: string;
  scheduled_date: string;
  actual_start_date?: string;
  actual_end_date?: string;
  is_doubles: boolean;
  team1_id?: number;
  team2_id?: number;
  team1_name?: string;
  team2_name?: string;
  team1_players?: Array<{
    id: number;
    first_name: string;
    last_name: string;
    position: number;
  }>;
  team2_players?: Array<{
    id: number;
    first_name: string;
    last_name: string;
    position: number;
  }>;
  winner_id?: number;
  winner_first_name?: string;
  winner_last_name?: string;
  winner_image?: string;
  winner_country_name?: string;
  winner_country_code?: string;
  winner_country_flag?: string;
  score?: string;
  duration_minutes?: number;
  status: 'scheduled' | 'live' | 'completed' | 'cancelled';
  participants: MatchParticipant[] | null;
  created_at: string;
  updated_at: string;
}

export interface MatchFilters {
  page?: number;
  limit?: number;
  tournament_id?: number;
  player_id?: number;
  status?: string;
  round?: string;
  date_from?: string;
  date_to?: string;
  sort?: string;
  order?: 'asc' | 'desc';
}

export interface MatchStats {
  total_matches: number;
  completed_matches: number;
  live_matches: number;
  scheduled_matches: number;
  avg_duration: number;
}

export interface CreateMatchData {
  tournament_id: number;
  round: string;
  court?: string;
  scheduled_date: string;
  is_doubles?: boolean;
  participants?: Array<{
    player_id: number;
    seed?: number;
  }>;
  team1_id?: number;
  team2_id?: number;
}

export interface UpdateMatchData extends CreateMatchData {
  id: number;
}

export interface UpdateMatchResultData {
  winner_id: number;
  score: string;
  duration_minutes?: number;
}

class MatchService {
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

  async getMatches(filters: MatchFilters = {}): Promise<{
    success: boolean;
    data: {
      matches: Match[];
      pagination: {
        page: number;
        limit: number;
        total: number;
        pages: number;
      };
    };
  }> {
    const params = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.append(key, value.toString());
      }
    });

    const queryString = params.toString();
    // Usar endpoint público si no hay token de autenticación
    const token = localStorage.getItem('token');
    const endpoint = token
      ? (queryString ? `/matches?${queryString}` : '/matches')
      : (queryString ? `/public/matches?${queryString}` : '/public/matches');

    return this.request(endpoint);
  }

  async getMatch(id: number): Promise<{
    success: boolean;
    data: Match;
  }> {
    return this.request(`/matches/${id}`);
  }

  async createMatch(matchData: CreateMatchData): Promise<{
    success: boolean;
    data: Match;
  }> {
    return this.request('/matches', {
      method: 'POST',
      body: JSON.stringify(matchData),
    });
  }

  async updateMatch(matchData: UpdateMatchData): Promise<{
    success: boolean;
    data: Match;
  }> {
    const { id, ...data } = matchData;
    return this.request(`/matches/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async updateMatchResult(id: number, resultData: UpdateMatchResultData): Promise<{
    success: boolean;
    data: Match;
  }> {
    return this.request(`/matches/${id}/result`, {
      method: 'PUT',
      body: JSON.stringify(resultData),
    });
  }

  async deleteMatch(id: number): Promise<{
    success: boolean;
    message: string;
  }> {
    return this.request(`/matches/${id}`, {
      method: 'DELETE',
    });
  }

  async getMatchStats(): Promise<{
    success: boolean;
    data: MatchStats;
  }> {
    return this.request('/matches/stats/overview');
  }
}

export const matchService = new MatchService();
export default matchService;
