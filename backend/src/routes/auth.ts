import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { comparePassword } from '../utils/password';
import { generateToken } from '../utils/jwt';
import { authenticateToken } from '../middleware/auth';
import type { LoginRequest, LoginResponse } from '../types/auth';

// Schema de validación para login
const loginSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(1, 'Password requerido')
});

// Obtener usuario por email (con password para login)
async function getUserByEmail(email: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return null;
  return { id: user.id, email: user.email, name: user.name, role: user.role, password: user.password };
}

export default async function authRoutes(fastify: FastifyInstance) {
  
  // POST /auth/login
  fastify.post<{ Body: LoginRequest }>('/login', async (request, reply) => {
    const ip = request.ip;
    
    try {
      const validation = loginSchema.safeParse(request.body);
      
      if (!validation.success) {
        return reply.status(400).send({
          success: false,
          message: 'Datos inválidos',
          errors: validation.error.errors
        });
      }

      const { email, password } = validation.data;

      const user = await getUserByEmail(email);
      
      if (!user) {
        return reply.status(401).send({ success: false, message: 'Credenciales inválidas' });
      }

      const isValidPassword = await comparePassword(password, user.password);
      
      if (!isValidPassword) {
        return reply.status(401).send({ success: false, message: 'Credenciales inválidas' });
      }

      const token = generateToken({
        userId: user.id,
        email: user.email,
        role: user.role
      });

      fastify.log.info({ ip, email, userId: user.id, role: user.role, message: 'Successful login' });

      const response: LoginResponse = {
        success: true,
        token,
        user: { id: user.id, email: user.email, name: user.name, role: user.role }
      };

      return reply.send(response);

    } catch (error) {
      fastify.log.error({ ip, error, message: 'Login error' });
      return reply.status(500).send({ success: false, message: 'Error interno del servidor' });
    }
  });

  // POST /auth/verify - Verificar token
  fastify.post('/verify', {
    preHandler: [authenticateToken]
  }, async (request, reply) => {
    // Si llegamos aquí, el token es válido (middleware ya lo verificó)
    return reply.send({
      success: true,
      user: request.user
    });
  });

  // POST /auth/logout (placeholder)
  fastify.post('/logout', async (request, reply) => {
    // En JWT stateless, el logout se maneja en el frontend
    return reply.send({
      success: true,
      message: 'Sesión cerrada correctamente'
    });
  });

}