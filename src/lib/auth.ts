// Utilidades de autenticación para el frontend
import { api } from './api';
import config from '../config/environment';

export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
}

// Verificar si el usuario está autenticado
export async function checkAuth(): Promise<{ isAuthenticated: boolean; user?: User }> {
  try {
    const token = api.getToken();
    
    if (!token) {
      return { isAuthenticated: false };
    }

    // Verificar token con el backend
    const response = await api.verifyToken();
    
    if (response.success && response.user) {
      return { 
        isAuthenticated: true, 
        user: response.user 
      };
    }

    // Token inválido, limpiar
    api.removeToken();
    return { isAuthenticated: false };
    
  } catch (error) {
    console.error('Auth check failed:', error);
    api.removeToken();
    return { isAuthenticated: false };
  }
}

// Redirigir a login si no está autenticado
export function requireAuth(): void {
  if (typeof window !== 'undefined' && !api.isAuthenticated()) {
    window.location.href = '/admin/login';
  }
}

// Logout y redirección
export async function handleLogout(): Promise<void> {
  try {
    await api.logout();
  } catch (error) {
    console.error('Logout error:', error);
  } finally {
    // Siempre limpiar token local y redirigir
    api.removeToken();
    if (typeof window !== 'undefined') {
      window.location.href = '/admin/login';
    }
  }
}

// Obtener usuario actual del localStorage/token
export function getCurrentUser(): User | null {
  try {
    const token = api.getToken();
    if (!token) return null;

    // Verificar si el token ha expirado
    if (isTokenExpired(token)) {
      api.removeToken();
      return null;
    }

    // Decodificar JWT payload (sin verificar, solo para UI)
    const payload = JSON.parse(atob(token.split('.')[1]));
    
    return {
      id: payload.userId,
      email: payload.email,
      name: payload.name || payload.email,
      role: payload.role
    };
  } catch (error) {
    console.error('Error getting current user:', error);
    api.removeToken();
    return null;
  }
}

// Verificar si el token JWT ha expirado
export function isTokenExpired(token: string): boolean {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const currentTime = Math.floor(Date.now() / 1000);
    
    // Si no hay exp, considerar expirado por seguridad
    if (!payload.exp) return true;
    
    // Agregar buffer de 5 minutos antes de la expiración
    return payload.exp < (currentTime + 300);
  } catch (error) {
    console.error('Error checking token expiration:', error);
    return true;
  }
}

// Verificar permisos del usuario
export function hasPermission(requiredRole: string): boolean {
  const user = getCurrentUser();
  if (!user) return false;
  
  const roleHierarchy = {
    'ADMIN': 4,
    'SUPERVISOR_TECNICO': 3,
    'SUPERVISOR_VENTAS': 3,
    'TECH': 2,
    'SALES': 2,
    'USER': 1
  };
  
  const userLevel = roleHierarchy[user.role as keyof typeof roleHierarchy] || 0;
  const requiredLevel = roleHierarchy[requiredRole as keyof typeof roleHierarchy] || 0;
  
  return userLevel >= requiredLevel;
}

// Auto-logout cuando el token expire
export function setupAutoLogout(): void {
  if (typeof window === 'undefined') return;
  
  const checkTokenExpiration = () => {
    const token = api.getToken();
    if (token && isTokenExpired(token)) {
      handleLogout();
    }
  };
  
  // Verificar cada 5 minutos
  setInterval(checkTokenExpiration, 5 * 60 * 1000);
  
  // Verificar al cambiar de pestaña
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      checkTokenExpiration();
    }
  });
}