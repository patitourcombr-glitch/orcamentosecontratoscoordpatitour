import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import {
  computeValidityDate,
  getEmptyBankingDetails,
  getFactoryAdminDefaults,
} from '../constants';
import { AdminDefaults, ProposalData, ProposalStatus } from '../types';

const SETTINGS_COLLECTION = 'settings';
const DEFAULTS_DOC_ID = 'defaults';

export const fetchAdminDefaults = async (): Promise<AdminDefaults> => {
  const factory = getFactoryAdminDefaults();
  try {
    const snap = await getDoc(doc(db, SETTINGS_COLLECTION, DEFAULTS_DOC_ID));
    if (snap.exists()) {
      const remote = snap.data() as Partial<AdminDefaults>;
      return {
        ...factory,
        ...remote,
        defaultIncludedItems: Array.isArray(remote.defaultIncludedItems)
          ? remote.defaultIncludedItems
          : factory.defaultIncludedItems,
        routeTemplates: Array.isArray(remote.routeTemplates)
          ? remote.routeTemplates
          : [],
      };
    }
  } catch (err) {
    console.warn('Não foi possível carregar padrões da nuvem, usando padrão local:', err);
  }
  return factory;
};

export const saveAdminDefaults = async (defaults: AdminDefaults): Promise<void> => {
  const payload: AdminDefaults = {
    ...defaults,
    updatedAt: new Date().toISOString(),
  };
  await setDoc(doc(db, SETTINGS_COLLECTION, DEFAULTS_DOC_ID), payload, { merge: true });
};

/**
 * Converte string DD/MM/AAAA para Date (meia-noite local). Retorna null se inválida.
 */
export const parseBrDate = (dateStr?: string): Date | null => {
  if (!dateStr) return null;
  const parts = dateStr.trim().split('/');
  if (parts.length !== 3) return null;
  const day = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10);
  const year = parseInt(parts[2], 10);
  if (!day || !month || !year || year < 2000 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  const d = new Date(year, month - 1, day);
  if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) {
    return null;
  }
  return d;
};

/**
 * Verifica se a proposta venceu (passou da validityDate e não está assinada nem arquivada).
 */
export const isProposalExpired = (validityDate?: string, status?: ProposalStatus): boolean => {
  if (status === 'signed' || status === 'archived') return false;
  const parsed = parseBrDate(validityDate);
  if (!parsed) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return parsed.getTime() < today.getTime();
};

/**
 * Verifica a regra de 25 dias entre a última parcela e a data da viagem.
 */
export const getInstallmentTravelWarning = (
  travelDateStr?: string,
  installments: string[] = []
): string | null => {
  const travelDate = parseBrDate(travelDateStr);
  if (!travelDate || installments.length === 0) return null;

  const validDates = installments
    .map(parseBrDate)
    .filter((d): d is Date => d !== null)
    .sort((a, b) => a.getTime() - b.getTime());

  if (validDates.length === 0) return null;
  const lastInstallment = validDates[validDates.length - 1];
  const diffDays = Math.round((travelDate.getTime() - lastInstallment.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return `Atenção: há parcela com vencimento após a data da viagem (${Math.abs(diffDays)} dia(s) depois).`;
  }
  if (diffDays < 25) {
    return `Atenção: a última parcela vence com ${diffDays} dia(s) de antecedência (a regra padrão exige mínimo de 25 dias).`;
  }
  return null;
};

/**
 * Extrai valor numérico de strings como "R$ 450,00" ou "3x R$ 120,00" ou "450,00".
 */
export const parseBrCurrency = (raw?: string): number | null => {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Detecta padrão multiplicador tipo "3x R$ 120,00"
  const multiMatch = trimmed.match(/(\d+)\s*[xX]\s*(?:R\$)?\s*([\d.,]+)/);
  if (multiMatch) {
    const qty = parseInt(multiMatch[1], 10);
    const unit = parseFloat(multiMatch[2].replace(/\./g, '').replace(',', '.'));
    if (Number.isFinite(qty) && Number.isFinite(unit)) {
      return qty * unit;
    }
  }

  const cleanMatch = trimmed.match(/([\d.]+,\d{1,2}|\d+(?:\.\d{3})*(?:,\d+)?)/);
  if (!cleanMatch) return null;
  const num = parseFloat(cleanMatch[1].replace(/\./g, '').replace(',', '.'));
  return Number.isFinite(num) ? num : null;
};

export const formatBrCurrency = (value: number): string => {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
};

/**
 * Gera uma cópia limpa da proposta para duplicação (remove ID, assinatura, dados bancários e confirmação).
 */
export const buildCleanDuplicateProposal = (
  source: ProposalData,
  nextProposalNumber: string,
  validityDays = 7
): ProposalData => {
  const {
    id: _ignoredId,
    signatureBase64: _ignoredSig,
    clientConfirmedAt: _ignoredConfirmed,
    updatedAt: _ignoredUpdated,
    ...rest
  } = source;

  return {
    ...rest,
    id: undefined,
    proposalNumber: nextProposalNumber,
    validityDate: computeValidityDate(validityDays),
    bankingDetails: getEmptyBankingDetails(),
    signatureBase64: null,
    includedItems: [...(source.includedItems || [])],
    financial: {
      ...source.financial,
      installments: [...(source.financial?.installments || [])],
    },
    logistics: {
      ...source.logistics,
    },
  };
};
