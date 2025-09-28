const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

export interface TeamPlayer {
  id: number;
  first_name: string;
  last_name: string;
  position: number;
  country_name: string;
}

export interface Team {
  id: number;
  name: string;
  created_at: string;
  updated_at: string;
  players: TeamPlayer[];
}

export interface TeamFilters {
  page?: number;
  limit?: number;
  search?: string;
}

export interface CreateTeamData {
  name: string;
  player_ids: number[];
}

export interface UpdateTeamData {
  name?: string;
  player_ids?: number[];
}

class TeamService {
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

  async getTeams(filters: TeamFilters = {}): Promise<{
    success: boolean;
    data: Team[];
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
    const endpoint = queryString ? `/teams?${queryString}` : '/teams';
    
    return this.request(endpoint);
  }

  async getTeam(id: number): Promise<{
    success: boolean;
    data: Team;
  }> {
    return this.request(`/teams/${id}`);
  }

  async createTeam(teamData: CreateTeamData): Promise<{
    success: boolean;
    data: Team;
  }> {
    return this.request('/teams', {
      method: 'POST',
      body: JSON.stringify(teamData),
    });
  }

  async updateTeam(id: number, teamData: UpdateTeamData): Promise<{
    success: boolean;
    data: Team;
  }> {
    return this.request(`/teams/${id}`, {
      method: 'PUT',
      body: JSON.stringify(teamData),
    });
  }

  async deleteTeam(id: number): Promise<{
    success: boolean;
    message: string;
  }> {
    return this.request(`/teams/${id}`, {
      method: 'DELETE',
    });
  }

  async getAvailablePlayers(): Promise<{
    success: boolean;
    data: Array<{
      id: number;
      first_name: string;
      last_name: string;
      country_name: string;
    }>;
  }> {
    return this.request('/teams/available-players');
  }
}

export const teamService = new TeamService();
export default teamService;
