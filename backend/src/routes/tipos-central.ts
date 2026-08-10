import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { TipoCentralService } from '../services/TipoCentralService';
import { createTipoCentralSchema, updateTipoCentralSchema } from '../types/tipoCentral';

const service = new TipoCentralService();

export default async function tiposCentralRoutes(fastify: FastifyInstance) {
  // Obtener todos los tipos de centrales
  fastify.get('/', {
    preHandler: [fastify.authenticateToken]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { includeInactive } = request.query as { includeInactive?: string };
      const tipos = await service.getAll(includeInactive === 'true');
      
      return reply.send({
        success: true,
        data: tipos
      });
    } catch (error: any) {
      console.error('Error getting tipos central:', error);
      return reply.status(500).send({
        success: false,
        message: error.message || 'Error al obtener tipos de centrales'
      });
    }
  });

  // Obtener un tipo de central por ID
  fastify.get('/:id', {
    preHandler: [fastify.authenticateToken]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { id } = request.params as { id: string };
      const tipo = await service.getById(id);
      
      return reply.send({
        success: true,
        data: tipo
      });
    } catch (error: any) {
      console.error('Error getting tipo central:', error);
      return reply.status(error.message.includes('no encontrado') ? 404 : 500).send({
        success: false,
        message: error.message || 'Error al obtener tipo de central'
      });
    }
  });

  // Crear tipo de central (solo ADMIN)
  fastify.post('/', {
    preHandler: [fastify.authenticateToken]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const validatedData = createTipoCentralSchema.parse(request.body);
      const tipo = await service.create(validatedData);
      
      return reply.status(201).send({
        success: true,
        message: 'Tipo de central creado correctamente',
        data: tipo
      });
    } catch (error: any) {
      console.error('Error creating tipo central:', error);
      
      if (error.name === 'ZodError') {
        return reply.status(400).send({
          success: false,
          message: 'Datos inválidos',
          errors: error.errors
        });
      }
      
      return reply.status(400).send({
        success: false,
        message: error.message || 'Error al crear tipo de central'
      });
    }
  });

  // Actualizar tipo de central (solo ADMIN)
  fastify.put('/:id', {
    preHandler: [fastify.authenticateToken]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { id } = request.params as { id: string };
      const validatedData = updateTipoCentralSchema.parse(request.body);
      const tipo = await service.update(id, validatedData);
      
      return reply.send({
        success: true,
        message: 'Tipo de central actualizado correctamente',
        data: tipo
      });
    } catch (error: any) {
      console.error('Error updating tipo central:', error);
      
      if (error.name === 'ZodError') {
        return reply.status(400).send({
          success: false,
          message: 'Datos inválidos',
          errors: error.errors
        });
      }
      
      return reply.status(error.message.includes('no encontrado') ? 404 : 400).send({
        success: false,
        message: error.message || 'Error al actualizar tipo de central'
      });
    }
  });

  // Eliminar tipo de central (solo ADMIN)
  fastify.delete('/:id', {
    preHandler: [fastify.authenticateToken]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { id } = request.params as { id: string };
      await service.delete(id);
      
      return reply.send({
        success: true,
        message: 'Tipo de central eliminado correctamente'
      });
    } catch (error: any) {
      console.error('Error deleting tipo central:', error);
      return reply.status(400).send({
        success: false,
        message: error.message || 'Error al eliminar tipo de central'
      });
    }
  });

  // Activar/Desactivar tipo de central (solo ADMIN)
  fastify.patch('/:id/toggle-active', {
    preHandler: [fastify.authenticateToken]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { id } = request.params as { id: string };
      const tipo = await service.toggleActive(id);
      
      return reply.send({
        success: true,
        message: `Tipo de central ${tipo.activo ? 'activado' : 'desactivado'} correctamente`,
        data: tipo
      });
    } catch (error: any) {
      console.error('Error toggling tipo central:', error);
      return reply.status(error.message.includes('no encontrado') ? 404 : 400).send({
        success: false,
        message: error.message || 'Error al cambiar estado del tipo de central'
      });
    }
  });
}
