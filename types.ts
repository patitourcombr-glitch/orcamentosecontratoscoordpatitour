export type ProposalStatus = 'draft' | 'sent' | 'signed' | 'archived';

export interface Logistics {
  destination: string;
  travelDate: string;
  departureTime: string;
  returnTime: string;
}

export interface Financial {
  studentCount: string;
  pricePerStudent: string;
  paymentMethods: string; // e.g., "Pix e Boleto Bancário"
  installments: string[];
  paymentLink: string;
  paymentPolicy: string;
}

export interface BankingDetails {
  recipientName: string;
  pixKey: string;
  bank: string;
  accountType: string;
  agency: string;
  accountNumber: string;
  emailReceipt: string;
}

export interface ProposalData {
  id?: string; // ID único para salvar/editar
  // Info Básica
  proposalNumber: string;
  validityDate: string;
  schoolName: string;
  clientName: string; // Contato
  coordinatorName: string; // Responsável pela assinatura
  grade: string; // Ano/Série

  // Logística
  logistics: Logistics;

  // Financeiro
  financial: Financial;

  // Seção de Investimento e Repasse (Cláusula 7 do Contrato)
  showInvestmentSection: boolean;
  investmentValuePerStudent: string;
  schoolTransferValue: string;
  installmentMonths: string;
  bankingDetails: BankingDetails;

  // Textos Longos e Descrições
  activitiesDescription: string;
  foodDescription: string;
  routeObservations: string;

  // Blocos de Texto Editáveis (Regras e Cancelamento)
  cancellationTerms: string;
  documentationReq: string;
  interestResearch: string;
  pcdPolicy: string;
  generalRules: string;
  capacityNotes: string;

  // Checklists
  includedItems: string[];

  // Assinatura e Metadados
  signatureBase64: string | null;
  clientConfirmedAt?: string;
  updatedAt?: string;
}

export interface RouteTemplate {
  id: string;
  name: string;
  destination: string;
  departureTime: string;
  returnTime: string;
  pricePerStudent: string;
  paymentMethods: string;
  activitiesDescription: string;
  foodDescription: string;
  routeObservations: string;
  includedItems: string[];
}

export interface AdminDefaults {
  // Padrões de Informações Básicas
  defaultValidityDays: number;
  defaultDestination: string;
  defaultDepartureTime: string;
  defaultReturnTime: string;

  // Padrões de Orçamento & Pagamento
  defaultPricePerStudent: string;
  defaultPaymentMethods: string;
  defaultPaymentLink: string;
  defaultPaymentPolicy: string;

  // Padrões de Investimento & Repasse (Cláusula 7)
  defaultShowInvestmentSection: boolean;
  defaultInvestmentValuePerStudent: string;
  defaultSchoolTransferValue: string;
  defaultInstallmentMonths: string;

  // Padrões de Detalhes do Roteiro
  defaultActivitiesDescription: string;
  defaultFoodDescription: string;
  defaultRouteObservations: string;

  // Checklist Padrão
  defaultIncludedItems: string[];

  // Boxes de Regras e Cancelamento
  defaultCancellationTerms: string;
  defaultDocumentationReq: string;
  defaultInterestResearch: string;
  defaultPcdPolicy: string;
  defaultGeneralRules: string;
  defaultCapacityNotes: string;

  // Contatos da Empresa (Contrato / Envio)
  companyPhone: string;
  companyEmail: string;

  // Modelos de Roteiros / Destinos
  routeTemplates: RouteTemplate[];

  updatedAt?: string;
}

// Para o html2pdf
declare global {
  interface Window {
    html2pdf: any;
  }
}
