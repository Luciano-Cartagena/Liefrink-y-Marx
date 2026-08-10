import { prisma } from '../lib/prisma';

/**
 * Servicio base reutilizable para operaciones CRUD
 */
export abstract class BaseService<T, CreateInput, UpdateInput> {
  protected model: any;
  protected modelName: string;

  constructor(model: any, modelName: string) {
    this.model = model;
    this.modelName = modelName;
  }

  // Obtener todos los registros
  async getAll(orderBy: any = { createdAt: 'desc' }) {
    return this.model.findMany({
      orderBy
    });
  }

  // Obtener registro por ID
  async getById(id: string): Promise<T> {
    const record = await this.model.findUnique({
      where: { id }
    });
    
    if (!record) {
      throw new Error(`${this.modelName} no encontrado`);
    }
    
    return record;
  }

  // Crear nuevo registro
  async create(data: CreateInput): Promise<T> {
    // Validaciones específicas se implementan en las subclases
    await this.validateCreate(data);
    
    return this.model.create({
      data: this.transformCreateData(data)
    });
  }

  // Actualizar registro
  async update(id: string, data: UpdateInput): Promise<T> {
    // Verificar que el registro existe
    await this.getById(id);
    
    // Validaciones específicas se implementan en las subclases
    await this.validateUpdate(id, data);
    
    return this.model.update({
      where: { id },
      data: this.transformUpdateData(data)
    });
  }

  // Eliminar registro
  async delete(id: string): Promise<void> {
    // Verificar que el registro existe
    await this.getById(id);
    
    // Validaciones específicas se implementan en las subclases
    await this.validateDelete(id);
    
    await this.model.delete({
      where: { id }
    });
  }

  // Buscar registros
  async search(query: string, searchFields: string[] = []): Promise<T[]> {
    if (searchFields.length === 0) {
      return this.getAll();
    }

    return this.model.findMany({
      where: {
        OR: searchFields.map(field => ({
          [field]: { contains: query }
        }))
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  // Métodos abstractos para implementar en subclases
  protected async validateCreate(data: CreateInput): Promise<void> {
    // Implementar validaciones específicas en subclases
  }

  protected async validateUpdate(id: string, data: UpdateInput): Promise<void> {
    // Implementar validaciones específicas en subclases
  }

  protected async validateDelete(id: string): Promise<void> {
    // Implementar validaciones específicas en subclases
  }

  protected transformCreateData(data: CreateInput): any {
    // Transformar datos antes de crear (implementar en subclases si es necesario)
    return data;
  }

  protected transformUpdateData(data: UpdateInput): any {
    // Transformar datos antes de actualizar (implementar en subclases si es necesario)
    return data;
  }
}