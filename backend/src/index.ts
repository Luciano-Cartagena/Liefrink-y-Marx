import Fastify from 'fastify';
import cors from '@fastify/cors';
import multipart from '@fastify/multipart';
import cron from 'node-cron';
import environment from './config/environment';
import { authenticateToken } from './middleware/auth';
import { rateLimitMiddleware, securityLogger, sanitizeInput } from './middleware/security';
import { publicFormRateLimiter } from './middleware/rateLimiter';
import authRoutes from './routes/auth';
import clientRoutes from './routes/clients';
import reclamoRoutes from './routes/reclamos';
import statsRoutes from './routes/stats';
import userRoutes from './routes/users';
import settingsRoutes from './routes/settings';
import { mantenimientosRoutes } from './routes/mantenimientos';
import { mantenimientosAutomaticosRoutes } from './routes/mantenimientos-automaticos';
import tiposCentralRoutes from './routes/tipos-central';
import clienteCentralesRoutes from './routes/cliente-centrales';
import { MantenimientoAutomaticoService } from './services/MantenimientoAutomaticoService';

// Extender el tipo de Fastify para incluir nuestro middleware
declare module 'fastify' {
  interface FastifyInstance {
    authenticateToken: typeof authenticateToken;
    rateLimiter: typeof publicFormRateLimiter;
  }
}

const fastify = Fastify({
  logger: environment.IS_DEVELOPMENT ? true : {
    level: 'info',
    transport: environment.IS_DEVELOPMENT ? {
      target: 'pino-pretty'
    } : undefined
  }
});

// Registrar plugins
async function registerPlugins() {
  // Middlewares de seguridad globales
  await fastify.addHook('preHandler', securityLogger);
  await fastify.addHook('preHandler', rateLimitMiddleware);
  await fastify.addHook('preHandler', sanitizeInput);

  // CORS
  await fastify.register(cors, {
    origin: [environment.FRONTEND_URL, 'http://localhost:4321'], // Astro dev server
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']
  });

  // Multipart for file uploads
  await fastify.register(multipart, {
    limits: {
      fileSize: 10 * 1024 * 1024, // 10MB
      files: 1
    }
  });

  // Registrar middleware de auth como decorator
  fastify.decorate('authenticateToken', authenticateToken);
  
  // Registrar rate limiter para formularios públicos
  fastify.decorate('rateLimiter', publicFormRateLimiter);
}

// Registrar rutas
async function registerRoutes() {
  // Health check
  fastify.get('/health', async (request, reply) => {
    return { status: 'ok', timestamp: new Date().toISOString() };
  });

  // Ruta de desarrollo para limpiar rate limit
  if (environment.IS_DEVELOPMENT) {
    fastify.post('/dev/clear-rate-limit', async (request, reply) => {
      const { clearRateLimit } = await import('./middleware/security');
      clearRateLimit();
      return { success: true, message: 'Rate limit cleared' };
    });
  }

  // Auth routes
  await fastify.register(authRoutes, { prefix: '/auth' });

  // Client routes
  await fastify.register(clientRoutes, { prefix: '/clients' });

  // Reclamo routes
  await fastify.register(reclamoRoutes, { prefix: '/reclamos' });

  // Stats routes
  await fastify.register(statsRoutes, { prefix: '/stats' });

  // User routes
  await fastify.register(userRoutes, { prefix: '/users' });

  // Mantenimiento routes
  await fastify.register(mantenimientosRoutes, { prefix: '/mantenimientos' });

  // Mantenimientos automáticos routes
  await fastify.register(mantenimientosAutomaticosRoutes, { prefix: '/mantenimientos-automaticos' });

  // Settings routes
  await fastify.register(settingsRoutes, { prefix: '/settings' });

  // Tipos de Central routes
  await fastify.register(tiposCentralRoutes, { prefix: '/tipos-central' });

  // Cliente Centrales routes
  await fastify.register(clienteCentralesRoutes, { prefix: '/cliente-centrales' });

  // Ruta protegida de ejemplo
  fastify.get('/protected', {
    preHandler: [fastify.authenticateToken]
  }, async (request, reply) => {
    return {
      success: true,
      message: 'Acceso autorizado',
      user: request.user
    };
  });
}

// Configurar cron job para mantenimientos automáticos
function setupCronJobs() {
  const mantenimientoService = new MantenimientoAutomaticoService();
  
  // Ejecutar todos los días a las 6:00 AM (zona horaria Argentina)
  cron.schedule('0 6 * * *', async () => {
    console.log('🕐 [CRON] Ejecutando generación automática de mantenimientos...');
    
    try {
      const resultado = await mantenimientoService.generarMantenimientosDelDia();
      
      if (resultado.success) {
        console.log(`✅ [CRON] Generados ${resultado.generados} mantenimientos`);
      } else {
        console.error(`❌ [CRON] Error: ${resultado.message}`);
      }
    } catch (error) {
      console.error('❌ [CRON] Error ejecutando cron job:', error);
    }
  }, {
    timezone: "America/Argentina/Buenos_Aires"
  });
  
  console.log('⏰ Cron job configurado: Generación diaria de mantenimientos a las 6:00 AM (Argentina)');
  
  // Auto-recuperación al iniciar
  setTimeout(async () => {
    console.log('🔄 Verificando mantenimientos pendientes al iniciar...');
    try {
      const resultado = await mantenimientoService.generarMantenimientosDelDia();
      if (resultado.generados > 0) {
        console.log(`✅ Recuperados ${resultado.generados} mantenimientos pendientes`);
      }
    } catch (error) {
      console.error('❌ Error en auto-recuperación:', error);
    }
  }, 5000); // Esperar 5 segundos después de iniciar
}

// Inicializar servidor
async function start() {
  try {
    await registerPlugins();
    await registerRoutes();

    const port = environment.PORT;
    const host = environment.IS_PRODUCTION ? '0.0.0.0' : 'localhost';

    await fastify.listen({ port, host });
    
    console.log(`🚀 Servidor corriendo en http://${host}:${port}`);
    console.log(`📋 Health check: http://${host}:${port}/health`);
    console.log(`🔐 Auth endpoint: http://${host}:${port}/auth/login`);
    console.log(`👤 Credenciales: admin@liefrinkmarx.com / admin123`);
    console.log(`🌍 Entorno: ${environment.NODE_ENV}`);
    
    if (environment.IS_DEVELOPMENT) {
      console.log(`🔧 Frontend URL: ${environment.FRONTEND_URL}`);
    }
    
    // Configurar cron jobs
    setupCronJobs();
    
  } catch (error) {
    fastify.log.error(error);
    process.exit(1);
  }
}

// Manejo de señales
process.on('SIGINT', async () => {
  console.log('\n🛑 Cerrando servidor...');
  await fastify.close();
  process.exit(0);
});

start();