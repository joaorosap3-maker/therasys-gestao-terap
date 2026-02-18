
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { SECTORS as INITIAL_SECTORS } from '../constants';
import { Sector } from '../types';

const SectorSettingsPage: React.FC = () => {
  const [sectors, setSectors] = useState<Sector[]>(INITIAL_SECTORS);
  const [searchTerm, setSearchTerm] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [newSectorName, setNewSectorName] = useState('');
  const [newSectorAcronym, setNewSectorAcronym] = useState('');
  const [newSectorIcon, setNewSectorIcon] = useState('domain');
  const [parentId, setParentId] = useState<string | undefined>(undefined);

  const handleCreateSector = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSectorName || !newSectorAcronym) return;

    const newSector: Sector = {
      id: `s${Date.now()}`,
      name: newSectorName,
      acronym: newSectorAcronym,
      icon: newSectorIcon,
      parentId: parentId,
    };

    setSectors([...sectors, newSector]);
    setIsAdding(false);
    setNewSectorName('');
    setNewSectorAcronym('');
    setNewSectorIcon('domain');
    setParentId(undefined);
  };

  const handleAddSubSector = (pId: string) => {
    setParentId(pId);
    setIsAdding(true);
  };

  const handleEditSector = (id: string) => {
    const sector = sectors.find(s => s.id === id);
    if (!sector) return;

    const newName = window.prompt('Novo nome do setor:', sector.name);
    if (newName) {
      setSectors(sectors.map(s => s.id === id ? { ...s, name: newName } : s));
    }
  };

  const handleDeleteSector = (id: string) => {
    if (window.confirm('Tem certeza que deseja excluir este setor?')) {
      setSectors(sectors.filter(s => s.id !== id));
    }
  };

  const parentSectors = sectors.filter(s => !s.parentId);

  const filteredSectors = parentSectors.filter(s =>
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.acronym.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-6xl mx-auto p-8 space-y-8 animate-in fade-in duration-500">
      <div className="flex items-end justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-display font-bold tracking-tight dark:text-white">Gestão de Setores</h1>
          <nav className="flex text-sm text-primary font-medium gap-2 items-center opacity-70">
            <span>Configurações</span>
            <span className="material-symbols-outlined text-xs">chevron_right</span>
            <span>Estrutura & Hierarquia</span>
          </nav>
        </div>
        <div className="flex gap-3">
          <Link
            to="/settings/permissions"
            className="px-4 py-2 text-sm font-bold text-slate-500 hover:text-primary transition-colors flex items-center gap-2"
          >
            <span className="material-symbols-outlined text-lg">admin_panel_settings</span>
            Permissões
          </Link>
          <button
            onClick={() => setIsAdding(true)}
            className="flex items-center gap-2 bg-primary hover:bg-primary-dark text-white px-5 py-2.5 rounded-lg shadow-lg shadow-primary/20 transition-all text-sm font-bold"
          >
            <span className="material-symbols-outlined">domain_add</span>
            <span>Novo Setor</span>
          </button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex items-center gap-4 bg-white dark:bg-zinc-900 p-4 rounded-xl border border-primary/10 shadow-sm">
        <div className="flex-1 flex items-center bg-slate-50 dark:bg-zinc-800 rounded-lg px-3 py-2 border border-slate-200 dark:border-zinc-700">
          <span className="material-symbols-outlined text-slate-400 text-lg">search</span>
          <input
            type="text"
            placeholder="Filtrar por nome ou sigla..."
            className="bg-transparent border-none focus:ring-0 text-sm w-full placeholder:text-slate-400"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="h-6 w-[1px] bg-slate-200 dark:bg-zinc-700"></div>
        <button className="flex items-center gap-2 text-xs font-bold text-slate-500 hover:text-primary transition-colors uppercase">
          <span className="material-symbols-outlined text-sm">filter_list</span>
          <span>Filtros</span>
        </button>
      </div>

      {/* Sector List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredSectors.map(sector => (
          <div key={sector.id} className="bg-white dark:bg-zinc-900 border border-primary/10 rounded-2xl overflow-hidden shadow-sm group hover:border-primary/30 transition-all">
            <div className="p-5 border-b border-slate-50 dark:border-zinc-800 flex items-center justify-between bg-primary/[0.01]">
              <div className="flex items-center gap-3">
                <div className="size-10 bg-primary/10 text-primary rounded-xl flex items-center justify-center">
                  <span className="material-symbols-outlined">{sector.icon}</span>
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white leading-tight">{sector.name}</h3>
                  <span className="text-[10px] font-mono font-bold text-primary uppercase tracking-tighter">{sector.acronym}</span>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleEditSector(sector.id)}
                  className="p-2 text-slate-400 hover:text-primary transition-colors rounded-lg hover:bg-primary/5"
                >
                  <span className="material-symbols-outlined text-lg">edit</span>
                </button>
                <button
                  onClick={() => handleDeleteSector(sector.id)}
                  className="p-2 text-slate-400 hover:text-red-500 transition-colors rounded-lg hover:bg-red-50"
                >
                  <span className="material-symbols-outlined text-lg">delete</span>
                </button>
              </div>
            </div>

            <div className="p-5 space-y-3">
              <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <span className="material-symbols-outlined text-[14px]">account_tree</span>
                Sub-setores vinculados
              </h4>
              <div className="space-y-2">
                {sectors.filter(s => s.parentId === sector.id).map(sub => (
                  <div key={sub.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/50 border border-slate-100 dark:border-zinc-800 group/sub">
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-slate-300 text-sm">subdirectory_arrow_right</span>
                      <div>
                        <p className="text-sm font-semibold text-slate-700 dark:text-zinc-300">{sub.name}</p>
                        <p className="text-[9px] font-mono text-slate-400">{sub.acronym}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover/sub:opacity-100 transition-opacity">
                      <button
                        onClick={() => handleEditSector(sub.id)}
                        className="p-1 text-slate-400 hover:text-primary"
                        title="Editar Sub-setor"
                      >
                        <span className="material-symbols-outlined text-[16px]">edit</span>
                      </button>
                      <button
                        onClick={() => handleDeleteSector(sub.id)}
                        className="p-1 text-slate-400 hover:text-red-500"
                        title="Excluir Sub-setor"
                      >
                        <span className="material-symbols-outlined text-[16px]">delete</span>
                      </button>
                    </div>
                  </div>
                ))}
                <button
                  onClick={() => handleAddSubSector(sector.id)}
                  className="w-full py-2 border border-dashed border-slate-200 dark:border-zinc-800 rounded-xl text-[11px] font-bold text-slate-400 hover:border-primary hover:text-primary transition-all flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined text-sm">add</span>
                  Adicionar Sub-setor
                </button>
              </div>
            </div>
          </div>
        ))}

        {/* Placeholder for empty state */}
        {filteredSectors.length === 0 && (
          <div className="col-span-full py-20 flex flex-col items-center justify-center text-slate-400 bg-white dark:bg-zinc-900 border border-dashed border-slate-200 dark:border-zinc-800 rounded-3xl">
            <span className="material-symbols-outlined text-5xl mb-4 opacity-20">search_off</span>
            <p className="font-display font-medium">Nenhum setor encontrado para "{searchTerm}"</p>
          </div>
        )}
      </div>

      {/* Modal Overlay (Simplified Example) */}
      {isAdding && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-zinc-900 w-full max-w-md rounded-2xl shadow-2xl border border-primary/10 overflow-hidden">
            <div className="p-6 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between">
              <h2 className="text-xl font-display font-bold text-slate-900 dark:text-white">Novo Setor</h2>
              <button onClick={() => setIsAdding(false)} className="text-slate-400 hover:text-primary transition-colors">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form className="p-6 space-y-4" onSubmit={handleCreateSector}>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Nome do Setor</label>
                <input
                  type="text"
                  className="w-full rounded-xl border-slate-200 dark:border-zinc-800 dark:bg-zinc-800 text-sm focus:ring-primary focus:border-primary"
                  placeholder="Ex: Recursos Humanos"
                  required
                  value={newSectorName}
                  onChange={(e) => setNewSectorName(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Sigla (Acronym)</label>
                  <input
                    type="text"
                    className="w-full rounded-xl border-slate-200 dark:border-zinc-800 dark:bg-zinc-800 text-sm focus:ring-primary focus:border-primary"
                    placeholder="Ex: RH"
                    required
                    value={newSectorAcronym}
                    onChange={(e) => setNewSectorAcronym(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-500 uppercase">Ícone</label>
                  <select
                    className="w-full rounded-xl border-slate-200 dark:border-zinc-800 dark:bg-zinc-800 text-sm focus:ring-primary focus:border-primary"
                    value={newSectorIcon}
                    onChange={(e) => setNewSectorIcon(e.target.value)}
                  >
                    <option value="domain">Prédio/Sede</option>
                    <option value="groups">Equipe/Departamento</option>
                    <option value="work">Administrativo</option>
                    <option value="support_agent">Atendimento</option>
                    <option value="settings">Operacional</option>
                  </select>
                </div>
              </div>
              <div className="pt-4 flex gap-3">
                <button type="button" onClick={() => setIsAdding(false)} className="flex-1 py-3 text-sm font-bold text-slate-500 hover:bg-slate-50 dark:hover:bg-zinc-800 rounded-xl transition-all">Cancelar</button>
                <button type="submit" className="flex-1 py-3 text-sm font-bold bg-primary text-white rounded-xl shadow-lg shadow-primary/20 hover:bg-primary-dark transition-all">Criar Setor</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SectorSettingsPage;
