import { config } from 'dotenv';

// Cargar variables de entorno
config();

export const environment = {
  // Configuración del servidor
  PORT: parseInt(process.env.PORT || '3000'),
  NODE_ENV: process.env.NODE_ENV || 'development',
  
  // URLs
  FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:4322',
  BACKEND_URL: process.env.BACKEND_URL || 'http://localhost:3000',
  
  // Base de datos
  DATABASE_URL: process.env.DATABASE_URL || '',
  
  // JWT
  JWT_SECRET: process.env.JWT_SECRET || 'default-secret-change-in-production',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '24h',
  
  // CORS
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:4322',
  
  // Configuración de archivos
  MAX_FILE_SIZE: process.env.MAX_FILE_SIZE || '10MB',
  UPLOAD_DIR: process.env.UPLOAD_DIR || 'uploads',
  
  // Configuración de seguridad
  BCRYPT_ROUNDS: 12,
  MAX_LOGIN_ATTEMPTS: 5,
  RATE_LIMIT_WINDOW: 15 * 60 * 1000, // 15 minutos
  RATE_LIMIT_MAX: process.env.NODE_ENV === 'development' ? 1000 : 100, // 1000 en dev, 100 en prod
  
  // Configuración de desarrollo
  IS_DEVELOPMENT: process.env.NODE_ENV === 'development',
  IS_PRODUCTION: process.env.NODE_ENV === 'production',
} as const;

// Validaciones de configuración crítica
if (environment.IS_PRODUCTION) {
  if (environment.JWT_SECRET === 'default-secret-change-in-production') {
    throw new Error('JWT_SECRET debe ser configurado en producción');
  }
  
  if (!environment.DATABASE_URL) {
    throw new Error('DATABASE_URL es requerida en producción');
  }
}

export default environment;