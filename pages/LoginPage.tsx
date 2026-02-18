

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { APP_IMAGES } from '../constants';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { supabase } from '../services/supabaseClient';

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { signIn, signUp, supabaseUser, loading: authLoading } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [role, setRole] = useState('leitor');
  const [defaultCompanyId, setDefaultCompanyId] = useState<string | null>(null);

  // Fetch a default company to associate new users with
  React.useEffect(() => {
    const fetchDefaultCompany = async () => {
      const { data } = await supabase.from('companies').select('id').limit(1).single();
      if (data) setDefaultCompanyId(data.id);
    };
    fetchDefaultCompany();
  }, []);

  // Auto-redirect if already logged in (even if profile is still loading)
  React.useEffect(() => {
    if (supabaseUser && !authLoading) {
      navigate('/overview');
    }
  }, [supabaseUser, authLoading, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (mode === 'login') {
        await signIn(email, password);
      } else {
        if (!fullName) throw new Error('Nome completo é obrigatório');
        await signUp(email, password, fullName, defaultCompanyId || undefined, role);
      }
      navigate('/overview');
    } catch (err: any) {
      setError(err.message || 'Erro no processamento. Verifique suas credenciais.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background-light dark:bg-background-dark transition-colors duration-300 relative">
      <div className="absolute top-8 right-8 z-50">
        <button
          onClick={toggleTheme}
          className="size-12 flex items-center justify-center rounded-2xl bg-white dark:bg-zinc-800 text-slate-800 dark:text-slate-300 shadow-xl border border-slate-100 dark:border-zinc-700 hover:scale-110 transition-all active:scale-95 group"
          title={theme === 'dark' ? 'Mudar para modo claro' : 'Mudar para modo escuro'}
        >
          <span className="material-symbols-outlined text-[28px] group-hover:rotate-12 transition-transform">
            {theme === 'dark' ? 'light_mode' : 'dark_mode'}
          </span>
        </button>
      </div>
      <div className="flex flex-col lg:flex-row w-full max-w-[1200px] bg-white dark:bg-[#1a110c] shadow-2xl rounded-xl overflow-hidden min-h-[700px]">
        {/* Left Side: Visual/Editorial */}
        <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-primary/10">
          <div
            className="absolute inset-0 bg-cover bg-center mix-blend-overlay opacity-60"
            style={{ backgroundImage: `url(${APP_IMAGES.LOG_BG})` }}
          ></div>
          <div className="relative z-10 p-16 flex flex-col justify-between h-full text-[#221610] dark:text-white">
            <div>
              <div className="flex items-center gap-2 mb-12">
                <div className="w-10 h-10 bg-primary rounded flex items-center justify-center text-white">
                  <span className="material-symbols-outlined">medical_services</span>
                </div>
                <span className="text-2xl font-display font-bold tracking-tight">TheraSys™</span>
              </div>
              <h1 className="text-6xl font-display font-bold leading-[1.1] mb-6 tracking-tighter">
                Ecossistema 360° | <br /> <span className="text-primary italic">Sua Operação.</span>
              </h1>
              <p className="text-lg opacity-80 max-w-lg leading-relaxed">
                Inteligência operacional, gestão financeira e controle administrativo em um ambiente unificado.
              </p>
            </div>
            <div className="flex items-center gap-4 text-sm font-medium border-t border-black/10 dark:border-white/10 pt-8">
              <span>© 2024 TheraSys™</span>
              <span className="w-1 h-1 rounded-full bg-primary"></span>
              <span>Gestão Inteligente 360°</span>
            </div>
          </div>
        </div>

        {/* Right Side: Form */}
        <div className="flex-1 flex flex-col justify-center px-8 py-12 md:px-16 lg:px-24">
          <div className="w-full max-w-sm mx-auto">
            <div className="mb-10 text-center lg:text-left">
              <h2 className="text-3xl font-display font-bold text-[#221610] dark:text-white mb-2 italic">
                {mode === 'login' ? 'Entrar no Portal' : 'Criar Nova Conta'}
              </h2>
              <p className="text-gray-500 dark:text-gray-400">
                {mode === 'login'
                  ? 'Gerencie ativos, conformidade e tesouraria em um ambiente seguro.'
                  : 'Crie seu perfil e comece a gerenciar sua operação agora mesmo.'}
              </p>
            </div>

            {error && (
              <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800 rounded-lg flex items-center gap-3 text-red-600 dark:text-red-400 text-xs font-bold leading-tight">
                <span className="material-symbols-outlined">error</span>
                {error}
              </div>
            )}

            <form className="space-y-6" onSubmit={handleSubmit}>
              {mode === 'signup' && (
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-[#221610] dark:text-gray-200 block">Nome Completo</label>
                  <input
                    className="w-full h-12 px-4 rounded border-gray-200 dark:border-gray-700 bg-transparent focus:ring-1 focus:ring-primary focus:border-primary transition-all dark:text-white"
                    placeholder="Seu nome"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>
              )}

              {mode === 'signup' && (
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-[#221610] dark:text-gray-200 block">Nível de Acesso (Cargo)</label>
                  <select
                    className="w-full h-12 px-4 rounded border-gray-200 dark:border-gray-700 bg-transparent focus:ring-1 focus:ring-primary focus:border-primary transition-all dark:text-white"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    required
                    disabled={loading}
                  >
                    <option value="leitor">LEITOR (Apenas Consulta)</option>
                    <option value="editor">EDITOR (Edição de Documentos)</option>
                    <option value="gestor">GESTOR (Gerenciamento de Equipe)</option>
                    <option value="admin">ADMINISTRADOR (Acesso Total)</option>
                  </select>
                </div>
              )}

              <div className="space-y-2">
                <label className="text-sm font-semibold text-[#221610] dark:text-gray-200 block">E-mail</label>
                <input
                  className="w-full h-12 px-4 rounded border-gray-200 dark:border-gray-700 bg-transparent focus:ring-1 focus:ring-primary focus:border-primary transition-all dark:text-white"
                  placeholder="exemplo@empresa.com"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={loading}
                />
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-sm font-semibold text-[#221610] dark:text-gray-200 block">Senha</label>
                  {mode === 'login' && (
                    <a className="text-xs font-medium text-primary hover:underline" href="#">Esqueceu a senha?</a>
                  )}
                </div>
                <div className="relative">
                  <input
                    className="w-full h-12 px-4 rounded border-gray-200 dark:border-gray-700 bg-transparent focus:ring-1 focus:ring-primary focus:border-primary transition-all dark:text-white pr-10"
                    placeholder="••••••••"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    disabled={loading}
                  />
                </div>
              </div>

              {mode === 'login' && (
                <div className="flex items-center gap-3 py-2">
                  <input className="w-4 h-4 rounded border-gray-300 text-primary focus:ring-primary" id="remember" type="checkbox" />
                  <label className="text-sm text-gray-600 dark:text-gray-400" htmlFor="remember">Lembrar neste dispositivo</label>
                </div>
              )}

              <button
                className="w-full bg-primary hover:bg-primary/90 text-white font-bold h-12 rounded shadow-lg shadow-primary/20 transition-all flex items-center justify-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed"
                type="submit"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="animate-spin material-symbols-outlined text-[18px]">sync</span>
                    <span>{mode === 'login' ? 'Autenticando...' : 'Criando Conta...'}</span>
                  </>
                ) : (
                  <>
                    <span>{mode === 'login' ? 'Entrar no Sistema' : 'Cadastrar agora'}</span>
                    <span className="material-symbols-outlined text-[18px] group-hover:translate-x-1 transition-transform">arrow_forward</span>
                  </>
                )}
              </button>
            </form>

            <div className="mt-12 text-center">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {mode === 'login' ? (
                  <>Não possui uma conta? <button onClick={() => setMode('signup')} className="text-primary font-bold hover:underline">Criar Conta</button></>
                ) : (
                  <>Já possui uma conta? <button onClick={() => setMode('login')} className="text-primary font-bold hover:underline">Fazer Login</button></>
                )}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
