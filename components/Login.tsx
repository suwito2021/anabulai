
import React, { useState } from 'react';
import { loginWithGoogle } from '../firebase';
import { ShieldCheck, Lock, ArrowRight } from 'lucide-react';

interface LoginProps {
  onLoginSuccess: (user: any) => void;
}

const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    setError('');
    try {
      const user = await loginWithGoogle();
      onLoginSuccess(user);
    } catch (err) {
      setError('Gagal masuk dengan Google. Pastikan popup tidak diblokir.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-gray-900 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden relative">
        {/* Decorative Header */}
        <div className="bg-blue-600 p-8 text-center relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full bg-blue-500 opacity-20 transform -skew-y-6 origin-top-left scale-150"></div>
          <div className="relative z-10 flex justify-center mb-4">
             <div className="p-3 bg-white rounded-full shadow-lg">
                <ShieldCheck size={32} className="text-blue-600" />
             </div>
          </div>
          <h1 className="text-2xl font-bold text-white relative z-10">SmartGraderAI</h1>
          <p className="text-blue-100 text-sm mt-1 relative z-10">Sistem Koreksi & Analisis Ujian Cerdas</p>
        </div>

        {/* Login Body */}
        <div className="p-8">
          <div className="text-center mb-8">
            <h2 className="text-gray-800 font-bold text-lg mb-2">Login / Daftar</h2>
            <p className="text-gray-500 text-sm">
              Silakan masuk menggunakan akun Google. Jika akun belum terdaftar, sistem akan otomatis membuatkan akun baru (Menunggu Persetujuan).
            </p>
          </div>

          {error && (
            <div className="mb-6 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700 text-sm">
              <span className="font-bold">Error:</span> {error}
            </div>
          )}

          <button
            onClick={handleLogin}
            disabled={loading}
            className="w-full flex items-center justify-center gap-3 bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold py-3 px-4 rounded-xl transition-all shadow-sm group hover:border-blue-300"
          >
            {loading ? (
               <div className="w-5 h-5 border-2 border-gray-300 border-t-blue-600 rounded-full animate-spin"></div>
            ) : (
               <>
                 <img src="https://www.svgrepo.com/show/475656/google-color.svg" className="w-5 h-5" alt="Google" />
                 <span>Lanjutkan dengan Google</span>
                 <ArrowRight size={16} className="text-gray-400 group-hover:text-blue-500 transition-colors ml-auto" />
               </>
            )}
          </button>
          
          <div className="mt-8 flex items-center justify-center gap-2 text-xs text-gray-400">
            <Lock size={12} />
            <span>Secure Access • Google Authentication</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
