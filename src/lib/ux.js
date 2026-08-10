// Utilidades UX globales para mejorar la experiencia de usuario

/**
 * Mostrar/ocultar loading global
 */
export function showGlobalLoading(show = true) {
  const loading = document.getElementById('global-loading');
  if (loading) {
    if (show) {
      loading.classList.remove('hidden');
    } else {
      loading.classList.add('hidden');
    }
  }
}

/**
 * Wrapper para operaciones async con loading
 */
export async function withLoading(operation, options = {}) {
  const { 
    showGlobal = false, 
    buttonId = null, 
    successMessage = null,
    errorMessage = 'Ocurrió un error inesperado'
  } = options;
  
  try {
    // Mostrar loading
    if (showGlobal) {
      showGlobalLoading(true);
    }
    if (buttonId && window.setButtonLoading) {
      window.setButtonLoading(buttonId, true);
    }
    
    // Ejecutar operación
    const result = await operation();
    
    // Mostrar mensaje de éxito si se especifica
    if (successMessage && window.showSuccessToast) {
      window.showSuccessToast(successMessage);
    }
    
    return result;
    
  } catch (error) {
    console.error('Error en operación:', error);
    
    // Mostrar mensaje de error
    if (window.showErrorToast) {
      const message = error.message || errorMessage;
      window.showErrorToast(message);
    }
    
    throw error;
    
  } finally {
    // Ocultar loading
    if (showGlobal) {
      showGlobalLoading(false);
    }
    if (buttonId && window.setButtonLoading) {
      window.setButtonLoading(buttonId, false);
    }
  }
}

/**
 * Confirmar acción peligrosa
 */
export async function confirmDangerousAction(options = {}) {
  const {
    title = '¿Estás seguro?',
    message = 'Esta acción no se puede deshacer.',
    confirmText = 'Eliminar',
    type = 'danger'
  } = options;
  
  if (window.showConfirmDialog) {
    return await window.showConfirmDialog({
      title,
      message,
      confirmText,
      type
    });
  }
  
  // Fallback a confirm nativo
  return confirm(`${title}\n\n${message}`);
}

/**
 * Manejar errores de API de forma consistente
 */
export function handleApiError(error, context = '') {
  console.error(`Error en ${context}:`, error);
  
  let message = 'Ocurrió un error inesperado';
  
  if (error.message) {
    if (error.message.includes('timeout')) {
      message = 'La operación tardó demasiado. Verifica tu conexión.';
    } else if (error.message.includes('Failed to fetch')) {
      message = 'No se pudo conectar con el servidor.';
    } else if (error.message.includes('Sin conexión')) {
      message = 'Sin conexión a internet.';
    } else {
      message = error.message;
    }
  }
  
  if (window.showErrorToast) {
    window.showErrorToast(message);
  }
}

/**
 * Debounce para búsquedas
 */
export function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

/**
 * Formatear números para mostrar
 */
export function formatNumber(num) {
  if (num === null || num === undefined) return '0';
  return new Intl.NumberFormat('es-AR').format(num);
}

/**
 * Formatear fechas para mostrar
 */
export function formatDate(date, options = {}) {
  if (!date) return '-';
  
  const defaultOptions = {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...options
  };
  
  return new Intl.DateTimeFormat('es-AR', defaultOptions).format(new Date(date));
}

/**
 * Formatear fecha y hora
 */
export function formatDateTime(date) {
  if (!date) return '-';
  
  return new Intl.DateTimeFormat('es-AR', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(date));
}

/**
 * Validar email
 */
export function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validar teléfono argentino
 */
export function isValidPhone(phone) {
  const phoneRegex = /^(\+54|0)?[\s\-]?(\d{2,4})[\s\-]?\d{6,8}$/;
  return phoneRegex.test(phone);
}

/**
 * Limpiar y formatear teléfono
 */
export function formatPhone(phone) {
  if (!phone) return '';
  
  // Remover caracteres no numéricos excepto +
  const cleaned = phone.replace(/[^\d+]/g, '');
  
  // Si empieza con +54, formatear
  if (cleaned.startsWith('+54')) {
    const number = cleaned.substring(3);
    if (number.length >= 10) {
      return `+54 ${number.substring(0, 2)} ${number.substring(2, 6)}-${number.substring(6)}`;
    }
  }
  
  return phone;
}

/**
 * Copiar texto al portapapeles
 */
export async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    if (window.showSuccessToast) {
      window.showSuccessToast('Copiado al portapapeles');
    }
    return true;
  } catch (error) {
    console.error('Error copiando al portapapeles:', error);
    if (window.showErrorToast) {
      window.showErrorToast('No se pudo copiar al portapapeles');
    }
    return false;
  }
}

/**
 * Scroll suave a elemento
 */
export function scrollToElement(elementId, offset = 0) {
  const element = document.getElementById(elementId);
  if (element) {
    const top = element.offsetTop - offset;
    window.scrollTo({
      top,
      behavior: 'smooth'
    });
  }
}

/**
 * Detectar si es dispositivo móvil
 */
export function isMobile() {
  return window.innerWidth < 768;
}

/**
 * Detectar si es dispositivo táctil
 */
export function isTouchDevice() {
  return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
}

// Hacer funciones disponibles globalmente
if (typeof window !== 'undefined') {
  window.uxUtils = {
    showGlobalLoading,
    withLoading,
    confirmDangerousAction,
    handleApiError,
    debounce,
    formatNumber,
    formatDate,
    formatDateTime,
    isValidEmail,
    isValidPhone,
    formatPhone,
    copyToClipboard,
    scrollToElement,
    isMobile,
    isTouchDevice
  };
}