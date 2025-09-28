// Configuración centralizada de la API
export const API_CONFIG = {
  BASE_URL: process.env.REACT_APP_API_URL || 'http://localhost:3001',
  ENDPOINTS: {
    AUTH: {
      LOGIN: '/api/auth/login',
      REGISTER: '/api/auth/register',
      LOGOUT: '/api/auth/logout'
    },
    USERS: '/api/users',
    PLAYERS: '/api/players',
    TOURNAMENTS: '/api/tournaments',
    MATCHES: '/api/matches',
    NEWS: '/api/news',
    TEAMS: '/api/teams',
    CONFIG: '/api/config',
    COUNTRIES: '/api/countries',
    HEALTH: '/api/health'
  }
};

// Función helper para construir URLs completas
export const buildApiUrl = (endpoint: string): string => {
  return `${API_CONFIG.BASE_URL}${endpoint}`;
};

// Headers por defecto
export const getDefaultHeaders = (token?: string) => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  return headers;
};

export default API_CONFIG;
