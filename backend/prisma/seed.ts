import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  // Crear usuario system para mantenimientos automáticos
  const systemPassword = await bcrypt.hash('system-no-login', 12);
  const systemUser = await prisma.user.upsert({
    where: { email: 'system@liefrinkmarx.com' },
    update: {},
    create: {
      id: 'system',
      email: 'system@liefrinkmarx.com',
      name: 'Sistema Automático',
      role: 'ADMIN',
      password: systemPassword,
      status: 'active'
    }
  });
  console.log('✅ Usuario system creado');

  // Crear usuarios con diferentes roles (sin CLIENT)
  const users = [
    {
      email: 'admin@liefrinkmarx.com',
      name: 'Administrador Principal',
      role: 'ADMIN',
      password: 'admin123',
      phone: '+54 11 1234-5678',
      status: 'active'
    },
    {
      email: 'supervisor@liefrinkmarx.com',
      name: 'Carlos Supervisor',
      role: 'SUPERVISOR_TECNICO',
      password: 'supervisor123',
      phone: '+54 11 1111-2222',
      status: 'active'
    },
    {
      email: 'tech1@liefrinkmarx.com',
      name: 'Juan Carlos Técnico',
      role: 'TECH',
      password: 'tech123',
      phone: '+54 11 2345-6789',
      status: 'active'
    },
    {
      email: 'tech2@liefrinkmarx.com',
      name: 'María Elena Soporte',
      role: 'TECH',
      password: 'tech123',
      phone: '+54 11 3456-7890',
      status: 'active'
    }
  ];

  const createdUsers = [];
  for (const userData of users) {
    const hashedPassword = await bcrypt.hash(userData.password, 12);
    
    const user = await prisma.user.upsert({
      where: { email: userData.email },
      update: {
        role: userData.role, // Update role to new format
        status: userData.status,
        phone: userData.phone
      },
      create: {
        ...userData,
        password: hashedPassword
      }
    });
    createdUsers.push(user);
    console.log('✅ User created:', user.name, `(${user.role})`);
  }

  // Crear clientes de ejemplo
  const clients = [
    {
      name: 'Juan Pérez',
      email: 'juan.perez@empresaabc.com',
      phone: '+54 11 1234-5678',
      mobile: '+54 9 11 1234-5678',
      company: 'Empresa ABC',
      address: 'Av. Corrientes 1234, Piso 5, Oficina 502',
      city: 'Buenos Aires',
      state: 'CABA',
      zipCode: '1043',
      country: 'Argentina',
      contactPerson: 'Juan Pérez',
      notes: 'Cliente desde 2020, muy satisfecho con el servicio',
      tipoCentral: 'H2020',
      submodelo: 'M',
      status: 'active'
    },
    {
      name: 'María González',
      email: 'maria.gonzalez@techsolutions.com',
      phone: '+54 11 9876-5432',
      mobile: '+54 9 11 9876-5432',
      company: 'Tech Solutions',
      address: 'Av. Santa Fe 5678, 3er Piso',
      city: 'Buenos Aires',
      state: 'CABA',
      zipCode: '1425',
      country: 'Argentina',
      contactPerson: 'María González',
      notes: 'Empresa de desarrollo de software',
      tipoCentral: 'YEASTAR',
      submodelo: 'S100',
      status: 'active'
    },
    {
      name: 'Carlos Rodriguez',
      email: 'carlos@innovacorp.com',
      phone: '+54 11 5555-1234',
      mobile: '+54 9 11 5555-1234',
      company: 'Innova Corp',
      address: 'Av. Libertador 9876, Torre Norte, Piso 12',
      city: 'Buenos Aires',
      state: 'CABA',
      zipCode: '1640',
      country: 'Argentina',
      contactPerson: 'Carlos Rodriguez',
      notes: 'Interesado en soluciones de seguridad',
      tipoCentral: 'PANASONIC',
      submodelo: 'HTS32',
      status: 'active'
    },
    {
      name: 'Ana Martínez',
      email: 'ana.martinez@logisticaplus.com',
      phone: '+54 11 7777-8888',
      mobile: '+54 9 11 7777-8888',
      company: 'Logística Plus',
      address: 'Av. Rivadavia 2468, Local 15',
      city: 'Buenos Aires',
      state: 'CABA',
      zipCode: '1034',
      country: 'Argentina',
      contactPerson: 'Ana Martínez',
      notes: 'Empresa de logística y transporte',
      tipoCentral: 'YEASTAR',
      submodelo: 'S20',
      status: 'active'
    },
    {
      name: 'Roberto Silva',
      email: 'roberto@constructorasilva.com',
      phone: '+54 11 4444-3333',
      mobile: '+54 9 11 4444-3333',
      company: 'Constructora Silva',
      address: 'Av. Belgrano 1357, Oficina 8B',
      city: 'Buenos Aires',
      state: 'CABA',
      zipCode: '1092',
      country: 'Argentina',
      contactPerson: 'Roberto Silva',
      notes: 'Constructora con múltiples obras',
      tipoCentral: 'H2020',
      submodelo: 'IXP',
      status: 'active'
    }
  ];

  const createdClients = [];
  for (const clientData of clients) {
    const client = await prisma.client.upsert({
      where: { email: clientData.email },
      update: {},
      create: clientData
    });
    createdClients.push(client);
    console.log('✅ Client created:', client.name);
  }

  // Crear reclamos de ejemplo con asignaciones
  const reclamos = [
    {
      numero: 'REC-20241228-001',
      clientId: createdClients[0].id,
      tipoCentral: 'H2020',
      submodelo: 'M',
      quienReclamo: 'Juan Pérez',
      telefonoContacto: '+54 11 1234-5678',
      medioReclamo: 'TELEFONICO',
      descripcionProblema: 'Central telefónica no responde. Los teléfonos internos no tienen tono de marcado desde esta mañana.',
      observaciones: 'Cliente reporta que el problema comenzó después de un corte de luz',
      tecnicoAsignado: createdUsers[2].id, // Juan Carlos Técnico (index 2)
      urgencia: 'ALTA',
      estado: 'EN_PROCESO',
      creadoPor: createdUsers[1].id // Carlos Supervisor
    },
    {
      numero: 'REC-20241228-002',
      clientId: createdClients[0].id,
      tipoCentral: 'YEASTAR',
      submodelo: 'S100',
      quienReclamo: 'Secretaria María',
      telefonoContacto: '+54 11 1234-5678',
      medioReclamo: 'CORREO_ELECTRONICO',
      descripcionProblema: 'Necesidad de agregar nuevas extensiones al sistema telefónico para el área de ventas.',
      observaciones: null,
      tecnicoAsignado: null, // Sin asignar
      urgencia: 'MEDIA',
      estado: 'PENDIENTE',
      creadoPor: createdUsers[1].id // Carlos Supervisor
    },
    {
      numero: 'REC-20241228-003',
      clientId: createdClients[1].id,
      tipoCentral: 'PANASONIC',
      submodelo: 'HTS32',
      quienReclamo: 'María González',
      telefonoContacto: '+54 11 9876-5432',
      medioReclamo: 'TELEFONICO',
      descripcionProblema: 'Error intermitente en las llamadas salientes. Se corta la comunicación después de 2-3 minutos.',
      observaciones: 'Problema resuelto mediante actualización de firmware',
      tecnicoAsignado: createdUsers[3].id, // María Elena Soporte (index 3)
      urgencia: 'CRITICA',
      estado: 'RESUELTO',
      fechaResolucion: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // Resuelto hace 2 días
      creadoPor: createdUsers[1].id // Carlos Supervisor
    },
    {
      numero: 'REC-20241228-004',
      clientId: createdClients[1].id,
      tipoCentral: 'H2020',
      submodelo: 'IXP',
      quienReclamo: 'Asistente Carlos',
      telefonoContacto: '+54 11 9876-5432',
      medioReclamo: 'CORREO_ELECTRONICO',
      descripcionProblema: 'Solicitud de configuración de buzón de voz para el gerente general.',
      observaciones: null,
      tecnicoAsignado: null, // Sin asignar
      urgencia: 'BAJA',
      estado: 'PENDIENTE',
      creadoPor: createdUsers[1].id // Carlos Supervisor
    },
    {
      numero: 'REC-20241228-005',
      clientId: createdClients[2].id,
      tipoCentral: 'YEASTAR',
      submodelo: 'S300',
      quienReclamo: 'Carlos Rodriguez',
      telefonoContacto: '+54 11 5555-1234',
      medioReclamo: 'TELEFONICO',
      descripcionProblema: 'Integración con sistema CRM. Necesitan que las llamadas se registren automáticamente.',
      observaciones: 'Proyecto completado exitosamente. Cliente muy satisfecho.',
      tecnicoAsignado: createdUsers[2].id, // Juan Carlos Técnico
      urgencia: 'MEDIA',
      estado: 'RESUELTO',
      fechaResolucion: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // Resuelto hace 5 días
      creadoPor: createdUsers[1].id // Carlos Supervisor
    },
    {
      numero: 'REC-20241228-006',
      clientId: createdClients[2].id,
      tipoCentral: 'PANASONIC',
      submodelo: 'NS500',
      quienReclamo: 'Recepcionista Ana',
      telefonoContacto: '+54 11 5555-1234',
      medioReclamo: 'TELEFONICO',
      descripcionProblema: 'Mantenimiento preventivo mensual de la central telefónica.',
      observaciones: 'En proceso de ejecución según cronograma',
      tecnicoAsignado: createdUsers[3].id, // María Elena Soporte
      urgencia: 'MEDIA',
      estado: 'EN_PROCESO',
      creadoPor: createdUsers[1].id // Carlos Supervisor
    }
  ];

  for (const reclamoData of reclamos) {
    const reclamo = await prisma.reclamo.create({
      data: reclamoData
    });
    console.log('✅ Reclamo created:', reclamo.numero, reclamoData.tecnicoAsignado ? '(Asignado)' : '(Sin asignar)');
  }

  // Crear órdenes de ejemplo
  const orders = [
    {
      title: 'Desarrollo de Sistema de Inventario',
      description: 'Desarrollo completo de sistema de gestión de inventario con dashboard y reportes.',
      clientId: createdClients[0].id,
      items: JSON.stringify([
        {
          name: 'Análisis y Diseño',
          description: 'Análisis de requerimientos y diseño de la arquitectura',
          quantity: 1,
          unitPrice: 2500.00,
          total: 2500.00
        },
        {
          name: 'Desarrollo Frontend',
          description: 'Desarrollo de interfaz de usuario con React',
          quantity: 80,
          unitPrice: 45.00,
          total: 3600.00
        },
        {
          name: 'Desarrollo Backend',
          description: 'API REST y base de datos',
          quantity: 60,
          unitPrice: 50.00,
          total: 3000.00
        }
      ]),
      subtotal: 9100.00,
      tax: 1911.00, // 21% IVA
      discount: 0,
      total: 11011.00,
      status: 'processing',
      priority: 'high',
      assignedTo: createdUsers[2].id, // Juan Carlos Técnico (index 2 now)
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // En 30 días
      notes: 'Proyecto prioritario para Q1 2025'
    },
    {
      title: 'Mantenimiento Mensual Servidores',
      description: 'Mantenimiento preventivo y actualización de servidores.',
      clientId: createdClients[1].id,
      items: JSON.stringify([
        {
          name: 'Mantenimiento Servidor Web',
          description: 'Actualización y optimización del servidor web principal',
          quantity: 1,
          unitPrice: 800.00,
          total: 800.00
        },
        {
          name: 'Mantenimiento Base de Datos',
          description: 'Optimización y backup de base de datos',
          quantity: 1,
          unitPrice: 600.00,
          total: 600.00
        },
        {
          name: 'Monitoreo 24/7',
          description: 'Servicio de monitoreo continuo por 30 días',
          quantity: 1,
          unitPrice: 1200.00,
          total: 1200.00
        }
      ]),
      subtotal: 2600.00,
      tax: 546.00, // 21% IVA
      discount: 200.00, // Descuento cliente frecuente
      total: 2946.00,
      status: 'completed',
      priority: 'medium',
      assignedTo: createdUsers[3].id, // María Elena Soporte (index 3 now)
      completedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // Completado hace 5 días
      notes: 'Servicio mensual recurrente'
    },
    {
      title: 'Migración a la Nube',
      description: 'Migración completa de infraestructura local a AWS.',
      clientId: createdClients[2].id,
      items: JSON.stringify([
        {
          name: 'Consultoría Cloud',
          description: 'Análisis de infraestructura actual y plan de migración',
          quantity: 1,
          unitPrice: 1500.00,
          total: 1500.00
        },
        {
          name: 'Configuración AWS',
          description: 'Setup inicial de servicios AWS (EC2, RDS, S3)',
          quantity: 1,
          unitPrice: 2000.00,
          total: 2000.00
        },
        {
          name: 'Migración de Datos',
          description: 'Transferencia segura de datos y aplicaciones',
          quantity: 1,
          unitPrice: 1800.00,
          total: 1800.00
        },
        {
          name: 'Capacitación',
          description: 'Capacitación del equipo técnico del cliente',
          quantity: 8,
          unitPrice: 150.00,
          total: 1200.00
        }
      ]),
      subtotal: 6500.00,
      tax: 1365.00, // 21% IVA
      discount: 500.00, // Descuento por proyecto grande
      total: 7365.00,
      status: 'pending',
      priority: 'urgent',
      dueDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000), // En 45 días
      notes: 'Cliente requiere migración antes de fin de trimestre'
    },
    {
      title: 'Licencias Software Anual',
      description: 'Renovación de licencias de software para el año 2025.',
      clientId: createdClients[0].id,
      items: JSON.stringify([
        {
          name: 'Microsoft Office 365',
          description: 'Licencias para 50 usuarios',
          quantity: 50,
          unitPrice: 12.00,
          total: 600.00
        },
        {
          name: 'Antivirus Corporativo',
          description: 'Licencias Kaspersky para 50 equipos',
          quantity: 50,
          unitPrice: 8.00,
          total: 400.00
        },
        {
          name: 'Adobe Creative Suite',
          description: 'Licencias para equipo de diseño',
          quantity: 5,
          unitPrice: 60.00,
          total: 300.00
        }
      ]),
      subtotal: 1300.00,
      tax: 273.00, // 21% IVA
      discount: 0,
      total: 1573.00,
      status: 'cancelled',
      priority: 'low',
      notes: 'Cancelado: Cliente decidió cambiar de proveedor'
    }
  ];

  for (const orderData of orders) {
    const order = await prisma.order.create({
      data: orderData
    });
    console.log('✅ Order created:', order.title, `($${order.total}) - ${order.status}`);
  }

  // Crear tipos de centrales iniciales
  const tiposCentral = [
    {
      nombre: 'H2020',
      descripcion: 'Central telefónica H2020',
      submodelos: JSON.stringify(['M', 'IXP', 'Pro', 'Lite']),
      activo: true
    },
    {
      nombre: 'YEASTAR',
      descripcion: 'Central telefónica Yeastar',
      submodelos: JSON.stringify(['S20', 'S50', 'S100', 'S300', 'P570', 'P560', 'TA400', 'TA800']),
      activo: true
    },
    {
      nombre: 'PANASONIC',
      descripcion: 'Central telefónica Panasonic',
      submodelos: JSON.stringify(['HTS32', 'NS500', 'NS700', 'TDE600', 'TDE100', 'TDE200', 'KX-NS320']),
      activo: true
    }
  ];

  for (const tipoCentralData of tiposCentral) {
    const tipoCentral = await prisma.tipoCentral.upsert({
      where: { nombre: tipoCentralData.nombre },
      update: {},
      create: tipoCentralData
    });
    console.log('✅ Tipo de Central created:', tipoCentral.nombre);
  }

  console.log('🎉 Seeding completed!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });