import { AdminDefaults, BankingDetails, ProposalData } from './types';

export const DEFAULT_INCLUDED_ITEMS = [
  "Desenvolvimento das atividades conforme cronograma",
  "Monitores especializados Patitour (2 por ônibus, com rádios comunicadores)",
  "Monitores com curso de Primeiros Socorros",
  "Kit de Primeiros socorros",
  "Seguro viagem",
  "Transporte (ônibus, 46 lugares, com ar condicionado)",
  "Cortesia para 2 professores por ônibus, e cuidadora (funcionaria da escola) em caso de alunos que requeiram acompanhamento (com laudo)",
  "Atividades no local de visita, com monitoria local",
  "Ingressos para as atrações",
  "Agendamento para visita monitorada"
];

export const TEXT_ROUTE_OBSERVATIONS = `* A última parcela precisa ser quitada com antecedência de 25 dias da data de realização do roteiro, que será definida considerando esse prazo.`;

export const TEXT_CANCELLATION = `Em caso de desistência do aluno antes de 20 dias da viagem = devolução de 95% (noventa e cinco por cento) do valor pago até o momento.
- A dedução dos 5% do valor pago refere-se as taxas administrativas cobradas pelo sistema que gera as cobranças.

Em caso de desistência do aluno entre 08 e 20 dias antes da viagem = devolução de 50% (cinquenta por cento) do valor pago, pois implicará no pagamento parcial dos serviços contratados. (exceto no caso de fornecedores ainda não pagos ou se houver a possibilidade de reembolso pelos fornecedores já pagos), no prazo máximo de até 15 (quinze) dias.

Em caso de desistência do aluno no prazo de 7 dias ou menos = não haverá devolução de valores, pois implicará no pagamento total dos serviços contratados, (exceto no caso de fornecedores ainda não pagos ou se houver a possibilidade de reembolso pelos fornecedores já pagos).
Caso a desistência seja em decorrência de problemas de saúde (comprovado com atestado médico vigente no dia da viagem), será realizada a devolução de 65% (sessenta e sessenta e cinco por cento) do valor pago , no prazo máximo de 15 dias.

O ATESTADO MÉDICO DEVERÁ SER ENVIADO PARA O E-MAIL INFORMADO, NO PRAZO MÁXIMO, DE 15 (QUINZE MINUTOS) APÓS O HORÁRIO DETERMINADO PARA A SAÍDA DO PASSEIO.

O pedido de cancelamento somente será considerado se formalizado por escrito (e-mail) para: financeiro@patitour.com.br

Caso a empresa não cumpra o serviço contratado = devolução de 100% do valor pago, no prazo máximo de até 15 dias.`;

export const TEXT_DOCUMENTATION = `Documentação necessária para o embarque: Autorização enviada pela escola, preenchida e assinada juntamente com uma cópia autentica do documento RG ou certidão de nascimento do aluno.`;

export const TEXT_RESEARCH = `A pesquisa de interesse com os pais é uma etapa obrigatória e fundamental, uma vez que realizamos com antecedência o fretamento dos transportes, e agendamentos de visitação com base nessas informações.
Não sendo possível alterar depois a configuração, principalmente de transporte, próxima a data da realização do estudo do meio.
Essa pesquisa deve ter a resposta de todos os responsáveis, uma vez que garante o posicionamento favorável ou não.
Após o prazo desse levantamento as vagas serão sujeitas a disponibilidade.

⚠️ Autorização, preenchimento de cadastros ou inclusão do nome na pesquisa de interesse, sem a efetivação do pagamento dentro dos prazos estabelecidos, NÃO garantem a vaga — somente o pagamento confirmado assegura a participação.`;

export const TEXT_PCD = `Política de Descontos e Benefícios para Pessoas com Deficiência (PCD):
A Agência informa que os valores praticados para excursões escolares já são reduzidos e exclusivos para grupos, visando possibilitar a participação do maior número de alunos.
Nos casos em que os atrativos visitados ofereçam benefícios legais (como gratuidade ou meia-entrada para Pessoas com Deficiência – PCD – e/ou seus acompanhentes), tais condições serão respeitadas e repassadas diretamente ao responsável no valor do ingresso.
Quando o atrativo não disponibilizar descontos específicos, prevalecerá a tarifa reduzida já aplicada ao grupo, não sendo possível conceder abatimentos adicionais por parte da Agência.`;

export const TEXT_GENERAL_RULES = `A agência NÃO assume responsabilidade por quaisquer objetos perdidos durante a viagem.
A autorização assinada deve ser enviada para o Colégio até a data estipulada em contrato juntamente com uma cópia autenticada do documento do aluno (RG, ou Certidão de Nascimento).
As imagens feitas durante a viagem serão utilizadas em redes sociais para registro das atividades, e não serão utilizadas para fins comerciais da agência, não fazendo o aluno jus a qualquer remuneração ou compensação pela utilização das imagens e da voz conforme aqui mencionado.
Autorização e preenchimento de cadastros, sem efetivação de pagamento dentro dos prazos estabelecidos não garantem vaga.
Em caso de alteração de roteiro e ou, data da viagem, por motivo de força maior (local fechar sem aviso prévio, por exemplo), será feita a devolução do valor integral caso o aluno desista de ir, porém será necessário que o aluno entre em contato com a agência até 24h após a notificação da alteração do roteiro. Caso não seja realizado o contato com a agência no prazo estabelecido, será entendido que o mesmo concorda com alteração da data.
É de responsabilidade da escola disciplina e acompanhamento dos alunos e equipe de professores suficiente.
Mínimo de 35 alunos por ônibus. Abaixo disso, a viagem poderá ser realizada em van, desde que haja número mínimo que viabilize o transporte.
Não é permitido bebida alcoólica, ou energética.
O uso do uniforme é obrigatório no dia da viagem.
Obrigatória realização da pesquisa de interesse antes do início dos pagamentos (a pesquisa deve ser feita após a aprovação do orçamento e deve ser entregue o resultado para a Patitour em até 7 dias).
Tolerância no embarque: 15 minutos após o horário marcado.`;

export const TEXT_CAPACITY = `É necessário ter pelo menos 35 alunos para a realização do roteiro. Capacidade máxima de 40 alunos por ônibus.`;

export const DEFAULT_PAYMENT_POLICY = "O compromisso com a vaga se confirma com o pagamento da primeira parcela até o vencimento. Após esse prazo, a vaga fica sujeita à disponibilidade.";

export const DEFAULT_COMPANY_PHONE = "5519997474575";
export const DEFAULT_COMPANY_EMAIL = "patitour.com.br@gmail.com";

export const getEmptyBankingDetails = (): BankingDetails => ({
  recipientName: '',
  pixKey: '',
  bank: '',
  accountType: 'Corrente',
  agency: '',
  accountNumber: '',
  emailReceipt: '',
});

export const getFactoryAdminDefaults = (): AdminDefaults => ({
  defaultValidityDays: 7,
  defaultDestination: '',
  defaultDepartureTime: '07:00',
  defaultReturnTime: '17:00',
  defaultPricePerStudent: '',
  defaultPaymentMethods: 'Pix e Boleto Bancário',
  defaultPaymentLink: '',
  defaultPaymentPolicy: DEFAULT_PAYMENT_POLICY,
  defaultShowInvestmentSection: true,
  defaultInvestmentValuePerStudent: '',
  defaultSchoolTransferValue: '',
  defaultInstallmentMonths: '',
  defaultActivitiesDescription: '',
  defaultFoodDescription: '',
  defaultRouteObservations: TEXT_ROUTE_OBSERVATIONS,
  defaultIncludedItems: [...DEFAULT_INCLUDED_ITEMS],
  defaultCancellationTerms: TEXT_CANCELLATION,
  defaultDocumentationReq: TEXT_DOCUMENTATION,
  defaultInterestResearch: TEXT_RESEARCH,
  defaultPcdPolicy: TEXT_PCD,
  defaultGeneralRules: TEXT_GENERAL_RULES,
  defaultCapacityNotes: TEXT_CAPACITY,
  companyPhone: DEFAULT_COMPANY_PHONE,
  companyEmail: DEFAULT_COMPANY_EMAIL,
  routeTemplates: [],
});

export const computeValidityDate = (days = 7): string => {
  const safeDays = Number.isFinite(days) && days > 0 ? days : 7;
  return new Date(Date.now() + safeDays * 24 * 60 * 60 * 1000).toLocaleDateString('pt-BR');
};

export const getInitialProposalData = (defaults?: AdminDefaults): ProposalData => {
  const d = defaults || getFactoryAdminDefaults();
  return {
    id: undefined,
    proposalNumber: 'Aguardando...',
    validityDate: computeValidityDate(d.defaultValidityDays),
    schoolName: '',
    clientName: '',
    coordinatorName: '',
    grade: '',
    logistics: {
      destination: d.defaultDestination || '',
      travelDate: '',
      departureTime: d.defaultDepartureTime || '07:00',
      returnTime: d.defaultReturnTime || '17:00',
    },
    financial: {
      studentCount: '',
      pricePerStudent: d.defaultPricePerStudent || '',
      paymentMethods: d.defaultPaymentMethods || 'Pix e Boleto Bancário',
      installments: [],
      paymentLink: d.defaultPaymentLink || '',
      paymentPolicy: d.defaultPaymentPolicy || DEFAULT_PAYMENT_POLICY,
    },
    showInvestmentSection: d.defaultShowInvestmentSection ?? true,
    investmentValuePerStudent: d.defaultInvestmentValuePerStudent || '',
    schoolTransferValue: d.defaultSchoolTransferValue || '',
    installmentMonths: d.defaultInstallmentMonths || '',
    bankingDetails: getEmptyBankingDetails(),
    activitiesDescription: d.defaultActivitiesDescription || '',
    foodDescription: d.defaultFoodDescription || '',
    routeObservations: d.defaultRouteObservations || TEXT_ROUTE_OBSERVATIONS,
    cancellationTerms: d.defaultCancellationTerms || TEXT_CANCELLATION,
    documentationReq: d.defaultDocumentationReq || TEXT_DOCUMENTATION,
    interestResearch: d.defaultInterestResearch || TEXT_RESEARCH,
    pcdPolicy: d.defaultPcdPolicy || TEXT_PCD,
    generalRules: d.defaultGeneralRules || TEXT_GENERAL_RULES,
    capacityNotes: d.defaultCapacityNotes || TEXT_CAPACITY,
    includedItems: [...(d.defaultIncludedItems || DEFAULT_INCLUDED_ITEMS)],
    signatureBase64: null,
  };
};
