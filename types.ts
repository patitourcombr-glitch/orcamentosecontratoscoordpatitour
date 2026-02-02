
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
  
  // Assinatura
  signatureBase64: string | null;
}

// Para o html2pdf
declare global {
  interface Window {
    html2pdf: any;
  }
}
