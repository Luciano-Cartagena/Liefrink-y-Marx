import { PrismaClient } from '@prisma/client';
import { CreateTipoCentralInput, UpdateTipoCentralInput } from '../types/tipoCentral';

const prisma = new PrismaClient();

export class TipoCentralService {
  // Obtener todos los tipos de centrales
  async getAll(includeInactive: boolean = false) {
    const where = includeInactive ? {} : { activo: true };
    
    const tipos = await prisma.tipoCentral.findMany({
      where,
      orderBy: { nombre: 'asc' }
    });
    
    return tipos.map(tipo => ({
      ...tipo,
      submodelos: JSON.parse(tipo.submodelos)
    }));
  }

  // Obtener un tipo de central por ID
  async getById(id: string) {
    const tipo = await prisma.tipoCentral.findUnique({
      where: { id },
      include: {
        clienteCentrales: {
          include: {
            client: {
              select: {
                id: true,
                name: true,
                company: true
              }
            }
          }
        }
      }
    });
    
    if (!tipo) {
      throw new Error('Tipo de central no encontrado');
    }
    
    return {
      ...tipo,
      submodelos: JSON.parse(tipo.submodelos)
    };
  }

  // Crear tipo de central
  async create(data: CreateTipoCentralInput) {
    // Verificar que no exista un tipo con el mismo nombre
    const existing = await prisma.tipoCentral.findUnique({
      where: { nombre: data.nombre }
    });
    
    if (existing) {
      throw new Error(`Ya existe un tipo de central con el nombre "${data.nombre}"`);
    }
    
    const tipo = await prisma.tipoCentral.create({
      data: {
        nombre: data.nombre,
        descripcion: data.descripcion,
        submodelos: JSON.stringify(data.submodelos),
        activo: data.activo ?? true
      }
    });
    
    return {
      ...tipo,
      submodelos: JSON.parse(tipo.submodelos)
    };
  }

  // Actualizar tipo de central
  async update(id: string, data: UpdateTipoCentralInput) {
    // Verificar que existe
    const existing = await prisma.tipoCentral.findUnique({
      where: { id }
    });
    
    if (!existing) {
      throw new Error('Tipo de central no encontrado');
    }
    
    // Si se cambia el nombre, verificar que no exista otro con ese nombre
    if (data.nombre && data.nombre !== existing.nombre) {
      const duplicate = await prisma.tipoCentral.findUnique({
        where: { nombre: data.nombre }
      });
      
      if (duplicate) {
        throw new Error(`Ya existe un tipo de central con el nombre "${data.nombre}"`);
      }
    }
    
    const updateData: any = {};
    if (data.nombre) updateData.nombre = data.nombre;
    if (data.descripcion !== undefined) updateData.descripcion = data.descripcion;
    if (data.submodelos) updateData.submodelos = JSON.stringify(data.submodelos);
    if (data.activo !== undefined) updateData.activo = data.activo;
    
    const tipo = await prisma.tipoCentral.update({
      where: { id },
      data: updateData
    });
    
    return {
      ...tipo,
      submodelos: JSON.parse(tipo.submodelos)
    };
  }

  // Eliminar tipo de central
  async delete(id: string) {
    // Verificar que no esté en uso
    const inUse = await prisma.clienteCentral.count({
      where: { tipoCentralId: id }
    });
    
    if (inUse > 0) {
      throw new Error(`No se puede eliminar este tipo de central porque está siendo usado por ${inUse} cliente(s)`);
    }
    
    await prisma.tipoCentral.delete({
      where: { id }
    });
    
    return { success: true };
  }

  // Activar/Desactivar tipo de central
  async toggleActive(id: string) {
    const tipo = await prisma.tipoCentral.findUnique({
      where: { id }
    });
    
    if (!tipo) {
      throw new Error('Tipo de central no encontrado');
    }
    
    const updated = await prisma.tipoCentral.update({
      where: { id },
      data: { activo: !tipo.activo }
    });
    
    return {
      ...updated,
      submodelos: JSON.parse(updated.submodelos)
    };
  }
}
