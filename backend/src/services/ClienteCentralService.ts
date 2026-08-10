import { PrismaClient } from '@prisma/client';
import { CreateClienteCentralInput, UpdateClienteCentralInput } from '../types/clienteCentral';

const prisma = new PrismaClient();

export class ClienteCentralService {
  // Obtener todas las centrales de un cliente
  async getByClientId(clientId: string) {
    const centrales = await prisma.clienteCentral.findMany({
      where: { clientId },
      include: {
        tipoCentral: true
      },
      orderBy: { createdAt: 'asc' }
    });
    
    return centrales.map(central => ({
      ...central,
      tipoCentral: {
        ...central.tipoCentral,
        submodelos: JSON.parse(central.tipoCentral.submodelos)
      }
    }));
  }

  // Obtener una central específica
  async getById(id: string) {
    const central = await prisma.clienteCentral.findUnique({
      where: { id },
      include: {
        tipoCentral: true,
        client: {
          select: {
            id: true,
            name: true,
            company: true,
            email: true
          }
        }
      }
    });
    
    if (!central) {
      throw new Error('Central no encontrada');
    }
    
    return {
      ...central,
      tipoCentral: {
        ...central.tipoCentral,
        submodelos: JSON.parse(central.tipoCentral.submodelos)
      }
    };
  }

  // Crear central para un cliente
  async create(data: CreateClienteCentralInput) {
    // Verificar que el cliente existe
    const client = await prisma.client.findUnique({
      where: { id: data.clientId }
    });
    
    if (!client) {
      throw new Error('Cliente no encontrado');
    }
    
    // Verificar que el tipo de central existe
    const tipoCentral = await prisma.tipoCentral.findUnique({
      where: { id: data.tipoCentralId }
    });
    
    if (!tipoCentral) {
      throw new Error('Tipo de central no encontrado');
    }
    
    if (!tipoCentral.activo) {
      throw new Error('El tipo de central seleccionado no está activo');
    }
    
    const central = await prisma.clienteCentral.create({
      data: {
        clientId: data.clientId,
        tipoCentralId: data.tipoCentralId,
        submodelo: data.submodelo,
        numeroSerie: data.numeroSerie,
        ubicacion: data.ubicacion,
        observaciones: data.observaciones
      },
      include: {
        tipoCentral: true
      }
    });
    
    return {
      ...central,
      tipoCentral: {
        ...central.tipoCentral,
        submodelos: JSON.parse(central.tipoCentral.submodelos)
      }
    };
  }

  // Actualizar central
  async update(id: string, data: UpdateClienteCentralInput) {
    // Verificar que existe
    const existing = await prisma.clienteCentral.findUnique({
      where: { id }
    });
    
    if (!existing) {
      throw new Error('Central no encontrada');
    }
    
    // Si se cambia el tipo de central, verificar que existe y está activo
    if (data.tipoCentralId) {
      const tipoCentral = await prisma.tipoCentral.findUnique({
        where: { id: data.tipoCentralId }
      });
      
      if (!tipoCentral) {
        throw new Error('Tipo de central no encontrado');
      }
      
      if (!tipoCentral.activo) {
        throw new Error('El tipo de central seleccionado no está activo');
      }
    }
    
    const central = await prisma.clienteCentral.update({
      where: { id },
      data: {
        tipoCentralId: data.tipoCentralId,
        submodelo: data.submodelo,
        numeroSerie: data.numeroSerie,
        ubicacion: data.ubicacion,
        observaciones: data.observaciones
      },
      include: {
        tipoCentral: true
      }
    });
    
    return {
      ...central,
      tipoCentral: {
        ...central.tipoCentral,
        submodelos: JSON.parse(central.tipoCentral.submodelos)
      }
    };
  }

  // Eliminar central
  async delete(id: string) {
    const central = await prisma.clienteCentral.findUnique({
      where: { id }
    });
    
    if (!central) {
      throw new Error('Central no encontrada');
    }
    
    await prisma.clienteCentral.delete({
      where: { id }
    });
    
    return { success: true };
  }
}
