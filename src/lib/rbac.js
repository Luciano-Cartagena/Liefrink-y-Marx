// Utilidades para Control de Acceso Basado en Roles (RBAC) en Frontend

// Definición de roles
export const ROLES = {
  ADMIN: 'ADMIN',
  SUPERVISOR_TECNICO: 'SUPERVISOR_TECNICO',
  TECH: 'TECH',
  CLIENT: 'CLIENT'
};

// Definición de permisos por rol
export const ROLE_PERMISSIONS = {
  ADMIN: [
    'users:read',
    'users:create', 
    'users:update',
    'users:delete',
    'clients:read',
    'clients:create',
    'clients:update', 
    'clients:delete',
    'tickets:read',
    'tickets:create',
    'tickets:update',
    'tickets:delete',
    'tickets:assign',
    'reclamos:read',
    'reclamos:create',
    'reclamos:update',
    'reclamos:delete',
    'reclamos:assign',
    'mantenimientos:read',
    'mantenimientos:create',
    'mantenimientos:update',
    'mantenimientos:delete',
    'mantenimientos:assign',
    'mantenimientos:generate',
    'orders:read',
    'orders:create',
    'orders:update',
    'orders:delete',
    'stats:read',
    'settings:read',
    'settings:update',
    'dashboard:access'
  ],
  SUPERVISOR_TECNICO: [
    'clients:read',
    'clients:create',
    'clients:update',
    'tickets:read',
    'tickets:create',
    'tickets:update',
    'tickets:assign',
    'reclamos:read',
    'reclamos:create',
    'reclamos:update',
    'reclamos:assign',
    'mantenimientos:read',
    'mantenimientos:create',
    'mantenimientos:update',
    'mantenimientos:assign',
    'mantenimientos:generate',
    'stats:read',
    'dashboard:access'
  ],
  TECH: [
    'clients:read',
    'tickets:read',
    'tickets:update',
    'tickets:create',
    'tickets:my',
    'reclamos:read',
    'reclamos:create',
    'reclamos:update',
    'reclamos:my',
    'mantenimientos:read',
    'mantenimientos:create',
    'mantenimientos:update',
    'mantenimientos:my',
    'dashboard:access'
  ],
  CLIENT: [
    'tickets:read',
    'tickets:create',
    'tickets:my',
    'reclamos:read',
    'reclamos:create',
    'reclamos:my'
  ]
};

// Rutas permitidas por rol
export const ROLE_ROUTES = {
  ADMIN: [
    '/admin/dashboard',
    '/admin/users',
    '/admin/clients', 
    '/admin/tickets',
    '/admin/my-tickets',
    '/admin/servicios',
    '/admin/mantenimientos',
    '/admin/settings',
    '/admin/orders',
    '/admin/my-orders'
  ],
  SUPERVISOR_TECNICO: [
    '/admin/dashboard',
    '/admin/clients',
    '/admin/tickets',
    '/admin/my-tickets',
    '/admin/servicios',
    '/admin/mantenimientos'
  ],
  TECH: [
    '/admin/my-reclamos'
  ],
  CLIENT: [
    '/admin/my-tickets',
    '/admin/my-reclamos'
  ]
};

/**
 * Clase para manejar autenticación y permisos en frontend
 */
export class AuthManager {
  constructor() {
    this.user = null;
    this.token = null;
    this.lastRedirect = null; // Prevenir bucles de redirección
    this.loadFromStorage();
  }

  // Cargar datos de autenticación desde localStorage
  loadFromStorage() {
    try {
      this.token = localStorage.getItem('auth_token');
      const userData = localStorage.getItem('auth_user');
      if (userData) {
        this.user = JSON.parse(userData);
      }
      console.log('RBAC: Datos cargados desde localStorage', { 
        hasToken: !!this.token, 
        hasUser: !!this.user,
        userRole: this.user?.role 
      });
    } catch (error) {
      console.error('RBAC: Error loading auth data:', error);
      this.clearAuth();
    }
  }

  // Guardar datos de autenticación en localStorage
  saveToStorage() {
    try {
      if (this.token) {
        localStorage.setItem('auth_token', this.token);
      }
      if (this.user) {
        localStorage.setItem('auth_user', JSON.stringify(this.user));
      }
      console.log('RBAC: Datos guardados en localStorage');
    } catch (error) {
      console.error('RBAC: Error saving auth data:', error);
    }
  }

  // Limpiar datos de autenticación
  clearAuth() {
    console.log('RBAC: Limpiando autenticación...');
    this.user = null;
    this.token = null;
    this.lastRedirect = null;
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
  }

  // Establecer usuario autenticado
  setUser(user, token) {
    console.log('RBAC: Estableciendo usuario:', { user: user.name, role: user.role });
    this.user = user;
    this.token = token;
    this.saveToStorage();
  }

  // Verificar si el usuario está autenticado
  isAuthenticated() {
    const authenticated = !!(this.user && this.token);
    console.log('RBAC: Verificando autenticación:', authenticated);
    return authenticated;
  }

  // Obtener usuario actual
  getCurrentUser() {
    return this.user;
  }

  // Obtener rol del usuario actual
  getCurrentRole() {
    return this.user?.role || null;
  }

  // Verificar si el usuario tiene un rol específico
  hasRole(role) {
    return this.getCurrentRole() === role;
  }

  // Verificar si el usuario tiene alguno de los roles especificados
  hasAnyRole(...roles) {
    const currentRole = this.getCurrentRole();
    return roles.includes(currentRole);
  }

  // Verificar si el usuario tiene un permiso específico
  hasPermission(permission) {
    const role = this.getCurrentRole();
    if (!role) return false;
    
    const permissions = ROLE_PERMISSIONS[role] || [];
    return permissions.includes(permission);
  }

  // Verificar si el usuario puede acceder a una ruta
  canAccessRoute(route) {
    const role = this.getCurrentRole();
    if (!role) return false;
    
    const allowedRoutes = ROLE_ROUTES[role] || [];
    return allowedRoutes.includes(route);
  }

  // Verificar si es administrador
  isAdmin() {
    return this.hasRole(ROLES.ADMIN);
  }

  // Verificar si es supervisor técnico
  isSupervisor() {
    return this.hasRole(ROLES.SUPERVISOR_TECNICO);
  }

  // Verificar si es admin o supervisor
  isAdminOrSupervisor() {
    return this.hasAnyRole(ROLES.ADMIN, ROLES.SUPERVISOR_TECNICO);
  }

  // Verificar si es técnico
  isTechnician() {
    return this.hasRole(ROLES.TECH);
  }

  // Verificar si es cliente
  isClient() {
    return this.hasRole(ROLES.CLIENT);
  }

  // Obtener rutas permitidas para el rol actual
  getAllowedRoutes() {
    const role = this.getCurrentRole();
    return ROLE_ROUTES[role] || [];
  }

  // Obtener nombre del rol en español
  getRoleName(role = null) {
    const targetRole = role || this.getCurrentRole();
    switch (targetRole) {
      case ROLES.ADMIN: return 'Administrador';
      case ROLES.SUPERVISOR_TECNICO: return 'Supervisor Técnico';
      case ROLES.TECH: return 'Técnico';
      case ROLES.CLIENT: return 'Cliente';
      default: return 'Usuario';
    }
  }
}

// Instancia global del AuthManager
export const authManager = new AuthManager();

/**
 * Utilidades para manipular elementos DOM según permisos
 */
export class UIController {
  constructor(authManager) {
    this.auth = authManager;
  }

  // Mostrar/ocultar elemento según permiso
  toggleByPermission(elementId, permission) {
    const element = document.getElementById(elementId);
    if (!element) return;

    if (this.auth.hasPermission(permission)) {
      element.style.display = '';
      element.classList.remove('hidden');
    } else {
      element.style.display = 'none';
      element.classList.add('hidden');
    }
  }

  // Mostrar/ocultar elemento según rol
  toggleByRole(elementId, ...allowedRoles) {
    const element = document.getElementById(elementId);
    if (!element) return;

    if (this.auth.hasAnyRole(...allowedRoles)) {
      element.style.display = '';
      element.classList.remove('hidden');
    } else {
      element.style.display = 'none';
      element.classList.add('hidden');
    }
  }

  // Habilitar/deshabilitar elemento según permiso
  enableByPermission(elementId, permission) {
    const element = document.getElementById(elementId);
    if (!element) return;

    if (this.auth.hasPermission(permission)) {
      element.disabled = false;
      element.classList.remove('opacity-50', 'cursor-not-allowed');
    } else {
      element.disabled = true;
      element.classList.add('opacity-50', 'cursor-not-allowed');
    }
  }

  // Aplicar control de acceso a múltiples elementos
  applyAccessControl(rules) {
    rules.forEach(rule => {
      const { elementId, type, permission, roles } = rule;
      
      switch (type) {
        case 'show-permission':
          this.toggleByPermission(elementId, permission);
          break;
        case 'show-role':
          this.toggleByRole(elementId, ...roles);
          break;
        case 'enable-permission':
          this.enableByPermission(elementId, permission);
          break;
      }
    });
  }

  // Configurar navegación según rol
  setupNavigation() {
    const currentPath = window.location.pathname;
    
    // Evitar redirecciones en la página de login
    if (currentPath === '/admin/login') {
      return;
    }
    
    const allowedRoutes = this.auth.getAllowedRoutes();
    
    // Solo redirigir si no estamos en una ruta permitida Y no estamos ya en login
    if (!allowedRoutes.includes(currentPath) && currentPath !== '/admin/login') {
      console.log('RBAC: Ruta no permitida, redirigiendo...', { currentPath, allowedRoutes });
      const defaultRoute = allowedRoutes[0] || '/admin/login';
      
      // Evitar bucles de redirección
      if (defaultRoute !== currentPath) {
        window.location.href = defaultRoute;
      }
      return;
    }

    // Controlar visibilidad de elementos de navegación según rol
    const navigationRules = {
      'nav-dashboard': ['ADMIN', 'SUPERVISOR_TECNICO', 'TECH'],
      'nav-clients': ['ADMIN', 'SUPERVISOR_TECNICO', 'TECH'],
      'nav-servicios': ['ADMIN', 'SUPERVISOR_TECNICO', 'TECH'],
      'nav-mantenimientos': ['ADMIN', 'SUPERVISOR_TECNICO', 'TECH'],
      'nav-tickets': ['ADMIN', 'SUPERVISOR_TECNICO', 'TECH'],
      'nav-my-tickets': ['ADMIN', 'SUPERVISOR_TECNICO', 'TECH', 'CLIENT'],
      'nav-users': ['ADMIN'],
      'nav-settings': ['ADMIN'],
      'nav-orders': [] // Oculto por ahora
    };

    // Aplicar reglas de navegación
    Object.entries(navigationRules).forEach(([elementId, allowedRoles]) => {
      const element = document.getElementById(elementId);
      if (element) {
        if (allowedRoles.length === 0 || !this.auth.hasAnyRole(...allowedRoles)) {
          element.style.display = 'none';
        } else {
          element.style.display = '';
        }
      }
    });

    // Marcar elemento activo en navegación
    this.setActiveNavigation(currentPath);
  }

  // Marcar navegación activa
  setActiveNavigation(currentPath) {
    // Remover clases activas de todos los enlaces
    const navLinks = document.querySelectorAll('.admin-nav-link');
    navLinks.forEach(link => {
      link.classList.remove('text-blue-600', 'bg-blue-50');
      link.classList.add('text-gray-700', 'hover:bg-gray-100', 'hover:text-gray-900');
    });

    // Agregar clase activa al enlace actual
    const pathToNavId = {
      '/admin/dashboard': 'nav-dashboard',
      '/admin/clients': 'nav-clients',
      '/admin/servicios': 'nav-servicios',
      '/admin/tickets': 'nav-tickets',
      '/admin/my-tickets': 'nav-my-tickets',
      '/admin/users': 'nav-users',
      '/admin/orders': 'nav-orders'
    };

    const activeNavId = pathToNavId[currentPath];
    if (activeNavId) {
      const activeNav = document.getElementById(activeNavId);
      if (activeNav) {
        const activeLink = activeNav.querySelector('.admin-nav-link');
        if (activeLink) {
          activeLink.classList.remove('text-gray-700', 'hover:bg-gray-100', 'hover:text-gray-900');
          activeLink.classList.add('text-blue-600', 'bg-blue-50');
        }
      }
    }
  }

  // Mostrar información del usuario en la UI
  displayUserInfo() {
    const user = this.auth.getCurrentUser();
    if (!user) return;

    // Actualizar elementos que muestran info del usuario
    const userNameElements = document.querySelectorAll('[data-user-name]');
    userNameElements.forEach(el => {
      el.textContent = user.name;
    });

    const userRoleElements = document.querySelectorAll('[data-user-role]');
    userRoleElements.forEach(el => {
      el.textContent = this.auth.getRoleName();
    });

    const userEmailElements = document.querySelectorAll('[data-user-email]');
    userEmailElements.forEach(el => {
      el.textContent = user.email;
    });
  }
}

// Instancia global del UIController
export const uiController = new UIController(authManager);

/**
 * Función para inicializar el control de acceso en una página
 */
export function initializeRBAC(accessRules = []) {
  // Evitar doble inicialización
  if (window.rbacInitialized) {
    console.log('RBAC: Ya inicializado, saltando...');
    return authManager.isAuthenticated();
  }
  
  console.log('RBAC: Inicializando sistema...');
  
  // Verificar autenticación
  if (!authManager.isAuthenticated()) {
    console.log('RBAC: Usuario no autenticado, redirigiendo a login...');
    
    // Solo redirigir si no estamos ya en login
    if (window.location.pathname !== '/admin/login') {
      window.location.href = '/admin/login';
    }
    return false;
  }

  console.log('RBAC: Usuario autenticado, configurando UI...');

  // Configurar navegación
  uiController.setupNavigation();

  // Mostrar información del usuario
  uiController.displayUserInfo();

  // Aplicar reglas de acceso específicas de la página
  if (accessRules.length > 0) {
    console.log('RBAC: Aplicando reglas de acceso...', accessRules);
    uiController.applyAccessControl(accessRules);
  }

  // Marcar como inicializado
  window.rbacInitialized = true;
  console.log('RBAC: Inicialización completada');
  
  return true;
}

/**
 * Función para verificar acceso a una página específica
 */
export function checkPageAccess(requiredPermission = null, requiredRoles = []) {
  console.log('RBAC: Verificando acceso a página...', { requiredPermission, requiredRoles });
  
  if (!authManager.isAuthenticated()) {
    console.log('RBAC: Usuario no autenticado para verificación de acceso');
    
    // Solo redirigir si no estamos ya en login
    if (window.location.pathname !== '/admin/login') {
      window.location.href = '/admin/login';
    }
    return false;
  }

  if (requiredPermission && !authManager.hasPermission(requiredPermission)) {
    console.log('RBAC: Permiso denegado:', requiredPermission);
    
    // Redirigir a dashboard en lugar de login si no tiene permisos específicos
    if (window.location.pathname !== '/admin/dashboard') {
      window.location.href = '/admin/dashboard';
    }
    return false;
  }

  if (requiredRoles.length > 0 && !authManager.hasAnyRole(...requiredRoles)) {
    console.log('RBAC: Rol denegado:', requiredRoles);
    
    // Redirigir a dashboard en lugar de login si no tiene el rol correcto
    if (window.location.pathname !== '/admin/dashboard') {
      window.location.href = '/admin/dashboard';
    }
    return false;
  }

  console.log('RBAC: Acceso permitido');
  return true;
}

// ===== FUNCIONES DE COMPATIBILIDAD =====
// Estas funciones mantienen compatibilidad con el código existente

/**
 * Función de inicialización simple para compatibilidad
 */
export function initSimpleRBAC() {
  console.log('RBAC: initSimpleRBAC called - delegating to initializeRBAC');
  return initializeRBAC();
}

/**
 * Aplicar RBAC específico de página
 */
export function applyPageRBAC(rules = []) {
  console.log('RBAC: applyPageRBAC called with rules:', rules);
  
  if (!authManager.isAuthenticated()) {
    console.log('RBAC: Usuario no autenticado en applyPageRBAC');
    if (window.location.pathname !== '/admin/login') {
      window.location.href = '/admin/login';
    }
    return false;
  }
  
  // Aplicar reglas de UI si se proporcionan
  if (rules.length > 0) {
    uiController.applyAccessControl(rules);
  }
  
  // Configurar navegación
  uiController.setupNavigation();
  
  return true;
}

/**
 * Verificar si el usuario tiene un permiso específico
 */
export function hasPermission(permission) {
  return authManager.hasPermission(permission);
}

/**
 * Verificar si el usuario tiene un rol específico
 */
export function hasRole(role) {
  return authManager.hasRole(role);
}

/**
 * Obtener el rol actual del usuario
 */
export function getCurrentRole() {
  return authManager.getCurrentRole();
}

/**
 * Obtener el usuario actual
 */
export function getCurrentUser() {
  return authManager.getCurrentUser();
}

/**
 * Verificar si el usuario está autenticado
 */
export function isAuthenticated() {
  return authManager.isAuthenticated();
}

/**
 * Limpiar autenticación
 */
export function clearAuth() {
  authManager.clearAuth();
}

/**
 * Establecer usuario autenticado
 */
export function setUser(user, token) {
  authManager.setUser(user, token);
}

// ===== FUNCIONES GLOBALES PARA COMPATIBILIDAD =====
// Hacer funciones disponibles globalmente para scripts inline

if (typeof window !== 'undefined') {
  window.rbacFunctions = {
    initSimpleRBAC,
    applyPageRBAC,
    hasPermission,
    hasRole,
    getCurrentRole,
    getCurrentUser,
    isAuthenticated,
    clearAuth,
    setUser,
    authManager,
    uiController
  };
}