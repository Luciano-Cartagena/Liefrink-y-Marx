import type { FastifyInstance } from 'fastify';
import { ClientService } from '../services/clientService';
import { authenticateToken } from '../middleware/auth';
import { 
  createClientSchema, 
  updateClientSchema, 
  clientParamsSchema 
} from '../types/client';

const clientService = new ClientService();

export default async function clientRoutes(fastify: FastifyInstance) {
  
  // Middleware de autenticación para todas las rutas
  fastify.addHook('preHandler', authenticateToken);

  // POST /clients/import - Importar clientes desde archivo
  fastify.post('/import', async (request, reply) => {
    try {
      const data = await request.file();
      
      if (!data) {
        return reply.status(400).send({
          success: false,
          message: 'No se proporcionó ningún archivo'
        });
      }

      const result = await clientService.importClients(data);
      
      return reply.send({
        success: true,
        data: result,
        message: 'Importación completada'
      });
      
    } catch (error) {
      console.error('Import clients error:', error);
      return reply.status(500).send({
        success: false,
        message: error instanceof Error ? error.message : 'Error interno del servidor'
      });
    }
  });

  // POST /clients/preview-import - Vista previa de importación
  fastify.post('/preview-import', async (request, reply) => {
    try {
      const data = await request.file();
      
      if (!data) {
        return reply.status(400).send({
          success: false,
          message: 'No se proporcionó ningún archivo'
        });
      }

      const preview = await clientService.previewImport(data);
      
      return reply.send({
        success: true,
        data: preview
      });
      
    } catch (error) {
      console.error('Preview import error:', error);
      return reply.status(500).send({
        success: false,
        message: error instanceof Error ? error.message : 'Error interno del servidor'
      });
    }
  });

  // GET /clients - Obtener todos los clientes
  fastify.get('/', async (request, reply) => {
    try {
      const { search } = request.query as { search?: string };
      
      let clients;
      if (search) {
        clients = await clientService.searchClients(search);
      } else {
        clients = await clientService.getAllClients();
      }
      
      return reply.send({
        success: true,
        data: clients
      });
      
    } catch (error) {
      console.error('Get clients error:', error);
      return reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // GET /clients/:id - Obtener cliente por ID
  fastify.get<{ Params: { id: string } }>('/:id', async (request, reply) => {
    try {
      const validation = clientParamsSchema.safeParse(request.params);
      
      if (!validation.success) {
        return reply.status(400).send({
          success: false,
          message: 'ID inválido',
          errors: validation.error.errors
        });
      }

      const client = await clientService.getClientById(validation.data.id);
      
      return reply.send({
        success: true,
        data: client
      });
      
    } catch (error) {
      if (error instanceof Error && error.message === 'Cliente no encontrado') {
        return reply.status(404).send({
          success: false,
          message: error.message
        });
      }
      
      console.error('Get client error:', error);
      return reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // POST /clients - Crear nuevo cliente
  fastify.post('/', async (request, reply) => {
    try {
      const validation = createClientSchema.safeParse(request.body);
      
      if (!validation.success) {
        return reply.status(400).send({
          success: false,
          message: 'Datos inválidos',
          errors: validation.error.errors
        });
      }

      const client = await clientService.createClient(validation.data);
      
      return reply.status(201).send({
        success: true,
        data: client,
        message: 'Cliente creado exitosamente'
      });
      
    } catch (error) {
      if (error instanceof Error && error.message.includes('Ya existe un cliente')) {
        return reply.status(409).send({
          success: false,
          message: error.message
        });
      }
      
      console.error('Create client error:', error);
      return reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // PUT /clients/:id - Actualizar cliente
  fastify.put<{ Params: { id: string } }>('/:id', async (request, reply) => {
    try {
      const paramsValidation = clientParamsSchema.safeParse(request.params);
      const bodyValidation = updateClientSchema.safeParse(request.body);
      
      if (!paramsValidation.success) {
        return reply.status(400).send({
          success: false,
          message: 'ID inválido',
          errors: paramsValidation.error.errors
        });
      }
      
      if (!bodyValidation.success) {
        return reply.status(400).send({
          success: false,
          message: 'Datos inválidos',
          errors: bodyValidation.error.errors
        });
      }

      const client = await clientService.updateClient(
        paramsValidation.data.id, 
        bodyValidation.data
      );
      
      return reply.send({
        success: true,
        data: client,
        message: 'Cliente actualizado exitosamente'
      });
      
    } catch (error) {
      if (error instanceof Error) {
        if (error.message === 'Cliente no encontrado') {
          return reply.status(404).send({
            success: false,
            message: error.message
          });
        }
        
        if (error.message.includes('Ya existe un cliente')) {
          return reply.status(409).send({
            success: false,
            message: error.message
          });
        }
      }
      
      console.error('Update client error:', error);
      return reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // DELETE /clients/:id - Eliminar cliente
  fastify.delete<{ Params: { id: string } }>('/:id', async (request, reply) => {
    try {
      const validation = clientParamsSchema.safeParse(request.params);
      
      if (!validation.success) {
        return reply.status(400).send({
          success: false,
          message: 'ID inválido',
          errors: validation.error.errors
        });
      }

      await clientService.deleteClient(validation.data.id);
      
      return reply.send({
        success: true,
        message: 'Cliente eliminado exitosamente'
      });
      
    } catch (error) {
      if (error instanceof Error && error.message === 'Cliente no encontrado') {
        return reply.status(404).send({
          success: false,
          message: error.message
        });
      }
      
      console.error('Delete client error:', error);
      return reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });
}