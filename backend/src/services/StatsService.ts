import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export class StatsService {

  async getDashboardStats(userId?: string, userRole?: string): Promise<any> {
    // Si es técnico, solo mostrar sus estadísticas
    const isTech = userRole === 'TECH';
    const reclamoFilter = isTech ? { tecnicoAsignado: userId } : {};
    
    const [
      totalClients,
      activeClients,
      totalReclamos,
      openReclamos,
      reclamosByStatus,
      reclamosByTipoCentral,
      recentReclamos,
      recentClients
    ] = await Promise.all([
      // Técnicos no ven estadísticas de clientes
      isTech ? Promise.resolve(0) : prisma.client.count(),
      isTech ? Promise.resolve(0) : prisma.client.count({ where: { status: 'active' } }),
      prisma.reclamo.count({ where: reclamoFilter }),
      prisma.reclamo.count({ 
        where: { 
          ...reclamoFilter,
          estado: { in: ['PENDIENTE', 'EN_PROCESO'] } 
        } 
      }),
      prisma.reclamo.groupBy({
        by: ['estado'],
        where: reclamoFilter,
        _count: { id: true }
      }),
      prisma.reclamo.groupBy({
        by: ['tipoCentral'],
        where: reclamoFilter,
        _count: { id: true }
      }),
      prisma.reclamo.findMany({
        where: reclamoFilter,
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
          client: { select: { name: true, company: true } }
        }
      }),
      // Técnicos no ven clientes recientes
      isTech ? Promise.resolve([]) : prisma.client.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          company: true,
          email: true,
          createdAt: true
        }
      })
    ]);

    // Procesar estadísticas por estado
    const statusStats: any = {
      pendiente: 0,
      en_proceso: 0,
      resuelto: 0,
      cancelado: 0
    };

    reclamosByStatus.forEach((item: any) => {
      const estado = item.estado.toLowerCase();
      if (estado === 'en_proceso') {
        statusStats.en_proceso = item._count.id;
      } else {
        statusStats[estado] = item._count.id;
      }
    });

    // Procesar estadísticas por tipo de central
    const centralStats: any = {
      H2020: 0,
      YEASTAR: 0,
      PANASONIC: 0
    };

    reclamosByTipoCentral.forEach((item: any) => {
      centralStats[item.tipoCentral] = item._count.id;
    });

    return {
      clients: {
        total: totalClients,
        active: activeClients
      },
      reclamos: {
        total: totalReclamos,
        pendiente: statusStats.pendiente,
        en_proceso: statusStats.en_proceso,
        resuelto: statusStats.resuelto,
        cancelado: statusStats.cancelado
      },
      reclamosByType: centralStats,
      recentActivity: {
        recentReclamos: recentReclamos.map((reclamo: any) => ({
          id: reclamo.id,
          numero: reclamo.numero,
          client: reclamo.client,
          estado: reclamo.estado,
          tipoCentral: reclamo.tipoCentral,
          createdAt: reclamo.createdAt
        })),
        recentClients: recentClients
      }
    };
  }

  async getClientStats(): Promise<any> {
    const [
      totalClients,
      activeClients,
      inactiveClients,
      clientsWithReclamos
    ] = await Promise.all([
      prisma.client.count(),
      prisma.client.count({ where: { status: 'active' } }),
      prisma.client.count({ where: { status: 'inactive' } }),
      prisma.client.count({
        where: {
          reclamos: {
            some: {}
          }
        }
      })
    ]);

    return {
      total: totalClients,
      active: activeClients,
      inactive: inactiveClients,
      withReclamos: clientsWithReclamos,
      withoutReclamos: totalClients - clientsWithReclamos
    };
  }

  async getReclamoStats(): Promise<any> {
    const [
      totalReclamos,
      pendientes,
      enProceso,
      resueltos,
      cancelados,
      sinAsignar,
      avgResolutionTime
    ] = await Promise.all([
      prisma.reclamo.count(),
      prisma.reclamo.count({ where: { estado: 'PENDIENTE' } }),
      prisma.reclamo.count({ where: { estado: 'EN_PROCESO' } }),
      prisma.reclamo.count({ where: { estado: 'RESUELTO' } }),
      prisma.reclamo.count({ where: { estado: 'CANCELADO' } }),
      prisma.reclamo.count({ where: { tecnicoAsignado: null } }),
      prisma.reclamo.findMany({
        where: {
          fechaResolucion: { not: null }
        },
        select: {
          createdAt: true,
          fechaResolucion: true
        }
      })
    ]);

    // Calcular tiempo promedio de resolución
    let avgHours = 0;
    if (avgResolutionTime.length > 0) {
      const totalHours = avgResolutionTime.reduce((sum: number, reclamo: any) => {
        const start = new Date(reclamo.createdAt);
        const end = new Date(reclamo.fechaResolucion);
        const hours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
        return sum + hours;
      }, 0);
      
      avgHours = Math.round(totalHours / avgResolutionTime.length);
    }

    return {
      total: totalReclamos,
      pendientes,
      enProceso,
      resueltos,
      cancelados,
      sinAsignar,
      avgResolutionHours: avgHours,
      byStatus: {
        PENDIENTE: pendientes,
        EN_PROCESO: enProceso,
        RESUELTO: resueltos,
        CANCELADO: cancelados
      }
    };
  }

  async getSummaryStats(): Promise<any> {
    const [clientStats, reclamoStats] = await Promise.all([
      this.getClientStats(),
      this.getReclamoStats()
    ]);

    return {
      clients: clientStats,
      reclamos: reclamoStats,
      summary: {
        totalClients: clientStats.total,
        totalReclamos: reclamoStats.total,
        activeReclamos: reclamoStats.pendientes + reclamoStats.enProceso,
        completedReclamos: reclamoStats.resueltos + reclamoStats.cerrados
      }
    };
  }

  /**
   * Obtener estadísticas personales del técnico
   */
  async getMyStats(userId: string): Promise<any> {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const [
      pendientes,
      enProceso,
      resueltosEsteMes,
      urgentes,
      hoy
    ] = await Promise.all([
      // Servicios pendientes asignados al técnico
      prisma.reclamo.count({
        where: {
          tecnicoAsignado: userId,
          estado: 'PENDIENTE'
        }
      }),
      
      // Servicios en proceso asignados al técnico
      prisma.reclamo.count({
        where: {
          tecnicoAsignado: userId,
          estado: 'EN_PROCESO'
        }
      }),
      
      // Servicios resueltos este mes
      prisma.reclamo.count({
        where: {
          tecnicoAsignado: userId,
          estado: 'RESUELTO',
          updatedAt: {
            gte: startOfMonth
          }
        }
      }),
      
      // Servicios urgentes (ALTA o CRÍTICA)
      prisma.reclamo.count({
        where: {
          tecnicoAsignado: userId,
          urgencia: {
            in: ['ALTA', 'CRITICA']
          },
          estado: {
            notIn: ['RESUELTO', 'CANCELADO']
          }
        }
      }),
      
      // Servicios creados hoy
      prisma.reclamo.count({
        where: {
          tecnicoAsignado: userId,
          createdAt: {
            gte: startOfDay
          }
        }
      })
    ]);

    return {
      pendientes,
      enProceso,
      resueltosEsteMes,
      urgentes,
      hoy
    };
  }

  /**
   * Obtener tendencias de servicios (últimos 7 días)
   */
  async getTrendsStats(): Promise<any> {
    const now = new Date();
    const labels: string[] = [];
    const created: number[] = [];
    const resolved: number[] = [];

    // Generar datos para los últimos 7 días
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(date.getDate() - i);
      date.setHours(0, 0, 0, 0);
      
      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);

      // Label del día
      const dayLabel = date.toLocaleDateString('es-ES', { weekday: 'short' });
      labels.push(dayLabel.charAt(0).toUpperCase() + dayLabel.slice(1, 3));

      // Contar servicios creados ese día
      const createdCount = await prisma.reclamo.count({
        where: {
          createdAt: {
            gte: date,
            lt: nextDate
          }
        }
      });
      created.push(createdCount);

      // Contar servicios resueltos ese día
      const resolvedCount = await prisma.reclamo.count({
        where: {
          estado: 'RESUELTO',
          updatedAt: {
            gte: date,
            lt: nextDate
          }
        }
      });
      resolved.push(resolvedCount);
    }

    return {
      labels,
      created,
      resolved
    };
  }

  /**
   * Obtener servicios urgentes (CRÍTICA)
   */
  async getUrgentServices(): Promise<any> {
    const urgentServices = await prisma.reclamo.findMany({
      where: {
        urgencia: 'CRITICA',
        estado: {
          notIn: ['RESUELTO', 'CANCELADO']
        }
      },
      take: 5,
      orderBy: {
        createdAt: 'desc'
      },
      include: {
        client: {
          select: {
            name: true,
            company: true
          }
        }
      }
    });

    return urgentServices.map((reclamo: any) => ({
      id: reclamo.id,
      numero: reclamo.numero,
      clientName: reclamo.client.name,
      descripcion: reclamo.descripcion,
      urgencia: reclamo.urgencia,
      estado: reclamo.estado,
      createdAt: reclamo.createdAt
    }));
  }

  /**
   * Obtener servicios pendientes del usuario
   */
  async getMyPendingServices(userId: string): Promise<any> {
    const pendingServices = await prisma.reclamo.findMany({
      where: {
        tecnicoAsignado: userId,
        estado: {
          in: ['PENDIENTE', 'EN_PROCESO']
        }
      },
      take: 5,
      orderBy: [
        { urgencia: 'desc' },
        { createdAt: 'desc' }
      ],
      include: {
        client: {
          select: {
            name: true,
            company: true
          }
        }
      }
    });

    return pendingServices.map((reclamo: any) => ({
      id: reclamo.id,
      numero: reclamo.numero,
      clientName: reclamo.client.name,
      urgencia: reclamo.urgencia,
      estado: reclamo.estado,
      createdAt: reclamo.createdAt
    }));
  }
}