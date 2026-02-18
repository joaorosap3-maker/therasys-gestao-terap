
import React, { useState } from 'react';
import { Link } from 'react-router-dom';

// Types
interface PermissionDef {
  id: string;
  name: string;
  description: string;
}

interface ModuleDef {
  id: string;
  name: string;
  permissions: PermissionDef[];
}

interface RoleDef {
  id: string;
  name: string;
  type: 'admin' | 'manager' | 'editor' | 'viewer';
  color: string;
}

// Mock Data Structure
const MODULES: ModuleDef[] = [
  {
    id: 'pop_management',
    name: 'MÓDULO DE GESTÃO DE POP',
    permissions: [
      { id: 'view_pop', name: 'Visualizar POP', description: 'Permite a leitura e consulta de Procedimentos Operacionais Padrão publicados.' },
      { id: 'create_pop', name: 'Criar POP', description: 'Permite a criação de novos Procedimentos Operacionais Padrão.' },
      { id: 'edit_pop', name: 'Editar POP', description: 'Habilita edição de conteúdos em rascunho ou revisões.' },
      { id: 'approve_pop', name: 'Aprovar POP', description: 'Permissão crítica para validação técnica de documentos.' },
      { id: 'reject_pop', name: 'Rejeitar POP', description: 'Invalidar revisões e retornar documentos para rascunho.' },
    ]
  },
  {
    id: 'system_attachments',
    name: 'MÓDULO DE SISTEMA & ANEXOS',
    permissions: [
      { id: 'manage_attachments', name: 'Gerenciar Anexos', description: 'Upload e exclusão de documentos e evidências complementares.' },
      { id: 'configure_sectors', name: 'Configurar Setores', description: 'Criação e edição de organogramas e departamentos.' },
      { id: 'view_logs', name: 'Visualizar Logs', description: 'Acesso ao histórico de auditoria e segurança.' },
    ]
  },
  {
    id: 'internal_marketplace',
    name: 'MÓDULO DE MERCADINHO & SALDOS',
    permissions: [
      { id: 'use_marketplace', name: 'Realizar Compras', description: 'Permite que o usuário realize compras e débitos no mercadinho.' },
      { id: 'view_statement', name: 'Consultar Extrato', description: 'Acesso ao próprio saldo e histórico de transações.' },
      { id: 'manage_inventory', name: 'Gerenciar Estoque', description: 'Cadastro de produtos, preços e entrada de mercadorias.' },
      { id: 'manage_balance', name: 'Gerenciar Créditos', description: 'Permissão para adicionar saldos e recargas aos usuários.' },
    ]
  }
];

const ROLES: RoleDef[] = [
  { id: 'admin', name: 'ADMINISTRADOR', type: 'admin', color: 'bg-orange-100 text-orange-700 border-orange-200' },
  { id: 'manager', name: 'GESTOR', type: 'manager', color: 'bg-slate-100 text-slate-600 border-slate-200' },
  { id: 'editor', name: 'EDITOR', type: 'editor', color: 'bg-slate-100 text-slate-600 border-slate-200' },
  { id: 'viewer', name: 'LEITOR', type: 'viewer', color: 'bg-slate-100 text-slate-600 border-slate-200' },
];

// Initial State (Mocking a matrix of RoleID -> PermissionID[])
const INITIAL_PERMISSIONS: Record<string, string[]> = {
  'admin': ['view_pop', 'create_pop', 'edit_pop', 'approve_pop', 'reject_pop', 'manage_attachments', 'configure_sectors', 'view_logs', 'use_marketplace', 'view_statement', 'manage_inventory', 'manage_balance'],
  'manager': ['view_pop', 'create_pop', 'edit_pop', 'approve_pop', 'reject_pop', 'manage_attachments', 'use_marketplace', 'view_statement', 'manage_inventory', 'manage_balance'],
  'editor': ['view_pop', 'create_pop', 'edit_pop', 'manage_attachments', 'use_marketplace', 'view_statement'],
  'viewer': ['view_pop', 'view_statement']
};

const PermissionSettingsPage: React.FC = () => {
  const [rolePermissions, setRolePermissions] = useState(INITIAL_PERMISSIONS);
  const [activeRole, setActiveRole] = useState<string>('admin'); // For the sidebar summary

  const togglePermission = (roleId: string, permId: string) => {
    setActiveRole(roleId);
    setRolePermissions(prev => {
      const currentPerms = prev[roleId] || [];
      const hasPerm = currentPerms.includes(permId);

      const newPerms = hasPerm
        ? currentPerms.filter(id => id !== permId)
        : [...currentPerms, permId];

      return { ...prev, [roleId]: newPerms };
    });
  };

  const getRoleStats = (roleId: string) => {
    const count = rolePermissions[roleId]?.length || 0;
    const total = MODULES.reduce((acc, mod) => acc + mod.permissions.length, 0);
    return { count, total };
  };

  return (
    <div className="max-w-[1600px] mx-auto p-8 space-y-8 animate-in fade-in duration-500">
      {/* Header */}
      <div className="space-y-4">
        <h1 className="text-4xl font-display font-bold tracking-tight text-[#221610] dark:text-white">Gestão de Permissões</h1>
        <p className="text-slate-500 dark:text-zinc-400 max-w-3xl text-sm leading-relaxed">
          Personalize o nível de acesso para cada perfil do sistema. As alterações afetarão todos os usuários vinculados ao papel modificado imediatamente após salvar.
        </p>

        <div className="flex items-center justify-between pt-2">
          <div className="flex gap-3">
            <button className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg text-sm font-bold text-slate-600 dark:text-zinc-300 hover:border-primary hover:text-primary transition-all shadow-sm">
              <span className="material-symbols-outlined text-lg">filter_list</span>
              Filtros Avançados
            </button>
            <button className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg text-sm font-bold text-slate-600 dark:text-zinc-300 hover:border-primary hover:text-primary transition-all shadow-sm">
              <span className="material-symbols-outlined text-lg">history</span>
              Histórico de Versões
            </button>
          </div>
          <div className="flex items-center gap-2">
            <span className="size-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-[10px] font-bold text-slate-400 uppercase italic tracking-wide">Sistema Online: Sincronização em tempo real ativada</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-8 items-start">
        {/* Permission Matrix */}
        <div className="col-span-1 xl:col-span-3 bg-white dark:bg-zinc-900 border border-primary/10 rounded-2xl shadow-sm overflow-hidden">
          {/* Matrix Header */}
          <div className="grid grid-cols-12 border-b border-primary/10 bg-slate-50/50 dark:bg-zinc-950/30">
            <div className="col-span-4 p-4 flex items-end">
              <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Ação / Permissão</span>
            </div>
            {ROLES.map(role => (
              <div key={role.id} className="col-span-2 p-4 flex flex-col items-center justify-center gap-1 border-l border-primary/5">
                <span className="text-[11px] font-black uppercase text-slate-700 dark:text-zinc-300 tracking-wider">
                  {role.name}
                </span>
                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${role.color} uppercase tracking-tighter`}>
                  {role.id === 'admin' ? 'Total' : role.id === 'manager' ? 'Gerencial' : role.id === 'editor' ? 'Escrita' : 'Consulta'}
                </span>
              </div>
            ))}
          </div>

          {/* Matrix Body */}
          <div className="divide-y divide-slate-100 dark:divide-zinc-800">
            {MODULES.map(module => (
              <React.Fragment key={module.id}>
                {/* Module Header Row */}
                <div className="bg-orange-50/50 dark:bg-orange-900/10 p-3 border-b border-orange-100 dark:border-orange-900/20">
                  <span className="text-[10px] font-black text-orange-600 dark:text-orange-400 uppercase tracking-widest pl-2">
                    {module.name}
                  </span>
                </div>

                {/* Permission Rows */}
                {module.permissions.map(perm => (
                  <div key={perm.id} className="grid grid-cols-12 hover:bg-slate-50 dark:hover:bg-zinc-800/30 transition-colors group">
                    {/* Permission Info */}
                    <div className="col-span-4 p-6 pr-8">
                      <h4 className="font-bold text-sm text-slate-800 dark:text-zinc-200 mb-1">{perm.name}</h4>
                      <p className="text-xs text-slate-500 leading-relaxed">{perm.description}</p>
                    </div>

                    {/* Checkboxes */}
                    {ROLES.map(role => {
                      const isChecked = rolePermissions[role.id]?.includes(perm.id);
                      const isAdmin = role.id === 'admin';

                      return (
                        <div key={`${role.id}-${perm.id}`} className="col-span-2 border-l border-slate-50 dark:border-zinc-800 flex items-center justify-center relative">
                          <button
                            onClick={() => !isAdmin && togglePermission(role.id, perm.id)}
                            disabled={isAdmin}
                            className={`p-2 rounded-lg transition-transform active:scale-95 flex items-center justify-center ${isAdmin ? 'cursor-not-allowed opacity-50' : 'hover:bg-primary/5 cursor-pointer'}`}
                          >
                            <div className={`size-6 rounded-md border-2 flex items-center justify-center transition-all duration-300 ${isChecked
                              ? 'bg-[#ea580c] border-[#ea580c] text-white'
                              : 'bg-white dark:bg-zinc-800 border-slate-200 dark:border-zinc-700 text-transparent hover:border-[#ea580c] dark:hover:border-[#ea580c]'
                              }`}>
                              <span className="material-symbols-outlined text-[16px] font-bold">{isChecked && 'check'}</span>
                            </div>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Right Sidebar */}
        <div className="col-span-1 space-y-6 lg:sticky lg:top-8 w-full">
          {/* Summary Card */}
          <div className="bg-orange-50 dark:bg-zinc-900 border border-orange-100 dark:border-orange-900/30 rounded-xl p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <div className="size-8 rounded-full bg-orange-100 dark:bg-orange-900/40 text-orange-600 flex items-center justify-center">
                <span className="material-symbols-outlined text-sm font-bold">info</span>
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Resumo do Papel</h3>
            </div>

            <div className="space-y-4">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Papel Editando</p>
                <p className="font-bold text-lg text-slate-800 dark:text-zinc-200 capitalize">
                  {ROLES.find(r => r.id === activeRole)?.name || 'Nenhum'}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Total de Permissões</p>
                <div className="flex items-end gap-1.5">
                  <span className="text-2xl font-black text-[#ea580c] leading-none">
                    {getRoleStats(activeRole).count}
                  </span>
                  <span className="text-xs font-bold text-slate-400 mb-0.5">
                    de {getRoleStats(activeRole).total} ativas
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Recent Changes Log */}
          <div className="space-y-6 pt-2">
            <h4 className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              <span className="material-symbols-outlined text-xs">schedule</span>
              Últimas Alterações
            </h4>
            <div className="space-y-6 border-l-2 border-slate-100 dark:border-zinc-800 ml-1.5 pl-6 relative">
              {[
                { role: 'Editor', action: 'Criar POP', time: 'Há 10 min por Admin', color: 'bg-orange-500' },
                { role: 'Gestor', action: 'Configurar Setores', time: 'Ontem às 14:30', color: 'bg-slate-300' },
                { role: 'Leitor', action: 'Visualizar Logs', time: '15 Jan, 2024', color: 'bg-slate-300' }
              ].map((log, i) => (
                <div key={i} className="relative">
                  <div className={`absolute -left-[31px] top-1.5 size-2.5 rounded-full border-2 border-white dark:border-zinc-950 ${log.color}`}></div>
                  <p className="text-xs font-bold text-slate-800 dark:text-zinc-300">
                    {log.role}: <span className="font-normal">{log.action}</span>
                  </p>
                  <p className="text-[10px] text-slate-400 mt-0.5">{log.time}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="h-px bg-slate-100 dark:bg-zinc-800 my-4"></div>

          {/* Actions */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-600 dark:text-zinc-400">Ações do Sistema</h4>
              <button className="text-slate-400 hover:text-primary transition-colors">
                <span className="material-symbols-outlined text-sm">settings</span>
              </button>
            </div>
            <div className="space-y-3">
              <Link
                to="/audit"
                className="text-xs font-bold text-slate-600 dark:text-zinc-300 hover:text-primary hover:underline flex items-center justify-between w-full group transition-colors"
              >
                Auditoria de POPs
                <span className="material-symbols-outlined text-sm text-slate-400 group-hover:text-primary transition-colors">history_edu</span>
              </Link>
              <button className="text-xs font-bold text-[#ea580c] hover:underline flex items-center justify-between w-full">
                Resetar Padrões
                <span className="material-symbols-outlined text-sm">restart_alt</span>
              </button>
            </div>
          </div>

          <div className="pt-4 sticky bottom-4">
            <button
              className="w-full py-4 bg-[#ea580c] hover:bg-[#c2410c] text-white rounded-xl shadow-xl shadow-orange-500/20 font-bold text-sm transition-all flex items-center justify-center gap-2"
              onClick={() => alert('Alterações salvas com sucesso!')}
            >
              <span className="material-symbols-outlined">check_circle</span>
              Salvar Alterações
            </button>
            <p className="text-[9px] text-center text-slate-300 mt-3 font-medium uppercase tracking-widest">
              Último salvamento: Hoje às 12:44
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PermissionSettingsPage;
