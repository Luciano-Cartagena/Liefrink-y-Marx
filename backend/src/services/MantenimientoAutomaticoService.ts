import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

interface GeneracionResult {
  success: boolean;
  message: string;
  generados: number;
  errores?: string[];
}

export class MantenimientoAutomaticoService {
  
  /**
   * Genera mantenimientos del día actual
   * Incluye verificación del día anterior por si falló
   */
  async generarMantenimientosDelDia(): Promise<GeneracionResult> {
    const inicio = Date.now();
    const errores: string[] = [];
    let generados = 0;

    try {
      console.log('🕐 Iniciando generación de mantenimientos...');
      
      // Actualizar última ejecución en settings
      await this.actualizarUltimaEjecucion();
      
      // 1. Verificar y recuperar día anterior si es necesario
      const recuperados = await this.verificarYRecuperarDiaAnterior();
      generados += recuperados;
      
      // 2. Generar mantenimientos de hoy
      const hoy = new Date();
      const generadosHoy = await this.generarMantenimientosDeFecha(hoy);
      generados += generadosHoy;
      
      // 3. Guardar log exitoso
      const duracion = Date.now() - inicio;
      await this.guardarLog({
        tipo: 'GENERACION_EXITOSA',
        clientesAfectados: generados,
        mantenimientosGenerados: generados,
        ejecutadoPor: 'CRON',
        duracionMs: duracion,
        detalles: JSON.stringify({
          fecha: hoy.toISOString(),
          recuperados,
          generadosHoy
        })
      });
      
      console.log(`✅ Generación completada: ${generados} mantenimientos en ${duracion}ms`);
      
      return {
        success: true,
        message: `Se generaron ${generados} mantenimientos exitosamente`,
        generados
      };
      
    } catch (error) {
      console.error('❌ Error en generación de mantenimientos:', error);
      
      const errorMsg = error instanceof Error ? error.message : 'Error desconocido';
      errores.push(errorMsg);
      
      // Guardar log de error
      await this.guardarLog({
        tipo: 'ERROR',
        clientesAfectados: 0,
        mantenimientosGenerados: generados,
        ejecutadoPor: 'CRON',
        errores: JSON.stringify(errores),
        detalles: JSON.stringify({ error: errorMsg })
      });
      
      return {
        success: false,
        message: `Error: ${errorMsg}`,
        generados,
        errores
      };
    }
  }

  /**
   * Genera mantenimientos de una fecha específica
   */
  private async generarMantenimientosDeFecha(fecha: Date): Promise<number> {
    let generados = 0;
    
    // Obtener clientes con mantenimiento activo
    const clientes = await prisma.client.findMany({
      where: {
        frecuenciaMantenimiento: { not: null },
        status: 'active'
      },
      include: {
        centrales: {
          include: {
            tipoCentral: true
          },
          orderBy: { createdAt: 'asc' },
          take: 1
        }
      }
    });

    console.log(`📋 Procesando ${clientes.length} clientes con mantenimiento...`);

    // Procesar en lotes para mejor performance
    const BATCH_SIZE = 50;
    
    for (let i = 0; i < clientes.length; i += BATCH_SIZE) {
      const batch = clientes.slice(i, i + BATCH_SIZE);
      
      const resultados = await Promise.allSettled(
        batch.map(cliente => this.procesarCliente(cliente, fecha))
      );
      
      // Contar exitosos
      resultados.forEach(resultado => {
        if (resultado.status === 'fulfilled' && resultado.value) {
          generados++;
        }
      });
    }

    return generados;
  }

  /**
   * Procesa un cliente individual
   */
  private async procesarCliente(cliente: any, fecha: Date): Promise<boolean> {
    try {
      // Verificar si corresponde generar mantenimiento para esta fecha
      if (!await this.correspondeGenerarMantenimiento(cliente, fecha)) {
        return false;
      }

      // Verificar si ya existe mantenimiento para esta fecha
      const existe = await this.verificarMantenimientoExistente(cliente.id, fecha);
      if (existe) {
        console.log(`⏭️  Ya existe mantenimiento para ${cliente.name} en ${fecha.toLocaleDateString()}`);
        return false;
      }

      // Generar mantenimiento
      await this.crearMantenimiento(cliente, fecha);
      
      // Actualizar última generación
      await prisma.client.update({
        where: { id: cliente.id },
        data: { ultimoMantenimientoGenerado: fecha }
      });

      console.log(`✅ Mantenimiento generado para ${cliente.name}`);
      return true;
      
    } catch (error) {
      console.error(`❌ Error procesando cliente ${cliente.name}:`, error);
      return false;
    }
  }

  /**
   * Verifica si corresponde generar mantenimiento para un cliente en una fecha
   */
  private async correspondeGenerarMantenimiento(cliente: any, fecha: Date): Promise<boolean> {
    const diaHoy = fecha.getDate();
    const mesActual = fecha.getMonth() + 1; // 1-12
    const diaSemanaHoy = fecha.getDay(); // 0-6 (0=Domingo)
    
    // Evitar duplicados: verificar última generación
    if (cliente.ultimoMantenimientoGenerado) {
      const ultimaFecha = new Date(cliente.ultimoMantenimientoGenerado);
      if (this.esMismaFecha(ultimaFecha, fecha)) {
        return false; // Ya se generó hoy
      }
    }
    
    const diaPreferido = cliente.diaPreferidoMantenimiento || 1;
    const mesInicio = cliente.mesInicioMantenimiento || 1;
    
    switch (cliente.frecuenciaMantenimiento) {
      case 'SEMANAL':
        // Cada semana en el día configurado (0-6)
        return diaSemanaHoy === diaPreferido;
        
      case 'QUINCENAL':
        // Día X y día X+15 de cada mes
        const diaQuincenal = Math.min(diaPreferido, 15);
        const segundoDia = Math.min(diaQuincenal + 15, this.diasDelMes(fecha));
        return diaHoy === diaQuincenal || diaHoy === segundoDia;
        
      case 'MENSUAL':
        // Cada mes en el día configurado
        // Ajustar si el mes tiene menos días
        const diaAjustado = Math.min(diaPreferido, this.diasDelMes(fecha));
        return diaHoy === diaAjustado;
        
      case 'BIMESTRAL':
        // Cada 2 meses, empezando desde mesInicio
        const esMesBimestral = (mesActual - mesInicio) % 2 === 0 && mesActual >= mesInicio;
        const diaBimestral = Math.min(diaPreferido, this.diasDelMes(fecha));
        return diaHoy === diaBimestral && esMesBimestral;
        
      case 'TRIMESTRAL':
        // Cada 3 meses, empezando desde mesInicio
        const esMesTrimestral = (mesActual - mesInicio) % 3 === 0 && mesActual >= mesInicio;
        const diaTrimestral = Math.min(diaPreferido, this.diasDelMes(fecha));
        return diaHoy === diaTrimestral && esMesTrimestral;
        
      case 'CUATRIMESTRAL':
        // Cada 4 meses, empezando desde mesInicio
        const esMesCuatrimestral = (mesActual - mesInicio) % 4 === 0 && mesActual >= mesInicio;
        const diaCuatrimestral = Math.min(diaPreferido, this.diasDelMes(fecha));
        return diaHoy === diaCuatrimestral && esMesCuatrimestral;
        
      default:
        return false;
    }
  }

  /**
   * Verifica si ya existe un mantenimiento para un cliente en una fecha
   */
  private async verificarMantenimientoExistente(clientId: string, fecha: Date): Promise<boolean> {
    const inicioDia = new Date(fecha);
    inicioDia.setHours(0, 0, 0, 0);
    
    const finDia = new Date(fecha);
    finDia.setHours(23, 59, 59, 999);
    
    const existe = await prisma.reclamo.findFirst({
      where: {
        clientId,
        esMantenimiento: true,
        fechaPedido: {
          gte: inicioDia,
          lte: finDia
        }
      }
    });
    
    return existe !== null;
  }

  /**
   * Crea un mantenimiento (reclamo) para un cliente
   */
  private async crearMantenimiento(cliente: any, fecha: Date): Promise<void> {
    // Buscar o crear usuario del sistema
    let sistemaUser = await prisma.user.findUnique({
      where: { email: 'sistema@liefrinkmarx.com' }
    });

    if (!sistemaUser) {
      sistemaUser = await prisma.user.create({
        data: {
          name: 'Sistema Automático',
          email: 'sistema@liefrinkmarx.com',
          password: 'sistema123',
          role: 'ADMIN'
        }
      });
    }

    // Generar número de mantenimiento
    const numero = await this.generarNumeroMantenimiento(fecha);

    // Determinar tipo y submodelo de central
    let tipoCentral = cliente.tipoCentral;
    let submodelo = cliente.submodelo;
    
    if (cliente.centrales && cliente.centrales.length > 0) {
      const primeraCentral = cliente.centrales[0];
      tipoCentral = primeraCentral.tipoCentral?.nombre || tipoCentral;
      submodelo = primeraCentral.submodelo || submodelo;
    }

    // Crear mantenimiento
    await prisma.reclamo.create({
      data: {
        numero,
        clientId: cliente.id,
        esMantenimiento: true,
        tipoCentral,
        submodelo,
        quienReclamo: 'Sistema Automático',
        telefonoContacto: cliente.phone || cliente.mobile || 'N/A',
        medioReclamo: 'CORREO_ELECTRONICO',
        descripcionProblema: `Mantenimiento ${cliente.frecuenciaMantenimiento?.toLowerCase()} programado`,
        urgencia: 'BAJA',
        estado: 'PENDIENTE',
        fechaPedido: fecha,
        creadoPor: sistemaUser.id
      }
    });
  }

  /**
   * Genera un número único para el mantenimiento
   */
  private async generarNumeroMantenimiento(fecha: Date): Promise<string> {
    const year = fecha.getFullYear();
    const month = String(fecha.getMonth() + 1).padStart(2, '0');
    const day = String(fecha.getDate()).padStart(2, '0');
    
    // Contar mantenimientos del día
    const inicioDia = new Date(fecha);
    inicioDia.setHours(0, 0, 0, 0);
    
    const finDia = new Date(fecha);
    finDia.setHours(23, 59, 59, 999);
    
    const count = await prisma.reclamo.count({
      where: {
        esMantenimiento: true,
        fechaPedido: {
          gte: inicioDia,
          lte: finDia
        }
      }
    });

    const sequence = String(count + 1).padStart(4, '0');
    return `MNT-${year}${month}${day}-${sequence}`;
  }

  /**
   * Verifica y recupera mantenimientos del día anterior si es necesario
   */
  private async verificarYRecuperarDiaAnterior(): Promise<number> {
    const ayer = new Date();
    ayer.setDate(ayer.getDate() - 1);
    
    // Verificar si se ejecutó ayer
    const settings = await prisma.settings.findUnique({
      where: { id: 'default' }
    });

    if (!settings?.ultimaEjecucionMantenimientos) {
      // Primera ejecución, no recuperar
      return 0;
    }

    const ultimaEjecucion = new Date(settings.ultimaEjecucionMantenimientos);
    
    // Si la última ejecución fue ayer o hoy, no recuperar
    if (this.esMismaFecha(ultimaEjecucion, ayer) || this.esMismaFecha(ultimaEjecucion, new Date())) {
      return 0;
    }

    console.log('⚠️  Detectado día perdido, recuperando...');
    
    // Recuperar día anterior
    const recuperados = await this.generarMantenimientosDeFecha(ayer);
    
    if (recuperados > 0) {
      await this.guardarLog({
        tipo: 'RECUPERACION',
        clientesAfectados: recuperados,
        mantenimientosGenerados: recuperados,
        ejecutadoPor: 'AUTO_RECUPERACION',
        detalles: JSON.stringify({
          fechaRecuperada: ayer.toISOString()
        })
      });
    }
    
    return recuperados;
  }

  /**
   * Recupera mantenimientos de los últimos N días
   */
  async recuperarMantenimientosPendientes(dias: number = 7): Promise<GeneracionResult> {
    const inicio = Date.now();
    let totalGenerados = 0;
    const errores: string[] = [];

    try {
      console.log(`🔄 Recuperando mantenimientos de los últimos ${dias} días...`);
      
      const hoy = new Date();
      
      for (let i = 1; i <= dias; i++) {
        const fecha = new Date(hoy);
        fecha.setDate(fecha.getDate() - i);
        
        const generados = await this.generarMantenimientosDeFecha(fecha);
        totalGenerados += generados;
        
        if (generados > 0) {
          console.log(`✅ Recuperados ${generados} mantenimientos del ${fecha.toLocaleDateString()}`);
        }
      }
      
      // Guardar log
      const duracion = Date.now() - inicio;
      await this.guardarLog({
        tipo: 'RECUPERACION',
        clientesAfectados: totalGenerados,
        mantenimientosGenerados: totalGenerados,
        ejecutadoPor: 'MANUAL',
        duracionMs: duracion,
        detalles: JSON.stringify({
          diasRecuperados: dias,
          fechaInicio: new Date(hoy.getTime() - dias * 24 * 60 * 60 * 1000).toISOString(),
          fechaFin: hoy.toISOString()
        })
      });
      
      return {
        success: true,
        message: `Se recuperaron ${totalGenerados} mantenimientos de los últimos ${dias} días`,
        generados: totalGenerados
      };
      
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Error desconocido';
      errores.push(errorMsg);
      
      return {
        success: false,
        message: `Error en recuperación: ${errorMsg}`,
        generados: totalGenerados,
        errores
      };
    }
  }

  /**
   * Genera mantenimientos manualmente (botón "Generar Ahora")
   */
  async generarMantenimientosManual(): Promise<GeneracionResult> {
    const inicio = Date.now();
    
    try {
      const hoy = new Date();
      const generados = await this.generarMantenimientosDeFecha(hoy);
      
      const duracion = Date.now() - inicio;
      await this.guardarLog({
        tipo: 'MANUAL',
        clientesAfectados: generados,
        mantenimientosGenerados: generados,
        ejecutadoPor: 'MANUAL',
        duracionMs: duracion
      });
      
      return {
        success: true,
        message: `Se generaron ${generados} mantenimientos manualmente`,
        generados
      };
      
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Error desconocido';
      
      return {
        success: false,
        message: `Error: ${errorMsg}`,
        generados: 0,
        errores: [errorMsg]
      };
    }
  }

  /**
   * Obtiene el historial de ejecuciones
   */
  async obtenerHistorial(limit: number = 30) {
    return await prisma.mantenimientoLog.findMany({
      orderBy: { fecha: 'desc' },
      take: limit
    });
  }

  /**
   * Obtiene estadísticas del sistema
   */
  async obtenerEstadisticas() {
    const settings = await prisma.settings.findUnique({
      where: { id: 'default' }
    });

    const ultimoLog = await prisma.mantenimientoLog.findFirst({
      orderBy: { fecha: 'desc' }
    });

    const clientesPorFrecuencia = await prisma.client.groupBy({
      by: ['frecuenciaMantenimiento'],
      where: {
        frecuenciaMantenimiento: { not: null },
        status: 'active'
      },
      _count: true
    });

    return {
      ultimaEjecucion: settings?.ultimaEjecucionMantenimientos,
      ultimoLog,
      clientesPorFrecuencia,
      totalClientesActivos: clientesPorFrecuencia.reduce((sum, item) => sum + item._count, 0)
    };
  }

  // ===== UTILIDADES =====

  private async actualizarUltimaEjecucion() {
    await prisma.settings.upsert({
      where: { id: 'default' },
      update: { ultimaEjecucionMantenimientos: new Date() },
      create: {
        id: 'default',
        ultimaEjecucionMantenimientos: new Date()
      }
    });
  }

  private async guardarLog(data: {
    tipo: string;
    clientesAfectados: number;
    mantenimientosGenerados: number;
    ejecutadoPor?: string;
    errores?: string;
    detalles?: string;
    duracionMs?: number;
  }) {
    await prisma.mantenimientoLog.create({
      data
    });
  }

  private diasDelMes(fecha: Date): number {
    return new Date(fecha.getFullYear(), fecha.getMonth() + 1, 0).getDate();
  }

  private esMismaFecha(fecha1: Date, fecha2: Date): boolean {
    return fecha1.getFullYear() === fecha2.getFullYear() &&
           fecha1.getMonth() === fecha2.getMonth() &&
           fecha1.getDate() === fecha2.getDate();
  }
}
