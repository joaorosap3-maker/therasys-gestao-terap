
export enum POPStatus {
  VIGENTE = 'VIGENTE',
  RASCUNHO = 'RASCUNHO',
  VENCIDO = 'VENCIDO',
  PENDENTE = 'PENDENTE'
}

export type IndustryType = 'ESCOLA' | 'HOSPITAL' | 'CLINICA' | 'CLINICA_VETERINARIA' | 'CT' | 'OUTROS';

export type PlanType = 'Essencial' | 'Profissional' | 'Institucional';

export interface Plan {
  id: string;
  nome: string;
  limite_residentes: number;
  limite_usuarios: number;
  preco_mensal: number;
  preco_anual: number;
  ativo: boolean;
  modulos?: string[];
}

export interface Subscription {
  id: string;
  empresa_id: string;
  plano_id: string;
  status: 'ativa' | 'trial' | 'cancelada' | 'inadimplente';
  data_inicio: string;
  data_fim?: string;
  renovacao_automatica: boolean;
  stripe_subscription_id?: string;
  plano?: Plan;
}

export interface POP {
  id: string;
  code: string;
  title: string;
  version: number;
  status: POPStatus;
  sector_id: string;
  company_id: string;
  author_id: string;
  created_at: string;
  updated_at: string;
  content?: any;
}

export interface Company {
  id: string;
  name: string;
  industry: IndustryType;
  plan: string; // Legacy
  mission?: string;
  vision?: string;
  values?: string;
  logo?: string;
  active: boolean;
  created_at: string;
  updated_at: string;
  current_subscription_id?: string;
  subscription?: Subscription;
}

export interface Sector {
  id: string;
  name: string;
  prefix: string;
  company_id: string;
  created_at: string;
}

export interface User {
  id: string;
  full_name: string;
  role: string;
  avatar_url: string;
  company_id: string;
  balance: number;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  name: string;
  price: number;
  stock: number;
  company_id: string;
  image?: string;
  category: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  company_id: string;
  amount: number;
  type: 'CREDIT' | 'DEBIT';
  description: string;
  product_id?: string;
  created_at: string;
}
