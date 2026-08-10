import { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { ClienteCentralService } from '../services/ClienteCentralService';
import { createClienteCentralSchema, updateClienteCentralSchema } from '../types/clienteCentral';

const service = new ClienteCentralService();

export default async function clienteCentralesRoutes(fastify: FastifyInstance) {
  // Obtener todas las centrales de un cliente
  fastify.get('/client/:clientId', {
    preHandler: [fastify.authenticateToken]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { clientId } = request.params as { clientId: string };
      const centrales = await service.getByClientId(clientId);
      
      return reply.send({
        success: true,
        data: centrales
      });
    } catch (error: any) {
      console.error('Error getting cliente centrales:', error);
      return reply.status(500).send({
        success: false,
        message: error.message || 'Error al obtener centrales del cliente'
      });
    }
  });

  // Obtener una central específica
  fastify.get('/:id', {
    preHandler: [fastify.authenticateToken]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { id } = request.params as { id: string };
      const central = await service.getById(id);
      
      return reply.send({
        success: true,
        data: central
      });
    } catch (error: any) {
      console.error('Error getting cliente central:', error);
      return reply.status(error.message.includes('no encontrada') ? 404 : 500).send({
        success: false,
        message: error.message || 'Error al obtener central'
      });
    }
  });

  // Crear central para un cliente
  fastify.post('/', {
    preHandler: [fastify.authenticateToken]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const validatedData = createClienteCentralSchema.parse(request.body);
      const central = await service.create(validatedData);
      
      return reply.status(201).send({
        success: true,
        message: 'Central agregada correctamente',
        data: central
      });
    } catch (error: any) {
      console.error('Error creating cliente central:', error);
      
      if (error.name === 'ZodError') {
        return reply.status(400).send({
          success: false,
          message: 'Datos inválidos',
          errors: error.errors
        });
      }
      
      return reply.status(400).send({
        success: false,
        message: error.message || 'Error al agregar central'
      });
    }
  });

  // Actualizar central
  fastify.put('/:id', {
    preHandler: [fastify.authenticateToken]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { id } = request.params as { id: string };
      const validatedData = updateClienteCentralSchema.parse(request.body);
      const central = await service.update(id, validatedData);
      
      return reply.send({
        success: true,
        message: 'Central actualizada correctamente',
        data: central
      });
    } catch (error: any) {
      console.error('Error updating cliente central:', error);
      
      if (error.name === 'ZodError') {
        return reply.status(400).send({
          success: false,
          message: 'Datos inválidos',
          errors: error.errors
        });
      }
      
      return reply.status(error.message.includes('no encontrada') ? 404 : 400).send({
        success: false,
        message: error.message || 'Error al actualizar central'
      });
    }
  });

  // Eliminar central
  fastify.delete('/:id', {
    preHandler: [fastify.authenticateToken]
  }, async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { id } = request.params as { id: string };
      await service.delete(id);
      
      return reply.send({
        success: true,
        message: 'Central eliminada correctamente'
      });
    } catch (error: any) {
      console.error('Error deleting cliente central:', error);
      return reply.status(error.message.includes('no encontrada') ? 404 : 400).send({
        success: false,
        message: error.message || 'Error al eliminar central'
      });
    }
  });
}
