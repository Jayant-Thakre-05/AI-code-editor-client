import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'https://ai-code-editor-server.onrender.com';

export interface User {
  _id: string;
  email: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
  isVerified: boolean;
  picture:string;
  role?: {
    _id: string;
    name: string;
    description?: string;
  };
}

export interface AuthResponse {
  success: boolean;
  data: {
    user: User;
  };
  message?: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
}

const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Refresh-token interceptor
 */
axiosInstance.interceptors.response.use(
  response => response,
  async error => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/refresh') &&
      !originalRequest.url?.includes('/auth/me')
    ) {
      originalRequest._retry = true;

      try {
        await axiosInstance.post('/api/auth/refresh');

        return axiosInstance(originalRequest);
      } catch (refreshError) {
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

class AuthService {
  /**
   * Login
   */
  async login(
    credentials: LoginCredentials
  ): Promise<AuthResponse> {
    const response =
      await axiosInstance.post<AuthResponse>(
        '/api/auth/login',
        credentials
      );

    return response.data;
  }

  /**
   * Register
   */
  async register(
    data: RegisterData
  ): Promise<AuthResponse> {
    const response =
      await axiosInstance.post<AuthResponse>(
        '/api/auth/register',
        data
      );

    return response.data;
  }

  /**
   * Logout
   */
  async logout(): Promise<void> {
    await axiosInstance.post('/api/auth/logout');
  }

  /**
   * Refresh token
   */
  async refreshToken() {
    const response =
      await axiosInstance.post(
        '/api/auth/refresh'
      );

    return response.data;
  }

  /**
   * Current user
   */
  async getCurrentUser() {
    const response =
      await axiosInstance.get(
        '/api/users/me'
      );

    return response.data;
  }

  /**
   * Check session
   */
  async isAuthenticated(): Promise<boolean> {
    try {
      await this.getCurrentUser();
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Get token from cookies
   */
  getToken(): string | null {
    const value = `; ${document.cookie}`;
    const parts = value.split(`; token=`);
    if (parts.length === 2) return parts.pop()?.split(';').shift() || null;
    return null;
  }
}

export { axiosInstance };

export default new AuthService();