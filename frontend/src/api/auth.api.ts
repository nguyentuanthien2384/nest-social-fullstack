import { apiClient } from '../services/api';
import type { AuthResponse, LoginDto, RegisterDto, User } from '../types';

interface RawLoginResponse {
  accessToken?: string;
  access_token?: string;
  token?: string;
  user?: User;
}

interface RawRegisterResponse {
  accessToken?: string;
  access_token?: string;
  token?: string;
  user?: User;
}

async function resolveUserFromToken(token: string, fallbackEmail?: string): Promise<User> {
  try {
    return (await apiClient.get('/users/profile')) as User;
  } catch (profileErr) {
    console.warn('Không thể tải profile từ API, giải mã từ JWT payload:', profileErr);
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join(''),
      );
      const payload = JSON.parse(jsonPayload);
      return {
        id: payload.sub,
        email: payload.email,
        name: payload.email ? payload.email.split('@')[0] : 'User',
        role: payload.role || 'USER',
        profile: null,
      };
    } catch (jwtErr) {
      console.error('Lỗi giải mã JWT token:', jwtErr);
      const email = fallbackEmail || '';
      return {
        id: 0,
        email,
        name: email ? email.split('@')[0] : 'User',
        role: 'USER',
        profile: null,
      };
    }
  }
}

export const authApi = {
  /**
   * Đăng nhập với email và mật khẩu
   * Backend trả về { accessToken: string }
   * Client tự động chuẩn hóa và lấy thông tin user profile
   */
  login: async (data: LoginDto): Promise<AuthResponse> => {
    const raw = (await apiClient.post('/auth/login', data)) as RawLoginResponse;
    const token = raw?.accessToken || raw?.access_token || raw?.token;

    if (!token) {
      throw new Error('Máy chủ không trả về access token hợp lệ.');
    }

    // Lưu ngay token để các request tiếp theo có header Authorization
    localStorage.setItem('access_token', token);

    const user = raw?.user || (await resolveUserFromToken(token, data.email));

    return {
      access_token: token,
      user,
    };
  },

  /**
   * Hoàn tất đăng nhập từ OAuth callback (Google)
   */
  completeOAuthLogin: async (token: string): Promise<AuthResponse> => {
    if (!token || token === 'undefined' || token === 'null') {
      throw new Error('Token đăng nhập Google không hợp lệ.');
    }

    localStorage.setItem('access_token', token);
    const user = await resolveUserFromToken(token);

    return {
      access_token: token,
      user,
    };
  },

  /**
   * Đường dẫn khởi tạo đăng nhập Google OAuth trên backend
   */
  getGoogleLoginUrl: (): string => {
    const baseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1').replace(/\/+$/, '');
    return `${baseUrl}/auth/google`;
  },

  /**
   * Đăng ký tài khoản mới
   */
  register: async (data: RegisterDto): Promise<User> => {
    const raw = (await apiClient.post('/auth/register', data)) as RawRegisterResponse;

    const token = raw?.accessToken || raw?.access_token || raw?.token;
    if (token) {
      localStorage.setItem('access_token', token);
    }

    if (raw?.user) {
      return raw.user;
    }

    return raw as unknown as User;
  },
};

export default authApi;
