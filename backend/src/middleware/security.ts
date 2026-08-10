import { FastifyRequest, FastifyReply } from 'fastify';
import jwt from 'jsonwebtoken';
import environment from '../config/environment';

// Rate limiting simple en memoria (en producción usar Redis)
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

// Función para limpiar rate limit (solo desarrollo)
export function clearRateLimit(ip?: string) {
  if (environment.IS_DEVELOPMENT) {
    if (ip) {
      rateLimitStore.delete(ip);
      console.log(`Rate limit cleared for IP: ${ip}`);
    } else {
      rateLimitStore.clear();
      console.log('All rate limits cleared');
    }
  }
}

// Middleware de rate limiting
export async function rateLimitMiddleware(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const clientIp = request.ip;
  const now = Date.now();
  const windowMs = environment.RATE_LIMIT_WINDOW;
  const maxRequests = environment.RATE_LIMIT_MAX;

  // Limpiar entradas expiradas
  for (const [ip, data] of rateLimitStore.entries()) {
    if (now > data.resetTime) {
      rateLimitStore.delete(ip);
    }
  }

  // Obtener o crear entrada para esta IP
  let clientData = rateLimitStore.get(clientIp);
  if (!clientData || now > clientData.resetTime) {
    clientData = {
      count: 0,
      resetTime: now + windowMs
    };
  }

  clientData.count++;
  rateLimitStore.set(clientIp, clientData);

  // Verificar límite
  if (clientData.count > maxRequests) {
    reply.status(429).send({
      success: false,
      message: 'Demasiadas solicitudes. Intenta de nuevo más tarde.',
      retryAfter: Math.ceil((clientData.resetTime - now) / 1000)
    });
    return;
  }

  // Agregar headers informativos
  reply.header('X-RateLimit-Limit', maxRequests);
  reply.header('X-RateLimit-Remaining', Math.max(0, maxRequests - clientData.count));
  reply.header('X-RateLimit-Reset', Math.ceil(clientData.resetTime / 1000));
}

// Middleware de validación de JWT mejorado
export async function validateJWT(
  request: FastifyRequest,
  reply: FastifyReply
) {
  try {
    const authHeader = request.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      reply.status(401).send({
        success: false,
        message: 'Token de autorización requerido'
      });
      return;
    }

    const token = authHeader.substring(7);
    
    if (!token) {
      reply.status(401).send({
        success: false,
        message: 'Token no proporcionado'
      });
      return;
    }

    // Verificar y decodificar token
    const decoded = jwt.verify(token, environment.JWT_SECRET) as any;
    
    // Verificar que el token no haya expirado (doble verificación)
    if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) {
      reply.status(401).send({
        success: false,
        message: 'Token expirado'
      });
      return;
    }

    // Agregar información del usuario al request
    (request as any).user = {
      id: decoded.userId,
      email: decoded.email,
      role: decoded.role,
      name: decoded.name
    };

  } catch (error) {
    console.error('JWT validation error:', error);
    
    let message = 'Token inválido';
    if (error instanceof jwt.TokenExpiredError) {
      message = 'Token expirado';
    } else if (error instanceof jwt.JsonWebTokenError) {
      message = 'Token malformado';
    }

    reply.status(401).send({
      success: false,
      message
    });
    return;
  }
}

// Middleware de validación de roles
export function requireRole(allowedRoles: string[]) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const user = (request as any).user;
    
    if (!user) {
      reply.status(401).send({
        success: false,
        message: 'Usuario no autenticado'
      });
      return;
    }

    if (!allowedRoles.includes(user.role)) {
      reply.status(403).send({
        success: false,
        message: 'No tienes permisos para realizar esta acción'
      });
      return;
    }
  };
}

// Middleware de sanitización de entrada
export async function sanitizeInput(
  request: FastifyRequest,
  reply: FastifyReply
) {
  // Sanitizar query parameters
  if (request.query && typeof request.query === 'object') {
    for (const [key, value] of Object.entries(request.query)) {
      if (typeof value === 'string') {
        // Remover caracteres peligrosos básicos
        (request.query as any)[key] = value
          .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
          .replace(/javascript:/gi, '')
          .replace(/on\w+\s*=/gi, '');
      }
    }
  }

  // Sanitizar body si es objeto
  if (request.body && typeof request.body === 'object') {
    sanitizeObject(request.body);
  }
}

function sanitizeObject(obj: any): void {
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      obj[key] = value
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
        .replace(/javascript:/gi, '')
        .replace(/on\w+\s*=/gi, '');
    } else if (typeof value === 'object' && value !== null) {
      sanitizeObject(value);
    }
  }
}

// Middleware de logging de seguridad simplificado
export async function securityLogger(
  request: FastifyRequest,
  reply: FastifyReply
) {
  // Log de request
  console.log(`[${new Date().toISOString()}] ${request.method} ${request.url} - IP: ${request.ip}`);
}