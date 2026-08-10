// Utilidades reutilizables para operaciones CRUD

// Importar configuración de API
import { API_BASE_URL } from '../config/api';

/**
 * Clase base para manejar operaciones CRUD
 */
export class CrudManager {
  constructor(config) {
    this.apiBase = config.apiBase || API_BASE_URL;
    this.endpoint = config.endpoint;
    this.entityName = config.entityName;
    this.entityNamePlural = config.entityNamePlural;
    this.authToken = localStorage.getItem('auth_token') || '';
    this.data = [];
    this.editingId = null;
    
    // DOM elements
    this.elements = {};
    this.initElements(config.elements || {});
  }

  initElements(customElements) {
    const defaultElements = {
      loading: 'loading',
      error: 'error',
      errorText: 'errorText',
      successMessage: 'successMessage',
      successText: 'successText',
      dataTable: 'dataTable',
      dataTableBody: 'dataTableBody',
      emptyState: 'dataTableEmpty',
      modal: 'modal',
      modalTitle: 'modalTitle',
      form: 'form',
      formError: 'modalError',
      formErrorText: 'modalErrorText',
      saveBtn: 'modalSaveBtn',
      saveText: 'modalSaveText',
      cancelBtn: 'modalCancelBtn',
      newBtn: 'newBtn',
      emptyNewBtn: 'dataTableEmptyBtn'
    };

    const elements = { ...defaultElements, ...customElements };
    
    for (const [key, id] of Object.entries(elements)) {
      this.elements[key] = document.getElementById(id);
    }
  }

  // API Methods
  async apiCall(endpoint, options = {}) {
    const url = `${this.apiBase}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...(this.authToken && { 'Authorization': `Bearer ${this.authToken}` })
      },
      ...options
    };

    const response = await fetch(url, config);
    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.message || 'Error en la API');
    }
    
    return data;
  }

  async ensureAuth() {
    if (!this.authToken) {
      await this.autoLogin();
    }
    
    try {
      await this.apiCall('/auth/verify', { method: 'POST' });
      return true;
    } catch (err) {
      await this.autoLogin();
      return true;
    }
  }

  async autoLogin() {
    try {
      const response = await fetch(`${this.apiBase}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'admin@liefrinkmarx.com',
          password: 'admin123'
        })
      });
      
      const data = await response.json();
      
      if (data.success && data.token) {
        this.authToken = data.token;
        localStorage.setItem('auth_token', this.authToken);
        
        // Guardar información del usuario para RBAC
        if (data.user) {
          localStorage.setItem('auth_user', JSON.stringify(data.user));
          console.log('Auto-login: User data saved:', data.user);
        }
      }
    } catch (err) {
      console.error('Auto-login failed:', err);
    }
  }

  // UI State Methods
  showLoading() {
    this.elements.loading?.classList.remove('hidden');
    this.elements.error?.classList.add('hidden');
    this.elements.dataTable?.classList.add('hidden');
    this.elements.emptyState?.classList.add('hidden');
    this.elements.successMessage?.classList.add('hidden');
  }

  showError(message) {
    this.elements.loading?.classList.add('hidden');
    this.elements.error?.classList.remove('hidden');
    this.elements.dataTable?.classList.add('hidden');
    this.elements.emptyState?.classList.add('hidden');
    this.elements.successMessage?.classList.add('hidden');
    if (this.elements.errorText) {
      this.elements.errorText.textContent = message;
    }
  }

  showData() {
    this.elements.loading?.classList.add('hidden');
    this.elements.error?.classList.add('hidden');
    this.elements.dataTable?.classList.remove('hidden');
    this.elements.emptyState?.classList.add('hidden');
  }

  showEmpty() {
    this.elements.loading?.classList.add('hidden');
    this.elements.error?.classList.add('hidden');
    this.elements.dataTable?.classList.add('hidden');
    this.elements.emptyState?.classList.remove('hidden');
  }

  showSuccess(message) {
    if (this.elements.successText) {
      this.elements.successText.textContent = message;
    }
    this.elements.successMessage?.classList.remove('hidden');
    
    // Auto-hide after 5 seconds
    setTimeout(() => {
      this.elements.successMessage?.classList.add('hidden');
    }, 5000);
  }

  // Modal Methods
  openModal(item = null) {
    this.editingId = item?.id || null;
    
    if (item) {
      this.elements.modalTitle.textContent = `Editar ${this.entityName}`;
      this.elements.saveText.textContent = 'Actualizar';
      this.populateForm(item);
    } else {
      this.elements.modalTitle.textContent = `Nuevo ${this.entityName}`;
      this.elements.saveText.textContent = 'Guardar';
      this.elements.form?.reset();
    }
    
    this.clearFieldErrors();
    this.elements.formError?.classList.add('hidden');
    this.elements.modal?.classList.remove('hidden');
  }

  closeModal() {
    this.elements.modal?.classList.add('hidden');
    this.editingId = null;
  }

  showFormError(message) {
    if (this.elements.formErrorText) {
      this.elements.formErrorText.textContent = message;
    }
    this.elements.formError?.classList.remove('hidden');
  }

  clearFieldErrors() {
    const errorElements = document.querySelectorAll('[data-error]');
    errorElements.forEach(el => {
      el.classList.add('hidden');
      el.textContent = '';
    });
    
    // Remove error styling from inputs
    const inputs = this.elements.form?.querySelectorAll('input, select, textarea');
    inputs?.forEach(input => {
      input.classList.remove('border-red-500', 'focus:border-red-500', 'focus:ring-red-500');
      input.classList.add('border-gray-300', 'focus:border-blue-500', 'focus:ring-blue-500');
    });
  }

  showFieldError(fieldName, message) {
    const errorElement = document.querySelector(`[data-error="${fieldName}"]`);
    const inputElement = this.elements.form?.[fieldName];
    
    if (errorElement) {
      errorElement.textContent = message;
      errorElement.classList.remove('hidden');
    }
    
    if (inputElement) {
      inputElement.classList.remove('border-gray-300', 'focus:border-blue-500', 'focus:ring-blue-500');
      inputElement.classList.add('border-red-500', 'focus:border-red-500', 'focus:ring-red-500');
    }
  }

  // CRUD Operations
  async loadData() {
    try {
      this.showLoading();
      await this.ensureAuth();
      
      const response = await this.apiCall(this.endpoint);
      
      if (response.success) {
        this.data = response.data;
        this.renderData();
      } else {
        this.showError(`Error al cargar ${this.entityNamePlural}`);
      }
    } catch (err) {
      this.showError('Error de conexión: ' + err.message);
    }
  }

  async saveData() {
    try {
      this.clearFieldErrors();
      this.elements.formError?.classList.add('hidden');
      
      // Disable button during save
      if (this.elements.saveBtn) {
        this.elements.saveBtn.disabled = true;
        const originalText = this.elements.saveText.textContent;
        this.elements.saveText.textContent = 'Guardando...';
      }
      
      const formData = new FormData(this.elements.form);
      const itemData = {};
      
      for (const [key, value] of formData.entries()) {
        if (value.trim()) {
          itemData[key] = value.trim();
        }
      }

      // Validate required fields (override in subclass)
      this.validateForm(itemData);

      await this.ensureAuth();
      
      let response;
      if (this.editingId) {
        // Update existing item
        response = await this.apiCall(`${this.endpoint}/${this.editingId}`, {
          method: 'PUT',
          body: JSON.stringify(itemData)
        });
      } else {
        // Create new item
        response = await this.apiCall(this.endpoint, {
          method: 'POST',
          body: JSON.stringify(itemData)
        });
      }

      if (response.success) {
        this.closeModal();
        this.loadData();
        
        // Usar toast notification si está disponible
        const successMsg = response.message || 
          (this.editingId ? 
            `${this.entityName} actualizado correctamente` : 
            `${this.entityName} creado correctamente`
          );
        
        if (window.showSuccessToast) {
          window.showSuccessToast(successMsg);
        } else {
          this.showSuccess(successMsg);
        }
      } else {
        this.showFormError(response.message || `Error al guardar ${this.entityName}`);
      }
    } catch (err) {
      console.error('Save error:', err);
      
      // Handle validation errors
      if (err.message.includes('Datos inválidos') && err.errors) {
        err.errors.forEach(error => {
          if (error.path && error.path.length > 0) {
            this.showFieldError(error.path[0], error.message);
          }
        });
      } else {
        this.showFormError('Error: ' + err.message);
      }
    } finally {
      // Re-enable button
      if (this.elements.saveBtn) {
        this.elements.saveBtn.disabled = false;
        this.elements.saveText.textContent = this.editingId ? 'Actualizar' : 'Guardar';
      }
    }
  }

  async deleteData(id) {
    const item = this.data.find(d => d.id === id);
    const itemName = this.getItemName(item);
    
    if (!confirm(`¿Estás seguro de que quieres eliminar ${itemName}?`)) return;
    
    try {
      await this.ensureAuth();
      const response = await this.apiCall(`${this.endpoint}/${id}`, { method: 'DELETE' });
      
      if (response.success) {
        this.loadData();
        this.showSuccess(response.message || `${this.entityName} eliminado exitosamente`);
      } else {
        this.showError(`Error al eliminar ${this.entityName}`);
      }
    } catch (err) {
      this.showError('Error: ' + err.message);
    }
  }

  // Methods to override in subclasses
  validateForm(data) {
    // Override in subclass for specific validation
  }

  populateForm(item) {
    // Override in subclass to populate form fields
  }

  renderData() {
    // Override in subclass to render table rows
    if (this.data.length === 0) {
      this.showEmpty();
    } else {
      this.showData();
    }
  }

  getItemName(item) {
    // Override in subclass to return item display name
    return `este ${this.entityName}`;
  }

  // Event Listeners Setup
  setupEventListeners() {
    this.elements.newBtn?.addEventListener('click', () => this.openModal());
    this.elements.emptyNewBtn?.addEventListener('click', () => this.openModal());
    this.elements.saveBtn?.addEventListener('click', () => this.saveData());
    this.elements.cancelBtn?.addEventListener('click', () => this.closeModal());

    // Close modal on outside click
    this.elements.modal?.addEventListener('click', (e) => {
      if (e.target === this.elements.modal) {
        this.closeModal();
      }
    });

    // Close modal on Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !this.elements.modal?.classList.contains('hidden')) {
        this.closeModal();
      }
    });
  }

  // Initialize the CRUD manager
  init() {
    this.setupEventListeners();
    this.loadData();
  }
}

// Utility functions
export function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

export function formatDate(dateString) {
  return new Date(dateString).toLocaleDateString('es-ES', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

export function formatDateTime(dateString) {
  return new Date(dateString).toLocaleString('es-ES', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

// Message utilities
export function showMessage(message, type = 'info') {
  // Remove existing messages
  clearMessages();
  
  // Create message element
  const messageDiv = document.createElement('div');
  messageDiv.className = `message-alert ${type} fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg max-w-md`;
  
  const typeClasses = {
    success: 'bg-green-100 border border-green-400 text-green-700',
    error: 'bg-red-100 border border-red-400 text-red-700',
    warning: 'bg-yellow-100 border border-yellow-400 text-yellow-700',
    info: 'bg-blue-100 border border-blue-400 text-blue-700'
  };
  
  messageDiv.className += ` ${typeClasses[type] || typeClasses.info}`;
  messageDiv.textContent = message;
  
  // Add close button
  const closeBtn = document.createElement('button');
  closeBtn.innerHTML = '×';
  closeBtn.className = 'ml-2 text-lg font-bold opacity-70 hover:opacity-100';
  closeBtn.onclick = () => messageDiv.remove();
  messageDiv.appendChild(closeBtn);
  
  document.body.appendChild(messageDiv);
  
  // Auto-remove after 5 seconds
  setTimeout(() => {
    if (messageDiv.parentNode) {
      messageDiv.remove();
    }
  }, 5000);
}

export function clearMessages() {
  const existingMessages = document.querySelectorAll('.message-alert');
  existingMessages.forEach(msg => msg.remove());
}