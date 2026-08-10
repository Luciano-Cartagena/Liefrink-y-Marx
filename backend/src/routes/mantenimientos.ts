import { FastifyInstance } from 'fastify';
import { 
  createMantenimientoSchema, 
  updateMantenimientoSchema, 
  mantenimientoParamsSchema,
  generateMonthlyMaintenanceSchema,
  CreateMantenimientoInput,
  UpdateMantenimientoInput,
  MantenimientoParams,
  GenerateMonthlyMaintenanceInput
} from '../types/mantenimiento.js';
import { mantenimientoService } from '../services/MantenimientoService.js';
import { requirePermission } from '../middleware/authorization.js';

export async function mantenimientosRoutes(fastify: FastifyInstance) {
  
  // Helper function to check multiple permissions (OR logic)
  function requireAnyPermission(...permissions: string[]) {
    return async (request: any, reply: any) => {
      if (!request.user) {
        return reply.status(401).send({
          success: false,
          message: 'No autenticado'
        });
      }

      const { hasPermission } = await import('../types/user.js');
      const hasAnyPermission = permissions.some(permission => 
        hasPermission(request.user.role, permission as any)
      );

      if (!hasAnyPermission) {
        return reply.status(403).send({
          success: false,
          message: 'No tienes permisos para realizar esta acción'
        });
      }
    };
  }
  
  // Obtener todos los mantenimientos
  fastify.get<{
    Querystring: {
      clientId?: string;
      tecnicoAsignado?: string;
      estado?: string;
      mes?: string;
    }
  }>('/', {
    preHandler: [fastify.authenticateToken, requireAnyPermission('mantenimientos:view_all', 'mantenimientos:view_own')]
  }, async (request, reply) => {
    try {
      const { clientId, tecnicoAsignado, estado, mes } = request.query;
      const user = (request as any).user;
      
      // Si el usuario es TECH, solo puede ver sus propios mantenimientos
      const filters: any = { clientId, estado, mes };
      
      if (user.role === 'TECH') {
        filters.tecnicoAsignado = user.id;
      } else if (tecnicoAsignado) {
        filters.tecnicoAsignado = tecnicoAsignado;
      }
      
      const mantenimientos = await mantenimientoService.getAll(filters);
      
      reply.send({
        success: true,
        data: mantenimientos,
        message: 'Mantenimientos obtenidos exitosamente'
      });
    } catch (error) {
      console.error('Error getting mantenimientos:', error);
      reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // Obtener mantenimiento por ID
  fastify.get<{ Params: MantenimientoParams }>('/:id', {
    preHandler: [fastify.authenticateToken, requireAnyPermission('mantenimientos:view_all', 'mantenimientos:view_own')]
  }, async (request, reply) => {
    try {
      const { id } = request.params;
      const user = (request as any).user;
      
      const mantenimiento = await mantenimientoService.getById(id);
      
      if (!mantenimiento) {
        return reply.status(404).send({
          success: false,
          message: 'Mantenimiento no encontrado'
        });
      }
      
      // Si el usuario es TECH, solo puede ver sus propios mantenimientos
      if (user.role === 'TECH' && mantenimiento.tecnicoAsignado !== user.id) {
        return reply.status(403).send({
          success: false,
          message: 'No tienes permisos para ver este mantenimiento'
        });
      }
      
      reply.send({
        success: true,
        data: mantenimiento,
        message: 'Mantenimiento obtenido exitosamente'
      });
    } catch (error) {
      console.error('Error getting mantenimiento:', error);
      reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // Crear nuevo mantenimiento
  fastify.post<{ Body: CreateMantenimientoInput }>('/', {
    preHandler: [fastify.authenticateToken, requirePermission('mantenimientos:create')]
  }, async (request, reply) => {
    try {
      const validatedData = createMantenimientoSchema.parse(request.body);
      
      const mantenimiento = await mantenimientoService.create(validatedData);
      
      reply.status(201).send({
        success: true,
        data: mantenimiento,
        message: 'Mantenimiento creado exitosamente'
      });
    } catch (error) {
      console.error('Error creating mantenimiento:', error);
      
      if (error instanceof Error) {
        if (error.message.includes('Ya existe un mantenimiento')) {
          return reply.status(409).send({
            success: false,
            message: error.message
          });
        }
        
        if (error.message.includes('no encontrado')) {
          return reply.status(404).send({
            success: false,
            message: error.message
          });
        }
      }
      
      reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // Actualizar mantenimiento
  fastify.put<{
    Params: MantenimientoParams;
    Body: UpdateMantenimientoInput;
  }>('/:id', {
    preHandler: [fastify.authenticateToken, requireAnyPermission('mantenimientos:edit_all', 'mantenimientos:edit_own')]
  }, async (request, reply) => {
    try {
      const { id } = request.params;
      const user = (request as any).user;
      
      // Verificar permisos específicos para TECH
      if (user.role === 'TECH') {
        const existingMaintenance = await mantenimientoService.getById(id);
        if (!existingMaintenance || existingMaintenance.tecnicoAsignado !== user.id) {
          return reply.status(403).send({
            success: false,
            message: 'No tienes permisos para editar este mantenimiento'
          });
        }
      }
      
      const validatedData = updateMantenimientoSchema.parse(request.body);
      
      const mantenimiento = await mantenimientoService.update(id, validatedData);
      
      reply.send({
        success: true,
        data: mantenimiento,
        message: 'Mantenimiento actualizado exitosamente'
      });
    } catch (error) {
      console.error('Error updating mantenimiento:', error);
      
      if (error instanceof Error) {
        if (error.message.includes('no encontrado')) {
          return reply.status(404).send({
            success: false,
            message: error.message
          });
        }
      }
      
      reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // Eliminar mantenimiento
  fastify.delete<{ Params: MantenimientoParams }>('/:id', {
    preHandler: [fastify.authenticateToken, requirePermission('mantenimientos:delete')]
  }, async (request, reply) => {
    try {
      const { id } = request.params;
      
      await mantenimientoService.delete(id);
      
      reply.send({
        success: true,
        message: 'Mantenimiento eliminado exitosamente'
      });
    } catch (error) {
      console.error('Error deleting mantenimiento:', error);
      
      if (error instanceof Error && error.message.includes('no encontrado')) {
        return reply.status(404).send({
          success: false,
          message: error.message
        });
      }
      
      reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // Marcar mantenimiento como completado
  fastify.post<{
    Params: MantenimientoParams;
    Body: {
      descripcionTrabajo?: string;
      observaciones?: string;
      numeroRemito?: string;
      fechaRealizada?: string;
    };
  }>('/:id/complete', {
    preHandler: [fastify.authenticateToken, requireAnyPermission('mantenimientos:edit_all', 'mantenimientos:edit_own')]
  }, async (request, reply) => {
    try {
      const { id } = request.params;
      const user = (request as any).user;
      const { descripcionTrabajo, observaciones, numeroRemito, fechaRealizada } = request.body;
      
      // Verificar permisos específicos para TECH
      if (user.role === 'TECH') {
        const existingMaintenance = await mantenimientoService.getById(id);
        if (!existingMaintenance || existingMaintenance.tecnicoAsignado !== user.id) {
          return reply.status(403).send({
            success: false,
            message: 'No tienes permisos para completar este mantenimiento'
          });
        }
      }
      
      const completionData: any = {
        descripcionTrabajo,
        observaciones,
        numeroRemito
      };
      
      if (fechaRealizada) {
        completionData.fechaRealizada = new Date(fechaRealizada);
      }
      
      const mantenimiento = await mantenimientoService.markAsCompleted(id, completionData);
      
      reply.send({
        success: true,
        data: mantenimiento,
        message: 'Mantenimiento marcado como completado'
      });
    } catch (error) {
      console.error('Error completing mantenimiento:', error);
      
      if (error instanceof Error && error.message.includes('no encontrado')) {
        return reply.status(404).send({
          success: false,
          message: error.message
        });
      }
      
      reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // Generar mantenimientos mensuales
  fastify.post<{ Body: GenerateMonthlyMaintenanceInput }>('/generate-monthly', {
    preHandler: [fastify.authenticateToken, requirePermission('mantenimientos:create')]
  }, async (request, reply) => {
    try {
      const { mes } = generateMonthlyMaintenanceSchema.parse(request.body);
      
      const results = await mantenimientoService.generateMonthlyMaintenance(mes);
      
      reply.send({
        success: true,
        data: results,
        message: `Generación completada: ${results.created} creados, ${results.skipped} omitidos, ${results.errors.length} errores`
      });
    } catch (error) {
      console.error('Error generating monthly maintenance:', error);
      reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // Obtener estadísticas de mantenimientos
  fastify.get<{
    Querystring: {
      mes?: string;
      tecnicoAsignado?: string;
    }
  }>('/stats/summary', {
    preHandler: [fastify.authenticateToken, requireAnyPermission('stats:view_all', 'stats:view_own')]
  }, async (request, reply) => {
    try {
      const { mes, tecnicoAsignado } = request.query;
      const user = (request as any).user;
      
      const filters: any = { mes };
      
      // Si el usuario es TECH, solo puede ver sus propias estadísticas
      if (user.role === 'TECH') {
        filters.tecnicoAsignado = user.id;
      } else if (tecnicoAsignado) {
        filters.tecnicoAsignado = tecnicoAsignado;
      }
      
      const stats = await mantenimientoService.getStats(filters);
      
      reply.send({
        success: true,
        data: stats,
        message: 'Estadísticas obtenidas exitosamente'
      });
    } catch (error) {
      console.error('Error getting mantenimiento stats:', error);
      reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // Obtener mantenimientos próximos
  fastify.get('/upcoming/list', {
    preHandler: [fastify.authenticateToken, requireAnyPermission('mantenimientos:view_all', 'mantenimientos:view_own')]
  }, async (request, reply) => {
    try {
      const user = (request as any).user;
      
      // Si el usuario es TECH, solo puede ver sus propios mantenimientos
      const tecnicoId = user.role === 'TECH' ? user.id : undefined;
      
      const mantenimientos = await mantenimientoService.getUpcoming(tecnicoId);
      
      reply.send({
        success: true,
        data: mantenimientos,
        message: 'Mantenimientos próximos obtenidos exitosamente'
      });
    } catch (error) {
      console.error('Error getting upcoming mantenimientos:', error);
      reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // Obtener mantenimientos vencidos
  fastify.get('/overdue/list', {
    preHandler: [fastify.authenticateToken, requireAnyPermission('mantenimientos:view_all', 'mantenimientos:view_own')]
  }, async (request, reply) => {
    try {
      const user = (request as any).user;
      
      // Si el usuario es TECH, solo puede ver sus propios mantenimientos
      const tecnicoId = user.role === 'TECH' ? user.id : undefined;
      
      const mantenimientos = await mantenimientoService.getOverdue(tecnicoId);
      
      reply.send({
        success: true,
        data: mantenimientos,
        message: 'Mantenimientos vencidos obtenidos exitosamente'
      });
    } catch (error) {
      console.error('Error getting overdue mantenimientos:', error);
      reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });
}