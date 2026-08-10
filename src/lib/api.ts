// Cliente API para comunicación con el backend
import config from '../config/environment';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  token?: string;
  user?: {
    id: string;
    email: string;
    name: string;
    role: string;
  };
  message?: string;
}

export interface Client {
  id: string;
  name: string;
  email: string;
  phone?: string;
  company?: string;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
  contactPerson?: string;
  notes?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateClientRequest {
  name: string;
  email: string;
  phone?: string;
  company?: string;
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
  contactPerson?: string;
  notes?: string;
  status?: string;
}

export interface UpdateClientRequest extends Partial<CreateClientRequest> {}

export interface ApiError {
  success: false;
  message: string;
  errors?: any[];
}

class ApiClient {
  private baseURL: string;
  private timeout: number;

  constructor(baseURL: string = config.API_BASE_URL) {
    this.baseURL = baseURL;
    this.timeout = config.API_TIMEOUT;
  }

  // Método genérico para hacer requests con timeout y mejor manejo de errores
  private async request<T>(
    endpoint: string, 
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;
    
    const config: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    };

    // Agregar token si existe
    const token = this.getToken();
    if (token) {
      config.headers = {
        ...config.headers,
        'Authorization': `Bearer ${token}`,
      };
    }

    // Crear AbortController para timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);
    config.signal = controller.signal;

    try {
      const response = await fetch(url, config);
      clearTimeout(timeoutId);
      
      // Verificar si la respuesta es JSON
      const contentType = response.headers.get('content-type');
      const isJson = contentType && contentType.includes('application/json');
      
      const data = isJson ? await response.json() : { message: await response.text() };

      if (!response.ok) {
        // Manejar errores de autenticación
        if (response.status === 401) {
          this.removeToken();
          if (typeof window !== 'undefined') {
            window.location.href = '/admin/login';
          }
        }
        
        throw new Error(data.message || `HTTP ${response.status}: ${response.statusText}`);
      }

      return data;
    } catch (error) {
      clearTimeout(timeoutId);
      
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          throw new Error('Request timeout - El servidor no responde');
        }
        
        if (!navigator.onLine) {
          throw new Error('Sin conexión a internet');
        }
      }
      
      console.error('API Request failed:', error);
      throw error;
    }
  }

  // Métodos de autenticación
  async login(credentials: LoginRequest): Promise<LoginResponse> {
    const response = await this.request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });

    // Guardar token si el login es exitoso
    if (response.success && response.token) {
      this.setToken(response.token);
    }

    return response;
  }

  async verifyToken(): Promise<{ success: boolean; user?: any }> {
    return this.request('/auth/verify', {
      method: 'POST',
    });
  }

  async logout(): Promise<{ success: boolean }> {
    const response = await this.request<{ success: boolean }>('/auth/logout', {
      method: 'POST',
    });

    // Limpiar token local
    this.removeToken();
    
    return response;
  }

  // Gestión de tokens con validación
  setToken(token: string): void {
    if (typeof window !== 'undefined') {
      localStorage.setItem(config.AUTH_TOKEN_KEY, token);
    }
  }

  getToken(): string | null {
    if (typeof window === 'undefined') return null;
    return localStorage.getItem(config.AUTH_TOKEN_KEY);
  }

  removeToken(): void {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(config.AUTH_TOKEN_KEY);
      localStorage.removeItem(config.AUTH_USER_KEY);
    }
  }

  isAuthenticated(): boolean {
    const token = this.getToken();
    if (!token) return false;
    
    // Verificar si el token ha expirado
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      const currentTime = Math.floor(Date.now() / 1000);
      
      if (payload.exp && payload.exp < currentTime) {
        this.removeToken();
        return false;
      }
      
      return true;
    } catch (error) {
      this.removeToken();
      return false;
    }
  }

  // Health check
  async healthCheck(): Promise<{ status: string; timestamp: string }> {
    return this.request('/health');
  }

  // ===== CLIENT METHODS =====
  
  // Obtener todos los clientes
  async getClients(search?: string): Promise<{ success: boolean; data: Client[] }> {
    const params = search ? `?search=${encodeURIComponent(search)}` : '';
    return this.request(`/clients${params}`);
  }

  // Obtener cliente por ID
  async getClient(id: string): Promise<{ success: boolean; data: Client }> {
    return this.request(`/clients/${id}`);
  }

  // Crear nuevo cliente
  async createClient(clientData: CreateClientRequest): Promise<{ success: boolean; data: Client; message: string }> {
    return this.request('/clients', {
      method: 'POST',
      body: JSON.stringify(clientData),
    });
  }

  // Actualizar cliente
  async updateClient(id: string, clientData: UpdateClientRequest): Promise<{ success: boolean; data: Client; message: string }> {
    return this.request(`/clients/${id}`, {
      method: 'PUT',
      body: JSON.stringify(clientData),
    });
  }

  // Eliminar cliente
  async deleteClient(id: string): Promise<{ success: boolean; message: string }> {
    return this.request(`/clients/${id}`, {
      method: 'DELETE',
    });
  }
}

// Instancia singleton
export const api = new ApiClient();

// Funciones de conveniencia
export const login = (credentials: LoginRequest) => api.login(credentials);
export const logout = () => api.logout();
export const verifyToken = () => api.verifyToken();
export const isAuthenticated = () => api.isAuthenticated();
export const getToken = () => api.getToken();

// Client functions
export const getClients = (search?: string) => api.getClients(search);
export const getClient = (id: string) => api.getClient(id);
export const createClient = (clientData: CreateClientRequest) => api.createClient(clientData);
export const updateClient = (id: string, clientData: UpdateClientRequest) => api.updateClient(id, clientData);
export const deleteClient = (id: string) => api.deleteClient(id);