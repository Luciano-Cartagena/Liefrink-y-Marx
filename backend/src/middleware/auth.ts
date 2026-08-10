import type { FastifyRequest, FastifyReply } from 'fastify';
import { verifyToken, extractTokenFromHeader } from '../utils/jwt';
import { getUserById } from '../utils/users';
import type { AuthenticatedUser } from '../types/auth';

// Extender el tipo de request para incluir user
declare module 'fastify' {
  interface FastifyRequest {
    user?: AuthenticatedUser;
  }
}

export const authenticateToken = async (
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> => {
  try {
    const token = extractTokenFromHeader(request.headers.authorization);
    
    if (!token) {
      return reply.status(401).send({
        success: false,
        message: 'Token de acceso requerido'
      });
    }

    const payload = verifyToken(token);
    
    if (!payload) {
      return reply.status(401).send({
        success: false,
        message: 'Token inválido o expirado'
      });
    }

    // Obtener usuario actual
    const user = await getUserById(payload.userId);
    
    if (!user) {
      return reply.status(401).send({
        success: false,
        message: 'Usuario no encontrado'
      });
    }

    // Agregar usuario al request
    request.user = user;
    
  } catch (error) {
    console.error('Auth middleware error:', error);
    return reply.status(500).send({
      success: false,
      message: 'Error interno del servidor'
    });
  }
};