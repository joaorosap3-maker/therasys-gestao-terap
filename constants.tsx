
import { POPStatus, POP, Sector } from './types';

export const SECTORS: Sector[] = [
  { id: '1', name: 'Administrativo', acronym: 'ADM', icon: 'folder' },
  { id: '1.1', name: 'Recursos Humanos', acronym: 'RH', parentId: '1', icon: 'subdirectory_arrow_right' },
  { id: '1.2', name: 'Financeiro', acronym: 'FIN', parentId: '1', icon: 'subdirectory_arrow_right' },
  { id: '2', name: 'Operacional', acronym: 'OPS', icon: 'folder' },
  { id: '2.1', name: 'Logística', acronym: 'LOG', parentId: '2', icon: 'subdirectory_arrow_right' },
  { id: '3', name: 'Controle de Qualidade', acronym: 'QUAL', icon: 'folder' },
];

export const POPS: POP[] = [
  {
    id: 'p1',
    code: 'ADM-001',
    title: 'Protocolo de Admissão e Onboarding',
    version: '1.2',
    status: POPStatus.VIGENTE,
    sectorId: '1.1',
    lastUpdate: '12 Out 2023',
    content: 'Este procedimento estabelece as diretrizes para a admissão de novos colaboradores...'
  },
  {
    id: 'p2',
    code: 'ADM-002',
    title: 'Solicitação de Férias e Abono',
    version: '0.9',
    status: POPStatus.PENDENTE,
    sectorId: '1.1',
    lastUpdate: 'Há 2 horas',
    content: ''
  },
  {
    id: 'p3',
    code: 'FIN-2024-001',
    title: 'Protocolo de Fechamento de Caixa Diário',
    version: '2.3',
    status: POPStatus.VIGENTE,
    sectorId: '1.2',
    lastUpdate: '12 Out 2023',
    content: '## 1. Objetivo\n\nEste procedimento estabelece as diretrizes para o fechamento diário de caixa...'
  },
  {
    id: 'p4',
    code: 'OPS-LOG-05',
    title: 'Manuseio de Cargas Críticas',
    version: '1.0',
    status: POPStatus.PENDENTE,
    sectorId: '2.1',
    lastUpdate: 'Ontem',
    content: ''
  },
  {
    id: 'p5',
    code: 'QUAL-001',
    title: 'Inspeção de Materiais Recebidos',
    version: '1.0',
    status: POPStatus.VENCIDO,
    sectorId: '3',
    lastUpdate: 'Jan 2023',
    content: ''
  },
];

export const APP_IMAGES = {
  LOG_BG: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBNujtA_RssCee_1ExRQUVM3Xf0tpPRV7hFRfTfGUKNniJhizCnbxDEPyLYy5UKNg2sAsreXgTP3Ymn5EJC6Tn201iVct70I-f-RlO2L_BH0bnaesoBBnYw09FOU_9m4K10-k8UNq8F26VcTv8vHBN0jc999AdXKiC5zL4BhF3-xpvBrdjyE7GeFwPwPREtrg27Vu_BPFAdiichCMRhowFqGYY0i-WAU_mTvjcez5-cUzE1tKfwD9JRUy4T3GtCKgrlypdnqSlEdIU',
  AVATAR_ARTHUR: 'https://lh3.googleusercontent.com/aida-public/AB6AXuBdy2JGa6rKS5GkiepmepTkfhetVLPLn8t3iA2QqW9ekSZUS0pxQxPsbX5l4lvkUVW7GcTo9_Z6Cva0uUHbXfYYssOPcGwHrgLaH49FptjbA7yb-MLcy8BoHFg4zMfa9sdofOPOf9fToXxQ46OAOmVv0F1FEIo_8DFtirXUhfQ2ECEEV32o3r-T_fe6iTRWleyvglQMPuaH31mr5HTyoz4h5qpa-0UgbzVFkLfYv03G5-7ac34hWwUUwTUE2t9Tro5BRZANsE_mKIE',
  AVATAR_FEMALE: 'https://lh3.googleusercontent.com/aida-public/AB6AXuCW16tDUCrXoeB_gcp1Vlx6dNabWf-a6ot-aQocLVX1fdowcde79F_oMvENrqconJ5F5fFxR6UEyGCdTnW5gJyj5YDSqQYMECWy627jBQVQJtqKstuSWgxi6SO9RNooi1UADMWtB7ZWhJ8XW0VYF4i4EDZKKGhETfwmKNYY_-Z-O-JPzbTCEPZvbVLDusnhZ4SbogcX5s2QCss7yBJwE_xqhIh5NfTQmPW6c8dHNv1JJ7UUcx9H3cnpEw0nn78eVz8L__9VlQZ1vIQ'
};
