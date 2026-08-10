import { PrismaClient } from '@prisma/client';
import { 
  CreateMantenimientoInput, 
  UpdateMantenimientoInput,
  MantenimientoResponse,
  getCurrentMonth,
  getNextMonth
} from '../types/mantenimiento.js';

const prisma = new PrismaClient();

// Include estándar para cliente con centrales
const clientInclude = {
  select: {
    id: true,
    name: true,
    email: true,
    company: true,
    address: true,
    tipoCentral: true, // Deprecated pero mantenido por compatibilidad
    submodelo: true, // Deprecated pero mantenido por compatibilidad
    centrales: {
      include: {
        tipoCentral: true
      },
      orderBy: { createdAt: 'asc' as const }
    }
  }
};

export class MantenimientoService {
  
  // Obtener todos los mantenimientos con filtros opcionales
  async getAll(filters?: {
    clientId?: string;
    tecnicoAsignado?: string;
    estado?: string;
    mes?: string;
  }): Promise<MantenimientoResponse[]> {
    const where: any = {};
    
    if (filters?.clientId) {
      where.clientId = filters.clientId;
    }
    
    if (filters?.tecnicoAsignado) {
      where.tecnicoAsignado = filters.tecnicoAsignado;
    }
    
    if (filters?.estado) {
      where.estado = filters.estado;
    }
    
    if (filters?.mes) {
      where.mes = filters.mes;
    }

    const mantenimientos = await prisma.mantenimiento.findMany({
      where,
      include: {
        client: clientInclude,
        assignedTechnician: {
          select: {
            id: true,
            name: true,
            email: true,
            numeroTecnico: true
          }
        }
      },
      orderBy: [
        { fechaProgramada: 'asc' },
        { createdAt: 'desc' }
      ]
    });

    // Parsear submodelos de JSON en centrales
    return mantenimientos.map(mantenimiento => ({
      ...mantenimiento,
      client: mantenimiento.client ? {
        ...mantenimiento.client,
        centrales: mantenimiento.client.centrales?.map(central => ({
          ...central,
          tipoCentral: {
            ...central.tipoCentral,
            submodelos: JSON.parse(central.tipoCentral.submodelos as any)
          }
        }))
      } : mantenimiento.client
    })) as MantenimientoResponse[];
  }

  // Obtener mantenimiento por ID
  async getById(id: string): Promise<MantenimientoResponse | null> {
    const mantenimiento = await prisma.mantenimiento.findUnique({
      where: { id },
      include: {
        client: clientInclude,
        assignedTechnician: {
          select: {
            id: true,
            name: true,
            email: true,
            numeroTecnico: true
          }
        }
      }
    });

    if (!mantenimiento) {
      return null;
    }

    // Parsear submodelos de JSON en centrales
    if (mantenimiento.client && mantenimiento.client.centrales) {
      mantenimiento.client.centrales = mantenimiento.client.centrales.map(central => ({
        ...central,
        tipoCentral: {
          ...central.tipoCentral,
          submodelos: JSON.parse(central.tipoCentral.submodelos as any)
        }
      })) as any;
    }

    return mantenimiento;
  }

  // Crear nuevo mantenimiento
  async create(data: CreateMantenimientoInput): Promise<MantenimientoResponse> {
    // Verificar que el cliente existe
    const client = await prisma.client.findUnique({
      where: { id: data.clientId }
    });

    if (!client) {
      throw new Error('Cliente no encontrado');
    }

    // Verificar que el técnico existe (si se proporciona)
    if (data.tecnicoAsignado) {
      const technician = await prisma.user.findUnique({
        where: { id: data.tecnicoAsignado }
      });

      if (!technician) {
        throw new Error('Técnico no encontrado');
      }

      if (technician.role !== 'TECH' && technician.role !== 'SUPERVISOR_TECNICO') {
        throw new Error('El usuario asignado debe ser un técnico o supervisor');
      }
    }

    // Verificar que no existe ya un mantenimiento para este cliente en este mes
    const existingMaintenance = await prisma.mantenimiento.findFirst({
      where: {
        clientId: data.clientId,
        mes: data.mes
      }
    });

    if (existingMaintenance) {
      throw new Error(`Ya existe un mantenimiento programado para este cliente en ${data.mes}`);
    }

    const mantenimiento = await prisma.mantenimiento.create({
      data,
      include: {
        client: clientInclude,
        assignedTechnician: {
          select: {
            id: true,
            name: true,
            email: true,
            numeroTecnico: true
          }
        }
      }
    });

    return mantenimiento;
  }

  // Actualizar mantenimiento
  async update(id: string, data: UpdateMantenimientoInput): Promise<MantenimientoResponse> {
    // Verificar que el mantenimiento existe
    const existingMaintenance = await prisma.mantenimiento.findUnique({
      where: { id }
    });

    if (!existingMaintenance) {
      throw new Error('Mantenimiento no encontrado');
    }

    // Verificar que el técnico existe (si se proporciona)
    if (data.tecnicoAsignado) {
      const technician = await prisma.user.findUnique({
        where: { id: data.tecnicoAsignado }
      });

      if (!technician) {
        throw new Error('Técnico no encontrado');
      }

      if (technician.role !== 'TECH' && technician.role !== 'SUPERVISOR_TECNICO') {
        throw new Error('El usuario asignado debe ser un técnico o supervisor');
      }
    }

    const mantenimiento = await prisma.mantenimiento.update({
      where: { id },
      data,
      include: {
        client: clientInclude,
        assignedTechnician: {
          select: {
            id: true,
            name: true,
            email: true,
            numeroTecnico: true
          }
        }
      }
    });

    return mantenimiento;
  }

  // Eliminar mantenimiento
  async delete(id: string): Promise<void> {
    const existingMaintenance = await prisma.mantenimiento.findUnique({
      where: { id }
    });

    if (!existingMaintenance) {
      throw new Error('Mantenimiento no encontrado');
    }

    await prisma.mantenimiento.delete({
      where: { id }
    });
  }

  // Marcar mantenimiento como realizado
  async markAsCompleted(id: string, data: {
    descripcionTrabajo?: string;
    observaciones?: string;
    numeroRemito?: string;
    fechaRealizada?: Date;
  }): Promise<MantenimientoResponse> {
    const updateData: UpdateMantenimientoInput = {
      estado: 'REALIZADO',
      fechaRealizada: data.fechaRealizada || new Date(),
      ...data
    };

    return this.update(id, updateData);
  }

  // Generar mantenimientos mensuales automáticamente
  async generateMonthlyMaintenance(mes: string): Promise<{
    created: number;
    skipped: number;
    errors: string[];
  }> {
    const results = {
      created: 0,
      skipped: 0,
      errors: [] as string[]
    };

    try {
      // Obtener todos los clientes que tienen mantenimiento mensual
      const clientsWithMaintenance = await prisma.client.findMany({
        where: {
          tieneMantenimiento: true,
          status: 'active'
        }
      });

      console.log(`Generando mantenimientos para ${clientsWithMaintenance.length} clientes en ${mes}`);

      for (const client of clientsWithMaintenance) {
        try {
          // Verificar si ya existe un mantenimiento para este cliente en este mes
          const existingMaintenance = await prisma.mantenimiento.findFirst({
            where: {
              clientId: client.id,
              mes: mes
            }
          });

          if (existingMaintenance) {
            results.skipped++;
            continue;
          }

          // Generar fecha programada (primer día del mes)
          const [year, month] = mes.split('-');
          const fechaProgramada = new Date(parseInt(year), parseInt(month) - 1, 1);

          // Crear el mantenimiento
          await prisma.mantenimiento.create({
            data: {
              clientId: client.id,
              mes: mes,
              fechaProgramada: fechaProgramada,
              estado: 'PENDIENTE'
            }
          });

          results.created++;
        } catch (error) {
          const errorMessage = `Error creando mantenimiento para ${client.name}: ${error instanceof Error ? error.message : String(error)}`;
          results.errors.push(errorMessage);
          console.error(errorMessage);
        }
      }

      console.log(`Mantenimientos generados: ${results.created}, omitidos: ${results.skipped}, errores: ${results.errors.length}`);
      return results;
    } catch (error) {
      const errorMessage = `Error general generando mantenimientos: ${error instanceof Error ? error.message : String(error)}`;
      results.errors.push(errorMessage);
      console.error(errorMessage);
      return results;
    }
  }

  // Obtener estadísticas de mantenimientos
  async getStats(filters?: {
    mes?: string;
    tecnicoAsignado?: string;
  }): Promise<{
    total: number;
    pendientes: number;
    realizados: number;
    cancelados: number;
    vencidos: number;
  }> {
    const where: any = {};
    
    if (filters?.mes) {
      where.mes = filters.mes;
    }
    
    if (filters?.tecnicoAsignado) {
      where.tecnicoAsignado = filters.tecnicoAsignado;
    }

    const [total, pendientes, realizados, cancelados] = await Promise.all([
      prisma.mantenimiento.count({ where }),
      prisma.mantenimiento.count({ where: { ...where, estado: 'PENDIENTE' } }),
      prisma.mantenimiento.count({ where: { ...where, estado: 'REALIZADO' } }),
      prisma.mantenimiento.count({ where: { ...where, estado: 'CANCELADO' } })
    ]);

    // Contar vencidos (pendientes con fecha programada anterior a hoy)
    const vencidos = await prisma.mantenimiento.count({
      where: {
        ...where,
        estado: 'PENDIENTE',
        fechaProgramada: {
          lt: new Date()
        }
      }
    });

    return {
      total,
      pendientes,
      realizados,
      cancelados,
      vencidos
    };
  }

  // Obtener mantenimientos próximos (próximos 7 días)
  async getUpcoming(tecnicoId?: string): Promise<MantenimientoResponse[]> {
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);

    const where: any = {
      estado: 'PENDIENTE',
      fechaProgramada: {
        gte: new Date(),
        lte: nextWeek
      }
    };

    if (tecnicoId) {
      where.tecnicoAsignado = tecnicoId;
    }

    const mantenimientos = await prisma.mantenimiento.findMany({
      where,
      include: {
        client: clientInclude,
        assignedTechnician: {
          select: {
            id: true,
            name: true,
            email: true,
            numeroTecnico: true
          }
        }
      },
      orderBy: { fechaProgramada: 'asc' }
    });

    // Parsear submodelos de JSON en centrales
    return mantenimientos.map(mantenimiento => ({
      ...mantenimiento,
      client: mantenimiento.client ? {
        ...mantenimiento.client,
        centrales: mantenimiento.client.centrales?.map(central => ({
          ...central,
          tipoCentral: {
            ...central.tipoCentral,
            submodelos: JSON.parse(central.tipoCentral.submodelos as any)
          }
        }))
      } : mantenimiento.client
    })) as MantenimientoResponse[];
  }

  // Obtener mantenimientos vencidos
  async getOverdue(tecnicoId?: string): Promise<MantenimientoResponse[]> {
    const where: any = {
      estado: 'PENDIENTE',
      fechaProgramada: {
        lt: new Date()
      }
    };

    if (tecnicoId) {
      where.tecnicoAsignado = tecnicoId;
    }

    const mantenimientos = await prisma.mantenimiento.findMany({
      where,
      include: {
        client: clientInclude,
        assignedTechnician: {
          select: {
            id: true,
            name: true,
            email: true,
            numeroTecnico: true
          }
        }
      },
      orderBy: { fechaProgramada: 'desc' }
    });

    // Parsear submodelos de JSON en centrales
    return mantenimientos.map(mantenimiento => ({
      ...mantenimiento,
      client: mantenimiento.client ? {
        ...mantenimiento.client,
        centrales: mantenimiento.client.centrales?.map(central => ({
          ...central,
          tipoCentral: {
            ...central.tipoCentral,
            submodelos: JSON.parse(central.tipoCentral.submodelos as any)
          }
        }))
      } : mantenimiento.client
    })) as MantenimientoResponse[];
  }
}

export const mantenimientoService = new MantenimientoService();