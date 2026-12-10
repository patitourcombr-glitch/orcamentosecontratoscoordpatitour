
import React, { useState } from 'react';
import { Lock, Loader2, AlertCircle } from 'lucide-react';

interface LoginProps {
  onLoginSuccess: () => void;
  subtitle?: string;
}

export const Login: React.FC<LoginProps> = ({ onLoginSuccess, subtitle = 'Acesso Restrito' }) => {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    // Simulação de delay para feedback visual
    setTimeout(() => {
      if (password === '1306') {
        // Salva no sessionStorage para manter logado durante a sessão
        sessionStorage.setItem('patitour_authenticated', 'true');
        onLoginSuccess();
      } else {
        setError('Senha incorreta. Tente novamente.');
      }
      setLoading(false);
    }, 600);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4 font-sans">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-10 border border-gray-100 animate-in fade-in zoom-in duration-500">
        <div className="text-center mb-8">
          <img
            src="/logo-patitour-verde.png"
            alt="Patitour - Turismo Pedagógico e Experiências"
            className="w-28 h-28 object-contain mx-auto mb-3"
            referrerPolicy="no-referrer"
          />
          <p className="text-gray-400 text-[10px] uppercase tracking-[0.3em] font-bold flex items-center justify-center gap-1.5">
            <Lock size={12} className="text-patitour" /> {subtitle}
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-[10px] font-bold text-gray-500 uppercase mb-3 ml-1 tracking-widest text-center">
              Digite a Senha de Acesso
            </label>
            <div className="relative group">
              <input 
                type="password" 
                className="w-full px-6 py-5 bg-gray-50 border-2 border-gray-100 rounded-2xl outline-none focus:ring-4 focus:ring-patitour/5 focus:border-patitour transition-all text-center text-2xl font-bold tracking-[0.5em] placeholder:text-gray-200 placeholder:tracking-normal"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••"
                autoFocus
                required
              />
            </div>
          </div>

          {error && (
            <div className="flex items-center justify-center gap-2 text-red-600 bg-red-50 p-4 rounded-xl text-xs font-semibold border border-red-100 animate-in slide-in-from-top-2">
              <AlertCircle size={16} className="shrink-0" />
              {error}
            </div>
          )}

          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-patitour hover:bg-patitour-light text-white font-bold py-5 rounded-2xl shadow-xl shadow-patitour/20 transition-all active:scale-95 flex items-center justify-center gap-3 disabled:opacity-70 text-xs uppercase tracking-widest"
          >
            {loading ? (
              <Loader2 className="animate-spin" size={20} />
            ) : (
              'Entrar no Sistema'
            )}
          </button>
        </form>

        <div className="mt-12 pt-8 border-t border-gray-50 text-center">
          <p className="text-gray-400 text-[9px] uppercase tracking-widest">
            Patitour Turismo Pedagógico &copy; {new Date().getFullYear()}
          </p>
        </div>
      </div>
    </div>
  );
};
