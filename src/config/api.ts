/**
 * Configuración centralizada de la API
 * Usa variables de entorno para diferentes ambientes
 */

// URL base de la API
export const API_BASE_URL = import.meta.env.PUBLIC_API_URL || 'http://localhost:3000';

// Configuración de timeouts
export const API_TIMEOUT = 30000; // 30 segundos

// Configuración de reintentos
export const API_RETRY_ATTEMPTS = 3;
export const API_RETRY_DELAY = 1000; // 1 segundo

// Headers por defecto
export const DEFAULT_HEADERS = {
  'Content-Type': 'application/json',
};

// Endpoints comunes
export const ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    VERIFY: '/auth/verify',
    LOGOUT: '/auth/logout',
  },
  CLIENTS: '/clients',
  RECLAMOS: '/reclamos',
  MANTENIMIENTOS: '/mantenimientos',
  USERS: '/users',
  STATS: '/stats',
};

// Función helper para construir URLs
export function buildUrl(endpoint: string, params?: Record<string, string>): string {
  const url = new URL(endpoint, API_BASE_URL);
  
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      url.searchParams.append(key, value);
    });
  }
  
  return url.toString();
}

// Función helper para obtener headers con auth
export function getAuthHeaders(token?: string): Record<string, string> {
  const headers: Record<string, string> = { ...DEFAULT_HEADERS };
  
  const authToken = token || localStorage.getItem('auth_token');
  if (authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }
  
  return headers;
}
