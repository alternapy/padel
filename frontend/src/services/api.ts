import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para agregar token a las requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Interceptor para manejar respuestas de error
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expirado o inválido
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// API de autenticación
export const authAPI = {
  login: (email: string, password: string) =>
    api.post('/auth/login', { email, password }),
  
  register: (userData: {
    email: string;
    password: string;
    first_name: string;
    last_name: string;
  }) => api.post('/auth/register', userData),
  
  getProfile: () => api.get('/auth/profile'),
  
  updateProfile: (userData: {
    first_name?: string;
    last_name?: string;
    email?: string;
  }) => api.put('/auth/profile', userData),
  
  changePassword: (passwords: {
    current_password: string;
    new_password: string;
  }) => api.put('/auth/change-password', passwords),
  
  logout: () => api.post('/auth/logout'),
};

// API de jugadores
export const playersAPI = {
  getPlayers: (params?: {
    page?: number;
    limit?: number;
    search?: string;
    country?: string;
    ranking_min?: number;
    ranking_max?: number;
    sort?: string;
    order?: string;
  }) => api.get('/players', { params }),
  
  getPlayer: (id: string) => api.get(`/players/${id}`),
  
  createPlayer: (playerData: any) => api.post('/players', playerData),
  
  updatePlayer: (id: string, playerData: any) => api.put(`/players/${id}`, playerData),
  
  deletePlayer: (id: string) => api.delete(`/players/${id}`),
};

// API de torneos
export const tournamentsAPI = {
  getTournaments: (params?: {
    page?: number;
    limit?: number;
    search?: string;
    category?: string;
    country?: string;
    status?: string;
    year?: number;
    sort?: string;
    order?: string;
  }) => api.get('/tournaments', { params }),
  
  getTournament: (id: string) => api.get(`/tournaments/${id}`),
  
  createTournament: (tournamentData: any) => api.post('/tournaments', tournamentData),
  
  updateTournament: (id: string, tournamentData: any) => api.put(`/tournaments/${id}`, tournamentData),
};

// API de partidos
export const matchesAPI = {
  getMatches: (params?: {
    page?: number;
    limit?: number;
    tournament_id?: string;
    player_id?: string;
    status?: string;
    round?: string;
    date_from?: string;
    date_to?: string;
    sort?: string;
    order?: string;
  }) => api.get('/matches', { params }),
  
  getMatch: (id: string) => api.get(`/matches/${id}`),
  
  createMatch: (matchData: any) => api.post('/matches', matchData),
  
  updateMatchResult: (id: string, resultData: any) => 
    api.put(`/matches/${id}/result`, resultData),
};

// API de rankings
export const rankingsAPI = {
  getRankings: (params?: {
    page?: number;
    limit?: number;
    category?: string;
    date?: string;
    country?: string;
  }) => api.get('/rankings', { params }),
  
  getPlayerRanking: (playerId: string, params?: {
    category?: string;
    limit?: number;
  }) => api.get(`/rankings/player/${playerId}`, { params }),
  
  getRankingDates: (category?: string) => 
    api.get('/rankings/dates', { params: { category } }),
  
  getTop10: (category?: string) => 
    api.get('/rankings/top-10', { params: { category } }),
};

export default api;

