import React, { useEffect, useMemo, useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  CalendarDays,
  CheckCircle2,
  Clock,
  Cloud,
  Copy,
  FileSignature,
  FileText,
  FolderOpen,
  Loader2,
  Search,
  Send,
  Trash2,
  X,
  AlertCircle,
} from 'lucide-react';
import { ProposalData, ProposalStatus } from '../types';
import { db } from '../firebase';
import { collection, deleteDoc, doc, getDocs, orderBy, query, updateDoc } from 'firebase/firestore';
import { isProposalExpired, parseBrDate } from '../utils/proposalHelpers';
import { ConfirmModal } from './ui/ConfirmModal';

interface SavedItem {
  id: string;
  name: string;
  date: string;
  createdAt?: string;
  data: ProposalData;
  status: ProposalStatus;
}

interface SavedProposalsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoad: (data: ProposalData, status: ProposalStatus) => void;
  onDuplicate: (data: ProposalData) => Promise<void> | void;
  onCopyLinkForItem: (id: string, mode: 'proposal' | 'contract', currentStatus: ProposalStatus) => Promise<void> | void;
}

type MainTab = 'open' | 'signed' | 'archived';
type OpenSubFilter = 'all' | 'draft' | 'sent' | 'expired';
type SortOption = 'recent' | 'travelAsc' | 'schoolAsc' | 'numberDesc';

const MONTHS_PT = [
  { value: 'all', label: 'Mês da Viagem: Todos' },
  { value: '01', label: 'Janeiro' },
  { value: '02', label: 'Fevereiro' },
  { value: '03', label: 'Março' },
  { value: '04', label: 'Abril' },
  { value: '05', label: 'Maio' },
  { value: '06', label: 'Junho' },
  { value: '07', label: 'Julho' },
  { value: '08', label: 'Agosto' },
  { value: '09', label: 'Setembro' },
  { value: '10', label: 'Outubro' },
  { value: '11', label: 'Novembro' },
  { value: '12', label: 'Dezembro' },
];

export const SavedProposalsModal: React.FC<SavedProposalsModalProps> = ({
  isOpen,
  onClose,
  onLoad,
  onDuplicate,
  onCopyLinkForItem,
}) => {
  const [items, setItems] = useState<SavedItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [mainTab, setMainTab] = useState<MainTab>('open');
  const [openSubFilter, setOpenSubFilter] = useState<OpenSubFilter>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedYear, setSelectedYear] = useState('Todos');
  const [selectedTravelMonth, setSelectedTravelMonth] = useState('all');
  const [sortBy, setSortBy] = useState<SortOption>('recent');
  const [confirmDeleteItem, setConfirmDeleteItem] = useState<SavedItem | null>(null);
  const [actionToast, setActionToast] = useState<string | null>(null);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setConfirmDeleteItem(null);
      setActionToast(null);
      fetchProposals();
    }
  }, [isOpen]);

  const showToast = (msg: string) => {
    setActionToast(msg);
    setTimeout(() => setActionToast(null), 2600);
  };

  const fetchProposals = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'proposals'), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      const loadedItems: SavedItem[] = [];
      querySnapshot.forEach((docSnap) => {
        const docData = docSnap.data();
        const rawStatus = docData.status as ProposalStatus | undefined;
        const resolvedStatus: ProposalStatus =
          rawStatus || (docData.data?.signatureBase64 ? 'signed' : 'draft');

        loadedItems.push({
          id: docSnap.id,
          name: docData.name || 'Sem título',
          date: docData.date || '',
          createdAt: docData.createdAt,
          status: resolvedStatus,
          data: { ...docData.data, id: docSnap.id },
        });
      });
      setItems(loadedItems);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'proposals', id));
      setItems((prev) => prev.filter((i) => i.id !== id));
      setConfirmDeleteItem(null);
      showToast('Proposta excluída permanentemente.');
    } catch (e) {
      console.error(e);
      showToast('Erro ao excluir proposta.');
    }
  };

  const handleToggleArchive = async (item: SavedItem) => {
    const nextStatus: ProposalStatus =
      item.status === 'archived'
        ? item.data.signatureBase64
          ? 'signed'
          : 'draft'
        : 'archived';

    try {
      await updateDoc(doc(db, 'proposals', item.id), { status: nextStatus });
      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, status: nextStatus } : i))
      );
      showToast(
        nextStatus === 'archived' ? 'Proposta movida para Arquivadas.' : 'Proposta restaurada.'
      );
    } catch (e) {
      console.error(e);
      showToast('Não foi possível atualizar o status.');
    }
  };

  const handleDuplicateClick = async (item: SavedItem) => {
    setDuplicatingId(item.id);
    try {
      await onDuplicate(item.data);
      onClose();
    } finally {
      setDuplicatingId(null);
    }
  };

  const handleCopyLinkClick = async (item: SavedItem, mode: 'proposal' | 'contract') => {
    await onCopyLinkForItem(item.id, mode, item.status);
    if (item.status === 'draft') {
      setItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, status: 'sent' } : i))
      );
    }
    showToast(
      mode === 'proposal' ? 'Link da Proposta copiado!' : 'Link do Contrato copiado!'
    );
  };

  const availableYears = useMemo(() => {
    const years = Array.from(
      new Set<string>(
        items
          .map((item) => {
            const parts = item.date.split('/');
            return parts.length === 3 ? parts[2] : '';
          })
          .filter((y): y is string => Boolean(y))
      )
    ).sort((a, b) => b.localeCompare(a));
    return ['Todos', ...years];
  }, [items]);

  const counts = useMemo(() => {
    let open = 0;
    let signed = 0;
    let archived = 0;
    let draft = 0;
    let sent = 0;
    let expired = 0;

    items.forEach((item) => {
      if (item.status === 'archived') {
        archived += 1;
      } else if (item.status === 'signed') {
        signed += 1;
      } else {
        open += 1;
        if (isProposalExpired(item.data.validityDate, item.status)) {
          expired += 1;
        }
        if (item.status === 'sent') {
          sent += 1;
        } else {
          draft += 1;
        }
      }
    });

    return { open, signed, archived, draft, sent, expired };
  }, [items]);

  const filteredItems = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();

    const filtered = items.filter((item) => {
      const isSigned = item.status === 'signed';
      const isArchived = item.status === 'archived';
      const isOpen = !isSigned && !isArchived;

      if (mainTab === 'signed' && !isSigned) return false;
      if (mainTab === 'archived' && !isArchived) return false;
      if (mainTab === 'open' && !isOpen) return false;

      if (mainTab === 'open') {
        const expired = isProposalExpired(item.data.validityDate, item.status);
        if (openSubFilter === 'draft' && item.status !== 'draft') return false;
        if (openSubFilter === 'sent' && item.status !== 'sent') return false;
        if (openSubFilter === 'expired' && !expired) return false;
      }

      if (term) {
        const haystack = [
          item.name,
          item.data.proposalNumber,
          item.data.schoolName,
          item.data.logistics?.destination,
          item.data.coordinatorName,
          item.data.clientName,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(term)) return false;
      }

      if (selectedYear !== 'Todos') {
        const itemYear = item.date.split('/').pop();
        if (itemYear !== selectedYear) return false;
      }

      if (selectedTravelMonth !== 'all') {
        const travelParts = (item.data.logistics?.travelDate || '').split('/');
        const travelMonth = travelParts.length >= 2 ? travelParts[1] : '';
        if (travelMonth !== selectedTravelMonth) return false;
      }

      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'schoolAsc') {
        return (a.name || '').localeCompare(b.name || '', 'pt-BR');
      }
      if (sortBy === 'numberDesc') {
        return (b.data.proposalNumber || '').localeCompare(a.data.proposalNumber || '', 'pt-BR');
      }
      if (sortBy === 'travelAsc') {
        const da = parseBrDate(a.data.logistics?.travelDate)?.getTime() ?? Number.MAX_SAFE_INTEGER;
        const dbTime = parseBrDate(b.data.logistics?.travelDate)?.getTime() ?? Number.MAX_SAFE_INTEGER;
        return da - dbTime;
      }
      return 0; // 'recent' já vem ordenado por createdAt desc
    });
  }, [items, mainTab, openSubFilter, searchTerm, selectedYear, selectedTravelMonth, sortBy]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-3 md:p-6 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl flex flex-col max-h-[92vh] overflow-hidden border border-gray-200">
        {/* Cabeçalho */}
        <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center bg-white">
          <div className="flex items-center gap-2.5">
            <Cloud size={20} className="text-patitour" />
            <h3 className="font-bold text-gray-900 text-base">Painel de Propostas e Contratos</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-700 transition p-2 hover:bg-gray-100 rounded-lg"
            title="Fechar"
          >
            <X size={20} />
          </button>
        </div>

        {/* Toast inline */}
        {actionToast && (
          <div className="bg-patitour-lighter text-patitour px-6 py-2 text-xs font-semibold border-b border-green-200 flex items-center gap-2">
            <CheckCircle2 size={14} /> {actionToast}
          </div>
        )}

        {/* Busca, Abas e Filtros */}
        <div className="p-4 md:px-6 bg-gray-50/70 border-b border-gray-200 space-y-3">
          <div className="flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                size={16}
              />
              <input
                type="text"
                placeholder="Buscar escola, destino, responsável ou nº da proposta..."
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-patitour/15 focus:border-patitour transition"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <select
                value={selectedTravelMonth}
                onChange={(e) => setSelectedTravelMonth(e.target.value)}
                className="px-3 py-2 bg-white border border-gray-300 rounded-lg text-xs font-medium text-gray-700 outline-none focus:border-patitour"
              >
                {MONTHS_PT.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>

              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="px-3 py-2 bg-white border border-gray-300 rounded-lg text-xs font-medium text-gray-700 outline-none focus:border-patitour"
              >
                {availableYears.map((year) => (
                  <option key={year} value={year}>
                    {year === 'Todos' ? 'Ano: Todos' : `Ano: ${year}`}
                  </option>
                ))}
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="px-3 py-2 bg-white border border-gray-300 rounded-lg text-xs font-medium text-gray-700 outline-none focus:border-patitour"
              >
                <option value="recent">Ordenar: Mais recentes</option>
                <option value="travelAsc">Ordenar: Viagem mais próxima</option>
                <option value="schoolAsc">Ordenar: Escola (A-Z)</option>
                <option value="numberDesc">Ordenar: Nº Proposta</option>
              </select>
            </div>
          </div>

          {/* Abas Principais */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex bg-gray-200/70 p-1 rounded-lg gap-1">
              <button
                type="button"
                onClick={() => setMainTab('open')}
                className={`px-4 py-2 rounded-md text-xs font-semibold flex items-center gap-2 transition whitespace-nowrap shrink-0 tabular-nums ${
                  mainTab === 'open'
                    ? 'bg-white text-patitour shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Clock size={14} /> Em Aberto ({counts.open})
              </button>
              <button
                type="button"
                onClick={() => setMainTab('signed')}
                className={`px-4 py-2 rounded-md text-xs font-semibold flex items-center gap-2 transition whitespace-nowrap shrink-0 tabular-nums ${
                  mainTab === 'signed'
                    ? 'bg-patitour text-white shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <CheckCircle2 size={14} /> Assinados ({counts.signed})
              </button>
              <button
                type="button"
                onClick={() => setMainTab('archived')}
                className={`px-4 py-2 rounded-md text-xs font-semibold flex items-center gap-2 transition whitespace-nowrap shrink-0 tabular-nums ${
                  mainTab === 'archived'
                    ? 'bg-gray-800 text-white shadow-sm'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <Archive size={14} /> Arquivados ({counts.archived})
              </button>
            </div>

            {mainTab === 'open' && (
              <div className="flex items-center gap-1 flex-wrap">
                {(
                  [
                    { key: 'all', label: `Todos (${counts.open})` },
                    { key: 'draft', label: `Rascunhos (${counts.draft})` },
                    { key: 'sent', label: `Enviados (${counts.sent})` },
                    { key: 'expired', label: `Vencidos (${counts.expired})` },
                  ] as const
                ).map((sub) => (
                  <button
                    key={sub.key}
                    type="button"
                    onClick={() => setOpenSubFilter(sub.key)}
                    className={`px-2.5 py-1.5 rounded-md text-[11px] font-semibold transition border whitespace-nowrap shrink-0 tabular-nums ${
                      openSubFilter === sub.key
                        ? 'bg-patitour-lighter border-patitour text-patitour'
                        : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Lista */}
        <div className="p-4 md:px-6 overflow-y-auto flex-1 space-y-2.5 bg-white">
          {loading ? (
            <div className="text-center py-20 flex flex-col items-center gap-3">
              <Loader2 className="animate-spin text-patitour" size={36} />
              <p className="text-xs text-gray-500 font-semibold">Carregando propostas da nuvem...</p>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="text-center text-gray-400 py-16 flex flex-col items-center">
              <FolderOpen size={48} className="mb-3 opacity-30" />
              <p className="font-semibold text-sm text-gray-600">Nenhum registro encontrado</p>
              <p className="text-xs mt-1 text-gray-400">
                Ajuste a busca, aba ou filtros de mês/ano.
              </p>
            </div>
          ) : (
            filteredItems.map((item) => {
              const expired = isProposalExpired(item.data.validityDate, item.status);
              const isSigned = item.status === 'signed';
              const isSent = item.status === 'sent';
              const isArchived = item.status === 'archived';

              return (
                <div
                  key={item.id}
                  onClick={() => onLoad(item.data, item.status)}
                  className={`group border rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-patitour transition cursor-pointer bg-white ${
                    isSigned ? 'border-green-200 bg-green-50/20' : 'border-gray-200'
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <div
                      className={`p-2.5 rounded-lg shrink-0 ${
                        isSigned
                          ? 'bg-green-100 text-green-700'
                          : isSent
                            ? 'bg-blue-50 text-blue-700'
                            : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {isSigned ? <FileSignature size={22} /> : <FileText size={22} />}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-gray-900 text-sm truncate group-hover:text-patitour transition">
                        {item.name}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1 text-xs text-gray-500 tabular-nums">
                        <span className="font-semibold text-gray-700">
                          Nº {item.data.proposalNumber || '---'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <CalendarDays size={12} /> Criado em {item.date || '---'}
                        </span>
                        {item.data.logistics?.travelDate && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-gray-700">
                              Viagem: {item.data.logistics.travelDate}
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        {isSigned ? (
                          <span className="inline-flex items-center gap-1 text-green-700 font-semibold">
                            <CheckCircle2 size={12} /> Assinado
                          </span>
                        ) : isArchived ? (
                          <span className="inline-flex items-center gap-1 text-gray-500 font-semibold">
                            <Archive size={12} /> Arquivado
                          </span>
                        ) : expired ? (
                          <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                            <AlertCircle size={12} /> Vencido ({item.data.validityDate})
                          </span>
                        ) : isSent ? (
                          <span className="inline-flex items-center gap-1 text-blue-700 font-semibold">
                            <Send size={12} /> Link Enviado
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-gray-500 font-medium">
                            <Clock size={12} /> Rascunho
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Ações Rápidas (não propagam clique para abrir o documento) */}
                  <div
                    className="flex items-center gap-1.5 flex-wrap shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => handleDuplicateClick(item)}
                      disabled={duplicatingId === item.id}
                      className="px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white hover:border-patitour hover:text-patitour text-gray-700 text-xs font-semibold flex items-center gap-1.5 transition whitespace-nowrap"
                      title="Criar uma nova proposta limpa com os mesmos dados de roteiro (sem assinatura antiga)"
                    >
                      {duplicatingId === item.id ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <Copy size={13} />
                      )}
                      Duplicar
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyLinkClick(item, 'proposal')}
                      className="px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white hover:border-patitour hover:text-patitour text-gray-700 text-xs font-semibold flex items-center gap-1 transition whitespace-nowrap"
                      title="Copiar Link da Proposta"
                    >
                      <FileText size={13} /> Proposta
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyLinkClick(item, 'contract')}
                      className="px-2.5 py-1.5 rounded-lg border border-gray-200 bg-white hover:border-orange-400 hover:text-orange-700 text-gray-700 text-xs font-semibold flex items-center gap-1 transition whitespace-nowrap"
                      title="Copiar Link do Contrato"
                    >
                      <FileSignature size={13} /> Contrato
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleArchive(item)}
                      className="p-2 text-gray-400 hover:text-gray-800 hover:bg-gray-100 rounded-lg transition"
                      title={isArchived ? 'Restaurar dos Arquivados' : 'Arquivar'}
                    >
                      {isArchived ? <ArchiveRestore size={16} /> : <Archive size={16} />}
                    </button>

                    <button
                      type="button"
                      onClick={() => setConfirmDeleteItem(item)}
                      className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                      title="Excluir Permanentemente"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Rodapé */}
        <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex items-center justify-between gap-4">
          <div className="text-xs text-gray-500 font-medium tabular-nums">
            Exibindo {filteredItems.length} de {items.length} registros
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-100 text-xs font-bold transition"
          >
            Fechar
          </button>
        </div>
      </div>

      <ConfirmModal
        isOpen={Boolean(confirmDeleteItem)}
        title="Excluir proposta?"
        message={
          confirmDeleteItem
            ? `Tem certeza que deseja excluir permanentemente "${confirmDeleteItem.name}" (Nº ${confirmDeleteItem.data.proposalNumber || '---'})? Essa ação não pode ser desfeita.`
            : ''
        }
        confirmLabel="Sim, excluir"
        onConfirm={() => {
          if (confirmDeleteItem) handleDelete(confirmDeleteItem.id);
        }}
        onCancel={() => setConfirmDeleteItem(null)}
      />
    </div>
  );
};
