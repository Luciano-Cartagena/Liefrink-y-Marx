import type { FastifyInstance } from 'fastify';
import { UserService } from '../services/UserService';
import { createUserSchema, updateUserSchema, userParamsSchema } from '../types/user';
import { requirePermission, requireRole, requireOwnershipOrAdmin } from '../middleware/authorization';

const userService = new UserService();

export default async function userRoutes(fastify: FastifyInstance) {

  // GET /users
  fastify.get('/', {
    preHandler: [fastify.authenticateToken, requirePermission('users:view')]
  }, async (request, reply) => {
    try {
      const { search } = request.query as { search?: string };
      const users = search ? await userService.search(search) : await userService.getAll();
      return reply.send({ success: true, data: users });
    } catch (error) {
      return reply.status(500).send({ success: false, message: 'Error interno del servidor' });
    }
  });

  // GET /users/me
  fastify.get('/me', {
    preHandler: [fastify.authenticateToken]
  }, async (request, reply) => {
    try {
      if (!request.user) return reply.status(401).send({ success: false, message: 'No autenticado' });
      const user = await userService.getById(request.user.id);
      return reply.send({ success: true, data: user });
    } catch (error) {
      return reply.status(500).send({ success: false, message: 'Error interno del servidor' });
    }
  });

  // PUT /users/me
  fastify.put<{ Body: any }>('/me', {
    preHandler: [fastify.authenticateToken]
  }, async (request, reply) => {
    try {
      if (!request.user) return reply.status(401).send({ success: false, message: 'No autenticado' });
      const user = await userService.update(request.user.id, request.body as any);
      return reply.send({ success: true, data: user, message: 'Perfil actualizado exitosamente' });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: error instanceof Error ? error.message : 'Error al actualizar perfil'
      });
    }
  });

  // GET /users/technicians
  fastify.get('/technicians', {
    preHandler: [fastify.authenticateToken, requireRole('ADMIN', 'SUPERVISOR_TECNICO', 'TECH')]
  }, async (request, reply) => {
    try {
      const technicians = await userService.getAvailableTechnicians();
      return reply.send({ success: true, data: technicians });
    } catch (error) {
      return reply.status(500).send({ success: false, message: 'Error interno del servidor' });
    }
  });

  // GET /users/active
  fastify.get('/active', {
    preHandler: [fastify.authenticateToken, requirePermission('users:view')]
  }, async (request, reply) => {
    try {
      const users = await userService.getActiveUsers();
      return reply.send({ success: true, data: users });
    } catch (error) {
      return reply.status(500).send({ success: false, message: 'Error interno del servidor' });
    }
  });

  // GET /users/stats
  fastify.get('/stats', {
    preHandler: [fastify.authenticateToken, requirePermission('users:view')]
  }, async (request, reply) => {
    try {
      const stats = await userService.getUserStats();
      return reply.send({ success: true, data: stats });
    } catch (error) {
      return reply.status(500).send({ success: false, message: 'Error interno del servidor' });
    }
  });

  // GET /users/role/:role
  fastify.get<{ Params: { role: string } }>('/role/:role', {
    preHandler: [fastify.authenticateToken, requirePermission('users:view')]
  }, async (request, reply) => {
    try {
      const users = await userService.getUsersByRole(request.params.role.toUpperCase());
      return reply.send({ success: true, data: users });
    } catch (error) {
      return reply.status(500).send({ success: false, message: 'Error interno del servidor' });
    }
  });

  // GET /users/:id
  fastify.get<{ Params: { id: string } }>('/:id', {
    preHandler: [fastify.authenticateToken, requirePermission('users:view')]
  }, async (request, reply) => {
    try {
      const validation = userParamsSchema.safeParse(request.params);
      if (!validation.success) return reply.status(400).send({ success: false, message: 'ID inválido' });
      const user = await userService.getById(validation.data.id);
      return reply.send({ success: true, data: user });
    } catch (error) {
      if (error instanceof Error && error.message.includes('no encontrado')) {
        return reply.status(404).send({ success: false, message: error.message });
      }
      return reply.status(500).send({ success: false, message: 'Error interno del servidor' });
    }
  });

  // POST /users
  fastify.post('/', {
    preHandler: [fastify.authenticateToken, requirePermission('users:create')]
  }, async (request, reply) => {
    try {
      const validation = createUserSchema.safeParse(request.body);
      if (!validation.success) {
        return reply.status(400).send({ success: false, message: 'Datos inválidos', errors: validation.error.errors });
      }
      const user = await userService.create(validation.data);
      return reply.status(201).send({ success: true, data: user, message: 'Usuario creado exitosamente' });
    } catch (error) {
      if (error instanceof Error && error.message.includes('Ya existe')) {
        return reply.status(409).send({ success: false, message: error.message });
      }
      return reply.status(500).send({ success: false, message: 'Error interno del servidor' });
    }
  });

  // PUT /users/:id
  fastify.put<{ Params: { id: string } }>('/:id', {
    preHandler: [fastify.authenticateToken, requirePermission('users:edit')]
  }, async (request, reply) => {
    try {
      const paramsVal = userParamsSchema.safeParse(request.params);
      const bodyVal = updateUserSchema.safeParse(request.body);
      if (!paramsVal.success) return reply.status(400).send({ success: false, message: 'ID inválido' });
      if (!bodyVal.success) return reply.status(400).send({ success: false, message: 'Datos inválidos', errors: bodyVal.error.errors });
      const user = await userService.update(paramsVal.data.id, bodyVal.data);
      return reply.send({ success: true, data: user, message: 'Usuario actualizado exitosamente' });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message.includes('no encontrado')) return reply.status(404).send({ success: false, message: error.message });
        if (error.message.includes('Ya existe')) return reply.status(409).send({ success: false, message: error.message });
      }
      return reply.status(500).send({ success: false, message: 'Error interno del servidor' });
    }
  });

  // DELETE /users/:id
  fastify.delete<{ Params: { id: string } }>('/:id', {
    preHandler: [fastify.authenticateToken, requirePermission('users:delete')]
  }, async (request, reply) => {
    try {
      const validation = userParamsSchema.safeParse(request.params);
      if (!validation.success) return reply.status(400).send({ success: false, message: 'ID inválido' });
      await userService.delete(validation.data.id);
      return reply.send({ success: true, message: 'Usuario eliminado exitosamente' });
    } catch (error) {
      if (error instanceof Error) {
        if (error.message.includes('no encontrado')) return reply.status(404).send({ success: false, message: error.message });
        if (error.message.includes('no se puede eliminar')) return reply.status(400).send({ success: false, message: error.message });
      }
      return reply.status(500).send({ success: false, message: 'Error interno del servidor' });
    }
  });

  // POST /users/:id/change-password
  fastify.post<{ Params: { id: string }, Body: any }>('/:id/change-password', {
    preHandler: [fastify.authenticateToken, requireOwnershipOrAdmin('id')]
  }, async (request, reply) => {
    try {
      await userService.changePassword(request.params.id, request.body as any);
      return reply.send({ success: true, message: 'Contraseña actualizada exitosamente' });
    } catch (error) {
      return reply.status(400).send({
        success: false,
        message: error instanceof Error ? error.message : 'Error al cambiar contraseña'
      });
    }
  });
}
