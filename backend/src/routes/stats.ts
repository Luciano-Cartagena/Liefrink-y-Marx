import type { FastifyInstance } from 'fastify';
import { StatsService } from '../services/StatsService';
import { requirePermission } from '../middleware/authorization';

const statsService = new StatsService();

export default async function statsRoutes(fastify: FastifyInstance) {
  
  // GET /stats/dashboard - Estadísticas del dashboard
  fastify.get('/dashboard', {
    preHandler: [fastify.authenticateToken]
  }, async (request, reply) => {
    try {
      if (!request.user) {
        return reply.status(401).send({
          success: false,
          message: 'No autenticado'
        });
      }

      // Pasar información del usuario al servicio
      const stats = await statsService.getDashboardStats(
        request.user.id,
        request.user.role
      );
      
      return reply.send({
        success: true,
        data: stats
      });
      
    } catch (error) {
      console.error('Get dashboard stats error:', error);
      return reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // GET /stats/clients - Estadísticas de clientes
  fastify.get('/clients', {
    preHandler: [fastify.authenticateToken, requirePermission('stats:view_all')]
  }, async (request, reply) => {
    try {
      const stats = await statsService.getClientStats();
      
      return reply.send({
        success: true,
        data: stats
      });
      
    } catch (error) {
      console.error('Get client stats error:', error);
      return reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // GET /stats/reclamos - Estadísticas de reclamos
  fastify.get('/reclamos', {
    preHandler: [fastify.authenticateToken, requirePermission('stats:view_all')]
  }, async (request, reply) => {
    try {
      const stats = await statsService.getReclamoStats();
      
      return reply.send({
        success: true,
        data: stats
      });
      
    } catch (error) {
      console.error('Get reclamo stats error:', error);
      return reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // GET /stats/summary - Resumen general
  fastify.get('/summary', {
    preHandler: [fastify.authenticateToken, requirePermission('stats:view_all')]
  }, async (request, reply) => {
    try {
      const stats = await statsService.getSummaryStats();
      
      return reply.send({
        success: true,
        data: stats
      });
      
    } catch (error) {
      console.error('Get summary stats error:', error);
      return reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // GET /stats/my-stats - Estadísticas personales del técnico
  fastify.get('/my-stats', {
    preHandler: [fastify.authenticateToken]
  }, async (request, reply) => {
    try {
      if (!request.user) {
        return reply.status(401).send({
          success: false,
          message: 'No autenticado'
        });
      }

      const stats = await statsService.getMyStats(request.user.id);
      
      return reply.send({
        success: true,
        data: stats
      });
      
    } catch (error) {
      console.error('Get my stats error:', error);
      return reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // GET /stats/trends - Tendencias de servicios (últimos 7 días)
  fastify.get('/trends', {
    preHandler: [fastify.authenticateToken]
  }, async (request, reply) => {
    try {
      const trends = await statsService.getTrendsStats();
      
      return reply.send({
        success: true,
        data: trends
      });
      
    } catch (error) {
      console.error('Get trends stats error:', error);
      return reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // GET /stats/urgent - Servicios urgentes (CRÍTICA)
  fastify.get('/urgent', {
    preHandler: [fastify.authenticateToken]
  }, async (request, reply) => {
    try {
      const urgent = await statsService.getUrgentServices();
      
      return reply.send({
        success: true,
        data: urgent
      });
      
    } catch (error) {
      console.error('Get urgent services error:', error);
      return reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // GET /stats/my-pending - Servicios pendientes del usuario
  fastify.get('/my-pending', {
    preHandler: [fastify.authenticateToken]
  }, async (request, reply) => {
    try {
      if (!request.user) {
        return reply.status(401).send({
          success: false,
          message: 'No autenticado'
        });
      }

      const pending = await statsService.getMyPendingServices(request.user.id);
      
      return reply.send({
        success: true,
        data: pending
      });
      
    } catch (error) {
      console.error('Get my pending services error:', error);
      return reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });
}