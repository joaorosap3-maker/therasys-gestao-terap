
import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { APP_IMAGES } from '../../constants';
import { supabase } from '../../services/supabaseClient';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';

const Navbar: React.FC = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const [balance, setBalance] = useState<number | null>(null);
    const [notifOpen, setNotifOpen] = useState(false);
    const [helpOpen, setHelpOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    const notifRef = useRef<HTMLDivElement>(null);
    const helpRef = useRef<HTMLDivElement>(null);

    const handleSearch = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            alert(`Buscando por: ${searchQuery}`);
            // Implement global search navigation here
        }
    };

    // Fetch balance
    useEffect(() => {
        if (user) {
            const fetchBalance = async () => {
                const { data } = await supabase
                    .from('profiles')
                    .select('balance')
                    .eq('id', user.id)
                    .single();
                if (data) setBalance(data.balance);
            };
            fetchBalance();

            // Subscribe to balance changes
            const channel = supabase
                .channel('balance_update')
                .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${user.id}` },
                    payload => {
                        setBalance(payload.new.balance);
                    })
                .subscribe();

            return () => {
                supabase.removeChannel(channel);
            };
        }
    }, [user]);

    // Handle click outside to close dropdowns
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (notifRef.current && !notifRef.current.contains(event.target as Node)) setNotifOpen(false);
            if (helpRef.current && !helpRef.current.contains(event.target as Node)) setHelpOpen(false);
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    return (
        <header className="h-16 border-b border-slate-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 sticky top-0 z-50 px-6 flex items-center justify-between shadow-sm shrink-0">
            <div className="flex items-center gap-6">
                {/* Search Bar */}
                <div className="hidden md:flex items-center bg-slate-50 dark:bg-zinc-800/50 rounded-lg px-4 h-10 w-96 border border-slate-200 dark:border-zinc-700 transition-all focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary">
                    <span className="material-symbols-outlined text-slate-400 text-lg">search</span>
                    <input
                        className="bg-transparent border-none focus:ring-0 text-sm w-full placeholder:text-slate-400 font-medium dark:text-white ml-2"
                        placeholder="Buscar no TheraSys..."
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={handleSearch}
                    />
                </div>
            </div>

            <div className="flex items-center gap-6">
                {/* Action Icons with Dropdowns */}
                <div className="flex items-center gap-2">
                    {/* Theme Toggle */}
                    <button
                        onClick={toggleTheme}
                        className="size-10 flex items-center justify-center rounded-xl text-slate-800 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-all group"
                        title={theme === 'dark' ? 'Mudar para modo claro' : 'Mudar para modo escuro'}
                    >
                        <span className="material-symbols-outlined text-[24px] group-hover:scale-110 transition-transform">
                            {theme === 'dark' ? 'light_mode' : 'dark_mode'}
                        </span>
                    </button>

                    {/* Notifications Dropdown */}
                    <div className="relative" ref={notifRef}>
                        <button
                            onClick={() => { setNotifOpen(!notifOpen); setHelpOpen(false); }}
                            className={`size-10 flex items-center justify-center rounded-xl transition-all relative ${notifOpen ? 'bg-primary/10 text-primary' : 'text-slate-800 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800'}`}
                        >
                            <span className="material-symbols-outlined text-[24px]">notifications</span>
                            <span className="absolute top-2 right-2 size-2 bg-red-500 rounded-full border-2 border-white dark:border-zinc-900 animate-pulse"></span>
                        </button>

                        {notifOpen && (
                            <div className="absolute right-0 mt-3 w-80 bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-slate-100 dark:border-zinc-800 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                                <div className="p-4 border-b border-slate-50 dark:border-zinc-800 flex justify-between items-center">
                                    <h4 className="font-bold text-sm dark:text-white">Notificações</h4>
                                    <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-bold uppercase">3 novas</span>
                                </div>
                                <div className="max-h-[300px] overflow-y-auto">
                                    {[
                                        { id: 1, title: 'Revisão Solicitada', text: 'POP ADM-002 aguarda aprovação.', time: 'há 2h', icon: 'history_edu' },
                                        { id: 2, title: 'Documento Expirado', text: 'QUAL-001 necessita atualização.', time: 'há 5h', icon: 'warning' },
                                        { id: 3, title: 'Acesso Concedido', text: 'Você agora é Revisor Técnico.', time: 'Ontem', icon: 'verified_user' }
                                    ].map(n => (
                                        <div key={n.id} className="p-4 hover:bg-slate-50 dark:hover:bg-zinc-800/50 cursor-pointer flex gap-4 transition-colors">
                                            <span className="material-symbols-outlined text-primary">{n.icon}</span>
                                            <div>
                                                <p className="text-xs font-bold dark:text-zinc-200">{n.title}</p>
                                                <p className="text-[11px] text-slate-500">{n.text}</p>
                                                <p className="text-[9px] text-slate-400 mt-1 uppercase font-bold">{n.time}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <button className="w-full py-3 bg-slate-50 dark:bg-zinc-800/50 text-[10px] font-bold text-slate-400 hover:text-primary transition-colors uppercase tracking-widest">
                                    Ver todas as atividades
                                </button>
                            </div>
                        )}
                    </div>

                    {/* Help/Alert Dropdown */}
                    <div className="relative" ref={helpRef}>
                        <button
                            onClick={() => { setHelpOpen(!helpOpen); setNotifOpen(false); }}
                            className={`size-10 flex items-center justify-center rounded-xl transition-all ${helpOpen ? 'bg-primary/10 text-primary' : 'text-slate-800 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-zinc-800'}`}
                        >
                            <span className="material-symbols-outlined filled text-[24px]">help</span>
                        </button>

                        {helpOpen && (
                            <div className="absolute right-0 mt-3 w-64 bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-slate-100 dark:border-zinc-800 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
                                <div className="p-5 space-y-4">
                                    <h4 className="font-bold text-sm dark:text-white">Central de Ajuda</h4>
                                    <div className="space-y-2">
                                        <button className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-primary/5 text-slate-600 dark:text-zinc-400 hover:text-primary transition-all text-xs font-bold">
                                            <span className="material-symbols-outlined text-lg">description</span>
                                            Documentação do Sistema
                                        </button>
                                        <button className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-primary/5 text-slate-600 dark:text-zinc-400 hover:text-primary transition-all text-xs font-bold">
                                            <span className="material-symbols-outlined text-lg">support_agent</span>
                                            Suporte TheraSys
                                        </button>
                                        <button className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-primary/5 text-slate-600 dark:text-zinc-400 hover:text-primary transition-all text-xs font-bold">
                                            <span className="material-symbols-outlined text-lg">tips_and_updates</span>
                                            O que há de novo?
                                        </button>
                                    </div>
                                </div>
                                <div className="bg-primary/5 p-4 m-2 rounded-xl">
                                    <p className="text-[10px] font-bold text-primary uppercase mb-1">Dica Rápida</p>
                                    <p className="text-[10px] text-slate-500 leading-tight">Pressione <kbd className="bg-white dark:bg-zinc-800 border dark:border-zinc-700 px-1 rounded shadow-sm text-primary">⌘+K</kbd> para buscar rapidamente em qualquer tela.</p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <div className="h-10 w-[1px] bg-slate-200 dark:bg-zinc-700"></div>

                {/* Balance Display */}
                {balance !== null && (
                    <div className="hidden lg:flex flex-col items-end px-4 py-1.5 bg-emerald-50 dark:bg-emerald-500/10 rounded-xl border border-emerald-100 dark:border-emerald-500/20">
                        <span className="text-[9px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-tighter">Seu Saldo</span>
                        <span className="text-sm font-black text-emerald-700 dark:text-emerald-300">R$ {balance.toFixed(2)}</span>
                    </div>
                )}

                {/* User Profile Section */}
                <div className="flex items-center gap-3">
                    <div className="text-right flex flex-col items-end">
                        <p className="text-sm font-bold text-slate-800 dark:text-white leading-tight">
                            {user?.full_name || 'Membro TheraSys'}
                        </p>
                        <button
                            onClick={() => {
                                supabase.auth.signOut();
                                navigate('/login');
                            }}
                            className="text-[11px] font-medium text-primary hover:underline leading-tight"
                        >
                            Sair do Sistema
                        </button>
                    </div>
                    <div
                        className="size-11 rounded-xl border-2 border-primary/20 bg-cover bg-center shadow-sm overflow-hidden"
                        style={{ backgroundImage: `url(${user?.avatar_url || APP_IMAGES.AVATAR_FEMALE})` }}
                    ></div>
                </div>
            </div>
        </header>
    );
};

export default Navbar;
