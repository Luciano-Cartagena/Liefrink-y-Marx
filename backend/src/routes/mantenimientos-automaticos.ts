import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { MantenimientoAutomaticoService } from '../services/MantenimientoAutomaticoService';

const mantenimientoService = new MantenimientoAutomaticoService();

export async function mantenimientosAutomaticosRoutes(fastify: FastifyInstance) {
  /**
   * POST /mantenimientos-automaticos/generar
   * Genera mantenimientos manualmente (solo admin/supervisor)
   */
  fastify.post('/generar', {
    preHandler: [fastify.authenticateToken]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      // Verificar que el usuario sea admin o supervisor
      const user = request.user as any;
      if (!user || (user.role !== 'ADMIN' && user.role !== 'SUPERVISOR_TECNICO')) {
        return reply.status(403).send({
          success: false,
          message: 'No tienes permisos para realizar esta acción'
        });
      }

      const result = await mantenimientoService.generarMantenimientosManual();
      
      return reply.send(result);
    } catch (error) {
      console.error('Error en endpoint de generación:', error);
      return reply.status(500).send({
        success: false,
        message: 'Error generando mantenimientos automáticos'
      });
    }
  });

  /**
   * POST /mantenimientos-automaticos/recuperar
   * Recupera mantenimientos pendientes de días anteriores
   */
  fastify.post<{ Body: { dias?: number } }>('/recuperar', {
    preHandler: [fastify.authenticateToken]
  }, async (request: FastifyRequest<{ Body: { dias?: number } }>, reply: FastifyReply) => {
    try {
      // Verificar que el usuario sea admin o supervisor
      const user = request.user as any;
      if (!user || (user.role !== 'ADMIN' && user.role !== 'SUPERVISOR_TECNICO')) {
        return reply.status(403).send({
          success: false,
          message: 'No tienes permisos para realizar esta acción'
        });
      }

      const { dias = 7 } = request.body || {};
      const result = await mantenimientoService.recuperarMantenimientosPendientes(dias);
      
      return reply.send(result);
    } catch (error) {
      console.error('Error recuperando mantenimientos:', error);
      return reply.status(500).send({
        success: false,
        message: 'Error recuperando mantenimientos pendientes'
      });
    }
  });

  /**
   * GET /mantenimientos-automaticos/historial
   * Obtiene el historial de ejecuciones
   */
  fastify.get<{ Querystring: { limit?: string } }>('/historial', {
    preHandler: [fastify.authenticateToken]
  }, async (request: FastifyRequest<{ Querystring: { limit?: string } }>, reply: FastifyReply) => {
    try {
      const user = request.user as any;
      if (!user || (user.role !== 'ADMIN' && user.role !== 'SUPERVISOR_TECNICO')) {
        return reply.status(403).send({
          success: false,
          message: 'No tienes permisos para ver el historial'
        });
      }

      const limit = request.query.limit ? parseInt(request.query.limit) : 30;
      const historial = await mantenimientoService.obtenerHistorial(limit);
      
      return reply.send({
        success: true,
        data: historial
      });
    } catch (error) {
      console.error('Error obteniendo historial:', error);
      return reply.status(500).send({
        success: false,
        message: 'Error obteniendo historial'
      });
    }
  });

  /**
   * GET /mantenimientos-automaticos/estadisticas
   * Obtiene estadísticas del sistema de mantenimientos
   */
  fastify.get('/estadisticas', {
    preHandler: [fastify.authenticateToken]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = request.user as any;
      if (!user || (user.role !== 'ADMIN' && user.role !== 'SUPERVISOR_TECNICO')) {
        return reply.status(403).send({
          success: false,
          message: 'No tienes permisos para ver estadísticas'
        });
      }

      const estadisticas = await mantenimientoService.obtenerEstadisticas();
      
      return reply.send({
        success: true,
        data: estadisticas
      });
    } catch (error) {
      console.error('Error obteniendo estadísticas:', error);
      return reply.status(500).send({
        success: false,
        message: 'Error obteniendo estadísticas'
      });
    }
  });
}
