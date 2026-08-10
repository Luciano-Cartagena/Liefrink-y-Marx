import type { FastifyInstance } from 'fastify';
import { createCrudRoutes } from './BaseRoutes';
import { UserService } from '../services/UserService';
import { 
  createUserSchema, 
  updateUserSchema, 
  userParamsSchema,
  changePasswordSchema
} from '../types/user';
import { requirePermission, requireRole, requireOwnershipOrAdmin } from '../middleware/authorization';

const userService = new UserService();

export default async function userRoutes(fastify: FastifyInstance) {
  
  // Usar las rutas CRUD base con permisos
  createCrudRoutes(fastify, userService, {
    create: createUserSchema,
    update: updateUserSchema,
    params: userParamsSchema
  }, {
    entityName: 'Usuario',
    entityNamePlural: 'Usuarios',
    searchFields: ['name', 'email'],
    permissions: {
      list: 'users:view',
      create: 'users:create',
      read: 'users:view',
      update: 'users:edit',
      delete: 'users:delete'
    }
  });

  // Rutas adicionales específicas de usuarios
  
  // POST /users/:id/change-password - Cambiar contraseña
  fastify.post<{ 
    Params: { id: string }, 
    Body: any 
  }>('/:id/change-password', {
    preHandler: [
      fastify.authenticateToken,
      requireOwnershipOrAdmin('id')
    ]
  }, async (request, reply) => {
    try {
      const { id } = request.params;
      const passwordData = request.body as any;
      
      await userService.changePassword(id, passwordData);
      
      return reply.send({
        success: true,
        message: 'Contraseña actualizada exitosamente'
      });
      
    } catch (error) {
      console.error('Change password error:', error);
      return reply.status(400).send({
        success: false,
        message: error instanceof Error ? error.message : 'Error al cambiar contraseña'
      });
    }
  });

  // GET /users/role/:role - Obtener usuarios por rol
  fastify.get<{ Params: { role: string } }>('/role/:role', {
    preHandler: [
      fastify.authenticateToken,
      requirePermission('users:view')
    ]
  }, async (request, reply) => {
    try {
      const { role } = request.params;
      const users = await userService.getUsersByRole(role.toUpperCase());
      
      return reply.send({
        success: true,
        data: users
      });
      
    } catch (error) {
      console.error('Get users by role error:', error);
      return reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // GET /users/active - Obtener usuarios activos
  fastify.get('/active', {
    preHandler: [
      fastify.authenticateToken,
      requirePermission('users:view')
    ]
  }, async (request, reply) => {
    try {
      const users = await userService.getActiveUsers();
      
      return reply.send({
        success: true,
        data: users
      });
      
    } catch (error) {
      console.error('Get active users error:', error);
      return reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // GET /users/technicians - Obtener técnicos disponibles
  fastify.get('/technicians', {
    preHandler: [
      fastify.authenticateToken,
      requireRole('ADMIN', 'SUPERVISOR_TECNICO', 'TECH')
    ]
  }, async (request, reply) => {
    try {
      const technicians = await userService.getAvailableTechnicians();
      
      return reply.send({
        success: true,
        data: technicians
      });
      
    } catch (error) {
      console.error('Get technicians error:', error);
      return reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // GET /users/stats - Estadísticas de usuarios
  fastify.get('/stats', {
    preHandler: [
      fastify.authenticateToken,
      requirePermission('users:view')
    ]
  }, async (request, reply) => {
    try {
      const stats = await userService.getUserStats();
      
      return reply.send({
        success: true,
        data: stats
      });
      
    } catch (error) {
      console.error('Get user stats error:', error);
      return reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // GET /users/me - Obtener perfil del usuario actual
  fastify.get('/me', {
    preHandler: [fastify.authenticateToken]
  }, async (request, reply) => {
    try {
      if (!request.user) {
        return reply.status(401).send({
          success: false,
          message: 'No autenticado'
        });
      }

      const user = await userService.getById(request.user.id);
      
      return reply.send({
        success: true,
        data: user
      });
      
    } catch (error) {
      console.error('Get profile error:', error);
      return reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // PUT /users/me - Actualizar perfil del usuario actual
  fastify.put<{ Body: any }>('/me', {
    preHandler: [fastify.authenticateToken]
  }, async (request, reply) => {
    try {
      if (!request.user) {
        return reply.status(401).send({
          success: false,
          message: 'No autenticado'
        });
      }

      const userData = request.body as any;
      const user = await userService.update(request.user.id, userData);
      
      return reply.send({
        success: true,
        data: user,
        message: 'Perfil actualizado exitosamente'
      });
      
    } catch (error) {
      console.error('Update profile error:', error);
      return reply.status(400).send({
        success: false,
        message: error instanceof Error ? error.message : 'Error al actualizar perfil'
      });
    }
  });
}