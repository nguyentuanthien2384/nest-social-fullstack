import React, { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { authApi } from '../api/auth.api';
import { useAuthStore } from '../stores/auth.store';
import { toast } from '../stores/toast.store';
import Spinner from '../components/common/Spinner';

export const AuthCallbackPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { setAuth } = useAuthStore();
  const handledRef = useRef(false);

  useEffect(() => {
    if (handledRef.current) return;
    handledRef.current = true;

    const error = searchParams.get('error');
    const token = searchParams.get('token');

    if (error || !token) {
      toast.error(
        error || 'Không nhận được mã xác thực từ Google.',
        'Đăng nhập Google thất bại',
      );
      navigate('/login', { replace: true });
      return;
    }

    const finalize = async () => {
      try {
        const res = await authApi.completeOAuthLogin(token);
        setAuth(res.access_token, res.user);
        toast.success(
          `Chào mừng ${res.user?.name || 'bạn'} đã đăng nhập bằng Google!`,
          'Đăng nhập thành công',
        );
        navigate('/', { replace: true });
      } catch (err) {
        console.error('OAuth callback error:', err);
        toast.error(
          'Không thể hoàn tất đăng nhập bằng Google. Vui lòng thử lại.',
          'Đăng nhập thất bại',
        );
        navigate('/login', { replace: true });
      }
    };

    void finalize();
  }, [navigate, searchParams, setAuth]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
      <div className="bg-white border border-slate-200/90 shadow-sm rounded-3xl px-8 py-10 text-center max-w-sm w-full space-y-4">
        <div className="flex justify-center">
          <Spinner size="lg" />
        </div>
        <h2 className="text-lg font-bold text-slate-900">
          Đang hoàn tất đăng nhập...
        </h2>
        <p className="text-xs text-slate-500">
          Vui lòng đợi trong giây lát khi chúng tôi đồng bộ tài khoản Google của bạn.
        </p>
      </div>
    </div>
  );
};

export default AuthCallbackPage;

