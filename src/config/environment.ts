// Configuración de entorno para el frontend
export const config = {
  // URLs del API - usar valores por defecto seguros
  API_BASE_URL: 'http://localhost:3000',
  
  // URLs del frontend
  FRONTEND_URL: 'http://localhost:4322',
  
  // Configuración de autenticación
  AUTH_TOKEN_KEY: 'auth_token',
  AUTH_USER_KEY: 'auth_user',
  
  // Timeouts
  API_TIMEOUT: 30000, // 30 segundos
  
  // Configuración de archivos
  MAX_FILE_SIZE: 10 * 1024 * 1024, // 10MB
  ALLOWED_FILE_TYPES: ['.csv', '.xlsx', '.xls'],
  
  // Configuración de paginación
  DEFAULT_PAGE_SIZE: 20,
  MAX_PAGE_SIZE: 100,
  
  // Configuración de validación
  MIN_PASSWORD_LENGTH: 8,
  MAX_LOGIN_ATTEMPTS: 5,
  
  // Configuración de desarrollo
  IS_DEVELOPMENT: true, // Simplificado para evitar problemas SSR
  IS_PRODUCTION: false,
} as const;

export default config;