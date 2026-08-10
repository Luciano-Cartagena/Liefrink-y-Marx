import { FastifyRequest, FastifyReply } from 'fastify';

interface LoginAttempt {
  count: number;
  firstAttempt: number;
  lastAttempt: number;
  blocked: boolean;
  blockUntil?: number;
}

// Store login attempts in memory (en producción usar Redis)
const loginAttempts = new Map<string, LoginAttempt>();

// Configuración
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutos
const BLOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutos de bloqueo

/**
 * Middleware de rate limiting para login
 * Limita intentos de login por IP
 */
export async function loginRateLimiter(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const ip = request.ip;
  const now = Date.now();
  
  // Obtener o crear registro de intentos
  let attempt = loginAttempts.get(ip);
  
  if (!attempt) {
    attempt = {
      count: 0,
      firstAttempt: now,
      lastAttempt: now,
      blocked: false
    };
    loginAttempts.set(ip, attempt);
  }
  
  // Verificar si está bloqueado
  if (attempt.blocked && attempt.blockUntil) {
    if (now < attempt.blockUntil) {
      const remainingMinutes = Math.ceil((attempt.blockUntil - now) / 60000);
      
      request.log.warn({
        ip,
        message: 'Login attempt while blocked',
        remainingMinutes
      });
      
      return reply.status(429).send({
        success: false,
        message: `Demasiados intentos fallidos. Intenta nuevamente en ${remainingMinutes} minuto(s).`,
        error: 'TOO_MANY_ATTEMPTS',
        retryAfter: remainingMinutes
      });
    } else {
      // Desbloquear si ya pasó el tiempo
      attempt.blocked = false;
      attempt.blockUntil = undefined;
      attempt.count = 0;
      attempt.firstAttempt = now;
    }
  }
  
  // Verificar si la ventana de tiempo expiró
  if (now - attempt.firstAttempt > WINDOW_MS) {
    // Resetear contador
    attempt.count = 0;
    attempt.firstAttempt = now;
  }
  
  // Incrementar contador
  attempt.count++;
  attempt.lastAttempt = now;
  
  // Verificar si excedió el límite
  if (attempt.count > MAX_ATTEMPTS) {
    attempt.blocked = true;
    attempt.blockUntil = now + BLOCK_DURATION_MS;
    
    request.log.warn({
      ip,
      message: 'IP blocked due to too many login attempts',
      attempts: attempt.count,
      blockDuration: BLOCK_DURATION_MS / 60000
    });
    
    return reply.status(429).send({
      success: false,
      message: `Demasiados intentos fallidos. Tu IP ha sido bloqueada temporalmente. Intenta nuevamente en 15 minutos.`,
      error: 'TOO_MANY_ATTEMPTS',
      retryAfter: 15
    });
  }
  
  // Advertencia si está cerca del límite
  if (attempt.count >= 3) {
    const remainingAttempts = MAX_ATTEMPTS - attempt.count;
    request.log.warn({
      ip,
      message: 'Multiple failed login attempts',
      attempts: attempt.count,
      remainingAttempts
    });
  }
  
  // Continuar con la petición
  return;
}

/**
 * Resetear intentos después de login exitoso
 */
export function resetLoginAttempts(ip: string) {
  loginAttempts.delete(ip);
}

/**
 * Obtener información de intentos (para debugging/monitoring)
 */
export function getLoginAttempts(ip: string): LoginAttempt | undefined {
  return loginAttempts.get(ip);
}

/**
 * Limpiar intentos antiguos periódicamente
 */
export function cleanupOldAttempts() {
  const now = Date.now();
  const expiredTime = now - (WINDOW_MS * 2); // Limpiar intentos de hace más de 30 minutos
  
  for (const [ip, attempt] of loginAttempts.entries()) {
    if (attempt.lastAttempt < expiredTime && !attempt.blocked) {
      loginAttempts.delete(ip);
    }
  }
}

// Limpiar cada 10 minutos
setInterval(cleanupOldAttempts, 10 * 60 * 1000);

// ===== RATE LIMITER GENÉRICO PARA FORMULARIOS PÚBLICOS =====

interface RateLimitAttempt {
  count: number;
  firstAttempt: number;
  lastAttempt: number;
}

// Store para formularios públicos (reclamos web, etc.)
const publicFormAttempts = new Map<string, RateLimitAttempt>();

// Configuración para formularios públicos
const PUBLIC_FORM_MAX_ATTEMPTS = 10; // Máximo 10 envíos (aumentado para pruebas)
const PUBLIC_FORM_WINDOW_MS = 5 * 60 * 1000; // En 5 minutos (reducido para pruebas)

/**
 * Middleware de rate limiting para formularios públicos
 * Previene spam en formularios de reclamos web
 */
export async function publicFormRateLimiter(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const ip = request.ip;
  const now = Date.now();
  
  // Obtener o crear registro de intentos
  let attempt = publicFormAttempts.get(ip);
  
  if (!attempt) {
    attempt = {
      count: 0,
      firstAttempt: now,
      lastAttempt: now
    };
    publicFormAttempts.set(ip, attempt);
  }
  
  // Verificar si la ventana de tiempo expiró
  if (now - attempt.firstAttempt > PUBLIC_FORM_WINDOW_MS) {
    // Resetear contador
    attempt.count = 0;
    attempt.firstAttempt = now;
  }
  
  // Verificar si excedió el límite
  if (attempt.count >= PUBLIC_FORM_MAX_ATTEMPTS) {
    const remainingMinutes = Math.ceil((attempt.firstAttempt + PUBLIC_FORM_WINDOW_MS - now) / 60000);
    
    request.log.warn({
      ip,
      message: 'Too many public form submissions',
      attempts: attempt.count,
      remainingMinutes
    });
    
    return reply.status(429).send({
      success: false,
      message: `Has alcanzado el límite de envíos. Por favor, espera ${remainingMinutes} minuto(s) antes de enviar otro reclamo.`,
      error: 'TOO_MANY_REQUESTS',
      retryAfter: remainingMinutes
    });
  }
  
  // Incrementar contador
  attempt.count++;
  attempt.lastAttempt = now;
  
  // Log para monitoreo
  request.log.info({
    ip,
    message: 'Public form submission',
    attempts: attempt.count,
    remaining: PUBLIC_FORM_MAX_ATTEMPTS - attempt.count
  });
  
  // Continuar con la petición
  return;
}

/**
 * Limpiar intentos antiguos de formularios públicos
 */
export function cleanupOldPublicFormAttempts() {
  const now = Date.now();
  const expiredTime = now - (PUBLIC_FORM_WINDOW_MS * 2);
  
  for (const [ip, attempt] of publicFormAttempts.entries()) {
    if (attempt.lastAttempt < expiredTime) {
      publicFormAttempts.delete(ip);
    }
  }
}

// Limpiar cada 10 minutos
setInterval(cleanupOldPublicFormAttempts, 10 * 60 * 1000);
