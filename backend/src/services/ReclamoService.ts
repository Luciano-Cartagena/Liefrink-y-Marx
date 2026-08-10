import { PrismaClient } from '@prisma/client';
import type { 
  CreateReclamoInput, 
  UpdateReclamoInput, 
  ReclamoResponse 
} from '../types/reclamo';
import { generateReclamoNumber, getUrgenciaPriority } from '../types/reclamo';

const prisma = new PrismaClient();

// Include estándar para cliente con centrales
const clientInclude = {
  select: {
    id: true,
    name: true,
    company: true,
    email: true,
    phone: true,
    mobile: true,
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

export class ReclamoService {

  async getAll(userId?: string, userRole?: string): Promise<ReclamoResponse[]> {
    // Si es técnico, solo mostrar sus reclamos asignados
    const whereFilter = userRole === 'TECH' 
      ? { tecnicoAsignado: userId }
      : {};
    
    const reclamos = await prisma.reclamo.findMany({
      where: whereFilter,
      include: {
        client: clientInclude,
        assignedTechnician: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: [
        {
          createdAt: 'desc'
        }
      ]
    });

    // Ordenamiento inteligente: Activos primero, luego por urgencia, luego por fecha
    const reclamosOrdenados = reclamos.sort((a, b) => {
      // 1. Servicios RESUELTOS y CANCELADOS al final
      const estadoActivoA = ['RESUELTO', 'CANCELADO'].includes(a.estado) ? 1 : 0;
      const estadoActivoB = ['RESUELTO', 'CANCELADO'].includes(b.estado) ? 1 : 0;
      
      if (estadoActivoA !== estadoActivoB) {
        return estadoActivoA - estadoActivoB; // Activos (0) antes que resueltos (1)
      }
      
      // 2. Dentro del mismo grupo (activos o resueltos), ordenar por urgencia
      const urgenciaA = getUrgenciaPriority(a.urgencia || 'MEDIA');
      const urgenciaB = getUrgenciaPriority(b.urgencia || 'MEDIA');
      
      if (urgenciaA !== urgenciaB) {
        return urgenciaB - urgenciaA; // Mayor prioridad primero
      }
      
      // 3. Si tienen la misma urgencia, ordenar por fecha (más reciente primero)
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

    // Parsear submodelos de JSON en centrales
    return reclamosOrdenados.map(reclamo => ({
      ...reclamo,
      client: reclamo.client ? {
        ...reclamo.client,
        centrales: reclamo.client.centrales?.map(central => ({
          ...central,
          tipoCentral: {
            ...central.tipoCentral,
            submodelos: JSON.parse(central.tipoCentral.submodelos as any)
          }
        }))
      } : reclamo.client
    })) as ReclamoResponse[];
  }

  async getById(id: string): Promise<ReclamoResponse> {
    const reclamo = await prisma.reclamo.findUnique({
      where: { id },
      include: {
        client: clientInclude,
        assignedTechnician: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    if (!reclamo) {
      throw new Error('Reclamo no encontrado');
    }

    // Parsear submodelos de JSON en centrales
    if (reclamo.client && reclamo.client.centrales) {
      reclamo.client.centrales = reclamo.client.centrales.map(central => ({
        ...central,
        tipoCentral: {
          ...central.tipoCentral,
          submodelos: JSON.parse(central.tipoCentral.submodelos as any)
        }
      })) as any;
    }

    return reclamo as ReclamoResponse;
  }

  async create(data: CreateReclamoInput, createdBy: string): Promise<ReclamoResponse> {
    // Generar número de reclamo único
    let numero = generateReclamoNumber();
    
    // Verificar que el número sea único
    let exists = await prisma.reclamo.findUnique({ where: { numero } });
    while (exists) {
      numero = generateReclamoNumber();
      exists = await prisma.reclamo.findUnique({ where: { numero } });
    }

    // Verificar que el cliente existe y obtener información técnica
    const client = await prisma.client.findUnique({
      where: { id: data.clientId }
    });

    if (!client) {
      throw new Error('Cliente no encontrado');
    }

    // Auto-completar información técnica desde el cliente si no se proporciona
    const reclamoData = {
      ...data,
      tipoCentral: data.tipoCentral || client.tipoCentral || undefined,
      submodelo: data.submodelo || client.submodelo || undefined
    };

    // Verificar que el técnico existe (si se asigna)
    if (reclamoData.tecnicoAsignado) {
      const technician = await prisma.user.findUnique({
        where: { id: reclamoData.tecnicoAsignado }
      });

      if (!technician) {
        throw new Error('Técnico no encontrado');
      }

      // Permitir asignar a técnicos, supervisores y administradores
      if (!['TECH', 'SUPERVISOR_TECNICO', 'ADMIN'].includes(technician.role)) {
        throw new Error('El usuario asignado debe ser un técnico, supervisor o administrador');
      }
    }

    const reclamo = await prisma.reclamo.create({
      data: {
        ...reclamoData,
        numero,
        creadoPor: createdBy,
        fechaResolucion: reclamoData.fechaResolucion ? new Date(reclamoData.fechaResolucion) : null
      },
      include: {
        client: clientInclude,
        assignedTechnician: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    return reclamo as ReclamoResponse;
  }

  async update(id: string, data: UpdateReclamoInput): Promise<ReclamoResponse> {
    // Verificar que el reclamo existe
    const existingReclamo = await prisma.reclamo.findUnique({
      where: { id }
    });

    if (!existingReclamo) {
      throw new Error('Reclamo no encontrado');
    }

    // Verificar cliente si se actualiza
    if (data.clientId) {
      const client = await prisma.client.findUnique({
        where: { id: data.clientId }
      });

      if (!client) {
        throw new Error('Cliente no encontrado');
      }
    }

    // Verificar técnico si se actualiza
    if (data.tecnicoAsignado) {
      const technician = await prisma.user.findUnique({
        where: { id: data.tecnicoAsignado }
      });

      if (!technician) {
        throw new Error('Técnico no encontrado');
      }

      // Permitir asignar a técnicos, supervisores y administradores
      if (!['TECH', 'SUPERVISOR_TECNICO', 'ADMIN'].includes(technician.role)) {
        throw new Error('El usuario asignado debe ser un técnico, supervisor o administrador');
      }
    }

    const updateData: any = { ...data };
    
    // Convertir fecha de resolución si se proporciona
    if (data.fechaResolucion) {
      updateData.fechaResolucion = new Date(data.fechaResolucion);
    }

    const reclamo = await prisma.reclamo.update({
      where: { id },
      data: updateData,
      include: {
        client: clientInclude,
        assignedTechnician: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    return reclamo as ReclamoResponse;
  }

  async delete(id: string): Promise<void> {
    const existingReclamo = await prisma.reclamo.findUnique({
      where: { id }
    });

    if (!existingReclamo) {
      throw new Error('Reclamo no encontrado');
    }

    await prisma.reclamo.delete({
      where: { id }
    });
  }

  async search(query: string, fields: string[]): Promise<ReclamoResponse[]> {
    const reclamos = await prisma.reclamo.findMany({
      where: {
        OR: [
          { numero: { contains: query } },
          { descripcionProblema: { contains: query } },
          { observaciones: { contains: query } },
          { tipoCentral: { contains: query } },
          { submodelo: { contains: query } },
          { quienReclamo: { contains: query } },
          { telefonoContacto: { contains: query } },
          { client: { name: { contains: query } } },
          { client: { company: { contains: query } } }
        ]
      },
      include: {
        client: clientInclude,
        assignedTechnician: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    return reclamos as ReclamoResponse[];
  }

  // Métodos específicos para reclamos

  async getReclamosByClient(clientId: string): Promise<ReclamoResponse[]> {
    const reclamos = await prisma.reclamo.findMany({
      where: { clientId },
      include: {
        client: clientInclude,
        assignedTechnician: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    return reclamos as ReclamoResponse[];
  }

  async getReclamosByTechnician(technicianId: string): Promise<ReclamoResponse[]> {
    const reclamos = await prisma.reclamo.findMany({
      where: { tecnicoAsignado: technicianId },
      include: {
        client: clientInclude,
        assignedTechnician: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    return reclamos as ReclamoResponse[];
  }

  async getReclamosByEstado(estado: string): Promise<ReclamoResponse[]> {
    const reclamos = await prisma.reclamo.findMany({
      where: { estado },
      include: {
        client: clientInclude,
        assignedTechnician: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    return reclamos as ReclamoResponse[];
  }

  async getUnassignedReclamos(): Promise<ReclamoResponse[]> {
    const reclamos = await prisma.reclamo.findMany({
      where: { 
        tecnicoAsignado: null,
        estado: { not: 'RESUELTO' }
      },
      include: {
        client: clientInclude,
        assignedTechnician: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    return reclamos as ReclamoResponse[];
  }

  async assignTechnician(reclamoId: string, technicianId: string): Promise<ReclamoResponse> {
    // Verificar que el técnico existe y es válido
    const technician = await prisma.user.findUnique({
      where: { id: technicianId }
    });

    if (!technician) {
      throw new Error('Técnico no encontrado');
    }

    if (technician.role !== 'TECH') {
      throw new Error('El usuario debe ser un técnico');
    }

    const reclamo = await prisma.reclamo.update({
      where: { id: reclamoId },
      data: { 
        tecnicoAsignado: technicianId,
        estado: 'EN_PROCESO' // Cambiar automáticamente a en proceso al asignar
      },
      include: {
        client: clientInclude,
        assignedTechnician: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    return reclamo as ReclamoResponse;
  }

  async unassignTechnician(reclamoId: string): Promise<ReclamoResponse> {
    const reclamo = await prisma.reclamo.update({
      where: { id: reclamoId },
      data: { 
        tecnicoAsignado: null,
        estado: 'PENDIENTE' // Volver a pendiente al desasignar
      },
      include: {
        client: clientInclude,
        assignedTechnician: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    return reclamo as ReclamoResponse;
  }

  async resolveReclamo(reclamoId: string, observaciones?: string): Promise<ReclamoResponse> {
    const updateData: any = {
      estado: 'RESUELTO',
      fechaResolucion: new Date()
    };

    if (observaciones) {
      updateData.observaciones = observaciones;
    }

    const reclamo = await prisma.reclamo.update({
      where: { id: reclamoId },
      data: updateData,
      include: {
        client: clientInclude,
        assignedTechnician: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    return reclamo as ReclamoResponse;
  }

  async getReclamoStats(): Promise<any> {
    const [
      totalReclamos,
      pendientes,
      enProceso,
      resueltos,
      cancelados,
      sinAsignar
    ] = await Promise.all([
      prisma.reclamo.count(),
      prisma.reclamo.count({ where: { estado: 'PENDIENTE' } }),
      prisma.reclamo.count({ where: { estado: 'EN_PROCESO' } }),
      prisma.reclamo.count({ where: { estado: 'RESUELTO' } }),
      prisma.reclamo.count({ where: { estado: 'CANCELADO' } }),
      prisma.reclamo.count({ where: { tecnicoAsignado: null } })
    ]);

    return {
      total: totalReclamos,
      pendientes,
      enProceso,
      resueltos,
      cancelados,
      sinAsignar,
      porEstado: {
        PENDIENTE: pendientes,
        EN_PROCESO: enProceso,
        RESUELTO: resueltos,
        CANCELADO: cancelados
      }
    };
  }

  // Crear reclamo desde web pública
  async createPublicReclamo(data: any): Promise<ReclamoResponse> {
    // Generar número de reclamo único
    let numero = generateReclamoNumber();
    
    // Verificar que el número sea único
    let exists = await prisma.reclamo.findUnique({ where: { numero } });
    while (exists) {
      numero = generateReclamoNumber();
      exists = await prisma.reclamo.findUnique({ where: { numero } });
    }

    // Buscar cliente existente por email
    let client = await prisma.client.findUnique({
      where: { email: data.emailCliente }
    });

    // Si NO existe el cliente, NO lo creamos automáticamente
    // En su lugar, creamos un cliente temporal/genérico para reclamos web
    if (!client) {
      // Buscar o crear cliente genérico "Reclamos Web"
      client = await prisma.client.findUnique({
        where: { email: 'reclamos.web@liefrinkmarx.com' }
      });

      if (!client) {
        client = await prisma.client.create({
          data: {
            name: 'Reclamos Web - Pendiente de Asignación',
            email: 'reclamos.web@liefrinkmarx.com',
            company: 'Clientes Web',
            address: 'Pendiente de verificación',
            city: 'Buenos Aires',
            state: 'CABA',
            phone: '0000000000',
            status: 'active',
            notes: 'Cliente genérico para reclamos desde la web. Los datos reales del contacto están en cada reclamo.'
          }
        });
      }
    }

    // Crear usuario "sistema" si no existe para reclamos web
    let sistemaUser = await prisma.user.findUnique({
      where: { email: 'sistema@liefrinkmarx.com' }
    });

    if (!sistemaUser) {
      sistemaUser = await prisma.user.create({
        data: {
          name: 'Sistema Web',
          email: 'sistema@liefrinkmarx.com',
          password: 'sistema123', // No se usará para login
          role: 'ADMIN'
        }
      });
    }

    // Crear el reclamo con los datos del contacto en observaciones
    const contactInfo = `
=== DATOS DEL CONTACTO ===
Nombre: ${data.nombreCliente}
Email: ${data.emailCliente}
Empresa: ${data.empresaCliente || 'No especificada'}
Dirección: ${data.direccionCliente}
Ciudad: ${data.ciudadCliente || 'No especificada'}
Provincia: ${data.provinciaCliente || 'No especificada'}
Teléfono: ${data.telefonoContacto}
Quien Reclama: ${data.quienReclamo}
${data.tipoCentral ? `Tipo Central: ${data.tipoCentral}` : ''}
${data.submodelo ? `Submodelo: ${data.submodelo}` : ''}
========================

${data.observaciones || ''}
    `.trim();

    const reclamo = await prisma.reclamo.create({
      data: {
        numero,
        clientId: client.id,
        tipoCentral: data.tipoCentral || null,
        submodelo: data.submodelo || null,
        quienReclamo: data.quienReclamo,
        telefonoContacto: data.telefonoContacto,
        medioReclamo: 'WEB',
        descripcionProblema: data.descripcionProblema,
        observaciones: contactInfo,
        urgencia: data.urgencia || 'MEDIA',
        estado: 'PENDIENTE',
        creadoPor: sistemaUser.id
      },
      include: {
        client: clientInclude,
        assignedTechnician: {
          select: {
            id: true,
            name: true,
            email: true
          }
        },
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    return reclamo as ReclamoResponse;
  }

  // Consultar reclamo por número (público)
  async getByNumeroPublic(numero: string): Promise<ReclamoResponse | null> {
    const reclamo = await prisma.reclamo.findUnique({
      where: { numero },
      include: {
        assignedTechnician: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      }
    });

    return reclamo as ReclamoResponse | null;
  }
}