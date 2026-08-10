import type { FastifyInstance } from 'fastify';
import { authenticateToken } from '../middleware/auth';
import { requirePermission } from '../middleware/authorization';
import type { BaseService } from '../services/BaseService';
import type { PERMISSIONS_MATRIX } from '../types/user';

/**
 * Generador de rutas CRUD reutilizables con soporte para permisos
 */
export function createCrudRoutes<T, CreateInput, UpdateInput>(
  fastify: FastifyInstance,
  service: BaseService<T, CreateInput, UpdateInput>,
  schemas: {
    create: any;
    update: any;
    params: any;
  },
  config: {
    entityName: string;
    entityNamePlural: string;
    searchFields?: string[];
    permissions?: {
      list?: keyof typeof PERMISSIONS_MATRIX;
      create?: keyof typeof PERMISSIONS_MATRIX;
      read?: keyof typeof PERMISSIONS_MATRIX;
      update?: keyof typeof PERMISSIONS_MATRIX;
      delete?: keyof typeof PERMISSIONS_MATRIX;
    };
  }
) {
  
  const { permissions = {} } = config;

  // GET / - Obtener todos los registros
  const listHandlers = [authenticateToken];
  if (permissions.list) {
    listHandlers.push(requirePermission(permissions.list));
  }

  fastify.get('/', {
    preHandler: listHandlers
  }, async (request, reply) => {
    try {
      const { search } = request.query as { search?: string };
      
      let data;
      if (search && config.searchFields) {
        data = await service.search(search, config.searchFields);
      } else {
        data = await service.getAll();
      }
      
      return reply.send({
        success: true,
        data
      });
      
    } catch (error) {
      console.error(`Get ${config.entityNamePlural} error:`, error);
      return reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // GET /:id - Obtener registro por ID
  const readHandlers = [authenticateToken];
  if (permissions.read) {
    readHandlers.push(requirePermission(permissions.read));
  }

  fastify.get<{ Params: { id: string } }>('/:id', {
    preHandler: readHandlers
  }, async (request, reply) => {
    try {
      const validation = schemas.params.safeParse(request.params);
      
      if (!validation.success) {
        return reply.status(400).send({
          success: false,
          message: 'ID inválido',
          errors: validation.error.errors
        });
      }

      const data = await service.getById(validation.data.id);
      
      return reply.send({
        success: true,
        data
      });
      
    } catch (error) {
      if (error instanceof Error && error.message.includes('no encontrado')) {
        return reply.status(404).send({
          success: false,
          message: error.message
        });
      }
      
      console.error(`Get ${config.entityName} error:`, error);
      return reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // POST / - Crear nuevo registro
  const createHandlers = [authenticateToken];
  if (permissions.create) {
    createHandlers.push(requirePermission(permissions.create));
  }

  fastify.post('/', {
    preHandler: createHandlers
  }, async (request, reply) => {
    try {
      const validation = schemas.create.safeParse(request.body);
      
      if (!validation.success) {
        return reply.status(400).send({
          success: false,
          message: 'Datos inválidos',
          errors: validation.error.errors
        });
      }

      const data = await service.create(validation.data);
      
      return reply.status(201).send({
        success: true,
        data,
        message: `${config.entityName} creado exitosamente`
      });
      
    } catch (error) {
      if (error instanceof Error) {
        if (error.message.includes('Ya existe')) {
          return reply.status(409).send({
            success: false,
            message: error.message
          });
        }
        
        if (error.message.includes('inválido') || error.message.includes('requerido')) {
          return reply.status(400).send({
            success: false,
            message: error.message
          });
        }
      }
      
      console.error(`Create ${config.entityName} error:`, error);
      return reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // PUT /:id - Actualizar registro
  const updateHandlers = [authenticateToken];
  if (permissions.update) {
    updateHandlers.push(requirePermission(permissions.update));
  }

  fastify.put<{ Params: { id: string } }>('/:id', {
    preHandler: updateHandlers
  }, async (request, reply) => {
    try {
      const paramsValidation = schemas.params.safeParse(request.params);
      const bodyValidation = schemas.update.safeParse(request.body);
      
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

      const data = await service.update(
        paramsValidation.data.id, 
        bodyValidation.data
      );
      
      return reply.send({
        success: true,
        data,
        message: `${config.entityName} actualizado exitosamente`
      });
      
    } catch (error) {
      if (error instanceof Error) {
        if (error.message.includes('no encontrado')) {
          return reply.status(404).send({
            success: false,
            message: error.message
          });
        }
        
        if (error.message.includes('Ya existe')) {
          return reply.status(409).send({
            success: false,
            message: error.message
          });
        }
        
        if (error.message.includes('inválido') || error.message.includes('requerido')) {
          return reply.status(400).send({
            success: false,
            message: error.message
          });
        }
      }
      
      console.error(`Update ${config.entityName} error:`, error);
      return reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });

  // DELETE /:id - Eliminar registro
  const deleteHandlers = [authenticateToken];
  if (permissions.delete) {
    deleteHandlers.push(requirePermission(permissions.delete));
  }

  fastify.delete<{ Params: { id: string } }>('/:id', {
    preHandler: deleteHandlers
  }, async (request, reply) => {
    try {
      const validation = schemas.params.safeParse(request.params);
      
      if (!validation.success) {
        return reply.status(400).send({
          success: false,
          message: 'ID inválido',
          errors: validation.error.errors
        });
      }

      await service.delete(validation.data.id);
      
      return reply.send({
        success: true,
        message: `${config.entityName} eliminado exitosamente`
      });
      
    } catch (error) {
      if (error instanceof Error) {
        if (error.message.includes('no encontrado')) {
          return reply.status(404).send({
            success: false,
            message: error.message
          });
        }
        
        if (error.message.includes('no se puede eliminar')) {
          return reply.status(400).send({
            success: false,
            message: error.message
          });
        }
      }
      
      console.error(`Delete ${config.entityName} error:`, error);
      return reply.status(500).send({
        success: false,
        message: 'Error interno del servidor'
      });
    }
  });
}