import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useCompany } from '../../contexts/CompanyContext';

interface MenuItem {
    id: string;
    label: string;
    icon: string;
    path: string;
    badge?: string;
    submenu?: MenuItem[];
    moduleName?: string;
}

interface Nucleo {
    id: string;
    label: string;
    items: MenuItem[];
}

const NUCLEOS: Nucleo[] = [
    {
        id: 'terapeutico',
        label: 'Núcleo Terapêutico',
        items: [
            {
                id: 'theraflux-gestao',
                label: 'Escalas (Flux)',
                icon: 'auto_awesome_motion',
                path: '/theraflux',
                moduleName: 'TheraFlux™',
                submenu: [
                    { id: 'flux-schedule', label: 'Escala Diária', icon: 'calendar_view_day', path: '/theraflux' },
                    { id: 'flux-weekly', label: 'Escala Semanal', icon: 'calendar_view_week', path: '/theraflux/weekly' },
                    { id: 'flux-residents', label: 'Residentes', icon: 'group', path: '/theraflux/residents' },
                    { id: 'flux-tasks', label: 'Tarefas', icon: 'fact_check', path: '/theraflux/tasks' },
                ]
            },
            {
                id: 'pops-gestao',
                label: 'Gestão de POPs',
                icon: 'description',
                path: '/dashboard',
                moduleName: 'Gestão de POPs',
                submenu: [
                    { id: 'pops-explorer', label: 'Biblioteca de POPs', icon: 'account_tree', path: '/dashboard' },
                    { id: 'audit', label: 'Auditoria', icon: 'history_edu', path: '/audit', moduleName: 'Auditoria' },
                    { id: 'sectors', label: 'Setores', icon: 'domain', path: '/settings/sectors' },
                ]
            }
        ]
    },
    {
        id: 'operacional',
        label: 'Núcleo Operacional',
        items: [
            {
                id: 'therastock-gestao',
                label: 'TheraStock™',
                icon: 'inventory_2',
                path: '/therastock',
                moduleName: 'TheraStock™',
                submenu: [
                    { id: 'stock-items', label: 'Estoque', icon: 'inventory_2', path: '/therastock' },
                    { id: 'stock-loans', label: 'Empréstimos', icon: 'handshake', path: '/therastock/loans' },
                    { id: 'stock-assets', label: 'Patrimônio', icon: 'location_on', path: '/therastock/assets' },
                ]
            },
            {
                id: 'theralav-gestao',
                label: 'TheraLav™',
                icon: 'checkroom',
                path: '/theralav',
                moduleName: 'TheraLav™',
                submenu: [
                    { id: 'lav-dashboard', label: 'Painel', icon: 'dashboard', path: '/theralav' },
                    { id: 'lav-residents', label: 'Enxovais', icon: 'person', path: '/theralav/residents' },
                    { id: 'lav-movements', label: 'Histórico', icon: 'history', path: '/theralav/movements' },
                ]
            }
        ]
    },
    {
        id: 'administrativo',
        label: 'Núcleo Administrativo',
        items: [
            {
                id: 'therasafe-gestao',
                label: 'Cofre Digital',
                icon: 'vpn_key',
                path: '/therasafe',
                moduleName: 'TheraSafe™',
                submenu: [
                    { id: 'safe-items', label: 'Itens Guardados', icon: 'inventory', path: '/therasafe' },
                    { id: 'safe-movements', label: 'Movimentações', icon: 'swap_horiz', path: '/therasafe/movements' },
                    { id: 'safe-locations', label: 'Locais Físicos', icon: 'meeting_room', path: '/therasafe/locations' },
                ]
            },
            {
                id: 'marketplace-gestao',
                label: 'Mercadinho',
                icon: 'shopping_cart',
                path: '/marketplace',
                submenu: [
                    { id: 'shop', label: 'Comprar', icon: 'storefront', path: '/marketplace' },
                    { id: 'inventory', label: 'Estoque', icon: 'inventory_2', path: '/marketplace/inventory' },
                    { id: 'finance', label: 'Extrato Financeiro', icon: 'account_balance_wallet', path: '/marketplace/statement' },
                ]
            }
        ]
    },
    {
        id: 'saas',
        label: 'Núcleo SaaS',
        items: [
            {
                id: 'settings',
                label: 'Configurações',
                icon: 'settings',
                path: '/settings/permissions',
                submenu: [
                    { id: 'permissions', label: 'Permissões', icon: 'shield_lock', path: '/settings/permissions' },
                    { id: 'knowledge', label: 'Base de IA', icon: 'psychology', path: '/settings/knowledge' },
                ]
            },
            {
                id: 'saas-companies',
                label: 'Empresas',
                icon: 'apartment',
                path: '/admin/companies'
            }
        ]
    }
];

const Sidebar: React.FC = () => {
    const location = useLocation();
    const { signOut, user } = useAuth();
    const { selectedCompany, companies, setSelectedCompany, loading: companyLoading } = useCompany();
    const [isCompanyMenuOpen, setIsCompanyMenuOpen] = useState(false);
    const [expandedMenus, setExpandedMenus] = useState<string[]>(['pops-gestao', 'marketplace-gestao', 'therasafe-gestao', 'theraflux-gestao', 'therastock-gestao', 'theralav-gestao']);

    const isActive = (path: string) => location.pathname === path;
    const isMenuActive = (item: MenuItem): boolean => {
        if (isActive(item.path)) return true;
        if (item.submenu) {
            return item.submenu.some(sub => isActive(sub.path));
        }
        return false;
    };

    const toggleSubmenu = (menuId: string) => {
        setExpandedMenus(prev =>
            prev.includes(menuId)
                ? prev.filter(id => id !== menuId)
                : [...prev, menuId]
        );
    };

    const getPlanColor = (plan: string) => {
        switch (plan) {
            case 'Essencial': return 'bg-emerald-100 text-emerald-600 border-emerald-200';
            case 'Profissional': return 'bg-blue-100 text-blue-600 border-blue-200';
            case 'Institucional': return 'bg-purple-100 text-purple-600 border-purple-200';
            default: return 'bg-slate-100 text-slate-600 border-slate-200';
        }
    };

    const isModuleAllowed = (moduleName?: string) => {
        if (!moduleName) return true;
        const allowedModules = selectedCompany?.subscription?.plano?.modulos || [];
        // If no subscription loaded yet, allow basic ones or keep hidden? 
        // Better to allow if no subscription info to avoid breaking UX for legacy companies
        if (!selectedCompany?.subscription) return true;
        return allowedModules.includes(moduleName);
    };

    const filterMenu = (nucleo: Nucleo) => {
        const filteredItems = nucleo.items.filter(item => {
            // Check if main item is allowed
            if (!isModuleAllowed(item.moduleName)) return false;

            // If it has submenu, we might want to filter individual submenu items
            // but for now, simple top-level module filtering is what was requested
            return true;
        });

        return { ...nucleo, items: filteredItems };
    };

    return (
        <div className="w-64 h-screen bg-white dark:bg-zinc-900 border-r border-slate-200 dark:border-zinc-800 flex flex-col shrink-0">
            {/* Company Selector */}
            <div className="p-4 border-b border-slate-200 dark:border-zinc-800">
                <div className="relative">
                    <button
                        onClick={() => setIsCompanyMenuOpen(!isCompanyMenuOpen)}
                        disabled={companyLoading || !selectedCompany}
                        className="w-full p-3 bg-slate-50 dark:bg-zinc-800 rounded-xl border border-slate-200 dark:border-zinc-700 hover:border-primary transition-all text-left group disabled:opacity-50"
                    >
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3 flex-1 min-w-0">
                                <div className="size-8 bg-primary/10 text-primary rounded-lg flex items-center justify-center shrink-0">
                                    <span className="material-symbols-outlined text-lg">business</span>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-xs font-bold text-slate-800 dark:text-zinc-200 truncate">
                                        {selectedCompany?.name || (companyLoading ? 'Carregando...' : 'Nenhuma Empresa')}
                                    </p>
                                    {selectedCompany && (
                                        <span className={`inline-block text-[9px] font-bold px-1.5 py-0.5 rounded border ${getPlanColor(selectedCompany.subscription?.plano?.nome || 'Manual')} mt-0.5`}>
                                            {selectedCompany.subscription?.plano?.nome || (selectedCompany.plan === 'IA_ASSISTIDA' ? 'IA Assistida' : 'Manual')}
                                        </span>
                                    )}
                                </div>
                            </div>
                            <span className={`material-symbols-outlined text-slate-400 transition-transform ${isCompanyMenuOpen ? 'rotate-180' : ''}`}>
                                expand_more
                            </span>
                        </div>
                    </button>

                    {isCompanyMenuOpen && companies.length > 0 && (
                        <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-xl z-50 max-h-64 overflow-auto">
                            {companies.map(company => (
                                <button
                                    key={company.id}
                                    onClick={() => {
                                        setSelectedCompany(company);
                                        setIsCompanyMenuOpen(false);
                                    }}
                                    className={`w-full p-3 text-left hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors flex items-center gap-3 ${selectedCompany?.id === company.id ? 'bg-primary/5' : ''
                                        }`}
                                >
                                    <div className="size-8 bg-primary/10 text-primary rounded-lg flex items-center justify-center shrink-0">
                                        <span className="material-symbols-outlined text-lg">business</span>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-xs font-bold text-slate-800 dark:text-zinc-200 truncate">{company.name}</p>
                                        <span className={`inline-block text-[9px] font-bold px-1.5 py-0.5 rounded border ${getPlanColor(company.subscription?.plano?.nome || 'Manual')} mt-0.5`}>
                                            {company.subscription?.plano?.nome || (company.plan === 'IA_ASSISTIDA' ? 'IA Assistida' : 'Manual')}
                                        </span>
                                    </div>
                                    {selectedCompany?.id === company.id && (
                                        <span className="material-symbols-outlined text-primary text-sm">check</span>
                                    )}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Navigation Menu */}
            <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-6">
                <div>
                    <Link
                        to="/overview"
                        className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-all ${isActive('/overview')
                            ? 'bg-primary/10 text-primary'
                            : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-50 dark:hover:bg-zinc-800 hover:text-primary'
                            }`}
                    >
                        <span className="material-symbols-outlined text-lg">grid_view</span>
                        <span>Painel Geral</span>
                    </Link>
                </div>

                {NUCLEOS.map(nucleo => {
                    const filteredNucleo = filterMenu(nucleo);
                    if (filteredNucleo.items.length === 0) return null;

                    return (
                        <div key={nucleo.id} className="space-y-2">
                            <div className="px-3 py-2 flex items-center justify-between">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{nucleo.label}</p>
                                <div className="h-px bg-slate-100 dark:bg-zinc-800 flex-1 ml-4"></div>
                            </div>
                            <div className="space-y-1">
                                {filteredNucleo.items.map(item => (
                                    <div key={item.id}>
                                        {item.submenu ? (
                                            <>
                                                <button
                                                    onClick={() => toggleSubmenu(item.id)}
                                                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-bold transition-all ${isMenuActive(item)
                                                        ? 'bg-primary/10 text-primary'
                                                        : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-50 dark:hover:bg-zinc-800 hover:text-primary'
                                                        }`}
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <span className="material-symbols-outlined text-lg">{item.icon}</span>
                                                        <span>{item.label}</span>
                                                    </div>
                                                    <span className={`material-symbols-outlined text-sm transition-transform ${expandedMenus.includes(item.id) ? 'rotate-180' : ''}`}>
                                                        expand_more
                                                    </span>
                                                </button>
                                                {expandedMenus.includes(item.id) && (
                                                    <div className="ml-6 mt-1 space-y-1 border-l-2 border-slate-100 dark:border-zinc-800 pl-2">
                                                        {item.submenu.map(subItem => {
                                                            if (!isModuleAllowed(subItem.moduleName)) return null;
                                                            return (
                                                                <Link
                                                                    key={subItem.id}
                                                                    to={subItem.path}
                                                                    className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all ${isActive(subItem.path)
                                                                        ? 'text-primary'
                                                                        : 'text-slate-500 dark:text-zinc-500 hover:text-primary'
                                                                        }`}
                                                                >
                                                                    <span className="material-symbols-outlined text-base">{subItem.icon}</span>
                                                                    <span>{subItem.label}</span>
                                                                </Link>
                                                            );
                                                        })}
                                                    </div>
                                                )}
                                            </>
                                        ) : (
                                            <Link
                                                to={item.path}
                                                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-bold transition-all ${isActive(item.path)
                                                    ? 'bg-primary/10 text-primary'
                                                    : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-50 dark:hover:bg-zinc-800 hover:text-primary'
                                                    }`}
                                            >
                                                <span className="material-symbols-outlined text-lg">{item.icon}</span>
                                                <span>{item.label}</span>
                                                {item.badge && (
                                                    <span className={`ml-auto text-[8px] font-black px-1.5 py-0.5 rounded-md ${item.badge === 'EM BREVE' ? 'bg-amber-100 text-amber-700' : 'bg-primary text-white'
                                                        }`}>{item.badge}</span>
                                                )}
                                            </Link>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    );
                })}
            </nav>

            {/* Footer */}
            <div className="p-4 border-t border-slate-200 dark:border-zinc-800 space-y-4">
                <div className="flex items-center gap-3 px-3 py-2 bg-slate-50 dark:bg-zinc-800/50 rounded-lg">
                    <div className="size-8 bg-primary/20 text-primary rounded-full flex items-center justify-center font-black text-xs uppercase">
                        {user?.full_name?.[0] || user?.email?.[0] || 'U'}
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-[10px] font-black text-slate-800 dark:text-zinc-200 truncate uppercase tracking-tighter">
                            {user?.full_name || user?.email?.split('@')[0] || 'Usuário'}
                        </p>
                        <p className="text-[8px] text-slate-400 font-bold uppercase tracking-widest leading-none mt-0.5">
                            {user?.role || 'Acesso Padrão'}
                        </p>
                    </div>
                    <button
                        onClick={() => signOut()}
                        className="text-slate-400 hover:text-red-500 transition-colors"
                        title="Sair"
                    >
                        <span className="material-symbols-outlined text-lg">logout</span>
                    </button>
                </div>

                <div className="flex items-center justify-between text-[10px] text-slate-400 px-1">
                    <span className="font-medium">TheraSys v3.0</span>
                    <span className="flex items-center gap-1">
                        <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                        Online
                    </span>
                </div>
            </div>
        </div>
    );
};

export default Sidebar;
