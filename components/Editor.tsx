import React, { useMemo, useState } from 'react';
import { AdminDefaults, ProposalData, ProposalStatus, RouteTemplate } from '../types';
import { Button } from './ui/Button';
import {
  AlertTriangle,
  Calendar,
  Check,
  Copy,
  FilePlus,
  FileSignature,
  FileText,
  FolderOpen,
  Lock,
  MapPin,
  Plus,
  RotateCcw,
  Save,
  Share2,
  Trash2,
  Unlock,
  Wand2,
} from 'lucide-react';
import {
  formatBrCurrency,
  getInstallmentTravelWarning,
  parseBrCurrency,
  parseBrDate,
} from '../utils/proposalHelpers';
import { ConfirmModal } from './ui/ConfirmModal';

interface EditorProps {
  data: ProposalData;
  adminDefaults: AdminDefaults;
  docStatus: ProposalStatus;
  isLocked: boolean;
  onUnlockEdit: () => void;
  onChange: (newData: ProposalData) => void;
  onSave: () => void;
  onDuplicate: () => void;
  onNew: () => void;
  onOpenSaved: () => void;
  onCopyLink: (mode: 'proposal' | 'contract') => void;
}

export const Editor: React.FC<EditorProps> = ({
  data,
  adminDefaults,
  docStatus,
  isLocked,
  onUnlockEdit,
  onChange,
  onSave,
  onDuplicate,
  onNew,
  onOpenSaved,
  onCopyLink,
}) => {
  const [newItem, setNewItem] = useState('');
  const [restoreFeedback, setRestoreFeedback] = useState<string | null>(null);
  const [showShareOptions, setShowShareOptions] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [showInstallmentGen, setShowInstallmentGen] = useState(false);
  const [genCount, setGenCount] = useState(3);
  const [genFirstDate, setGenFirstDate] = useState('');
  const [pendingDelete, setPendingDelete] = useState<
    | { type: 'installment'; index: number; label: string }
    | { type: 'checklist'; index: number; label: string }
    | null
  >(null);

  const dateMask = (value: string) => {
    return value
      .replace(/\D/g, '')
      .replace(/(\d{2})(\d)/, '$1/$2')
      .replace(/(\d{2})(\d)/, '$1/$2')
      .replace(/(\d{4})\d+?$/, '$1');
  };

  const handleDateChange = (field: string, value: string, parent?: 'logistics') => {
    const masked = dateMask(value);
    if (parent) {
      handleNestedChange(parent, field, masked);
    } else {
      handleChange(field as keyof ProposalData, masked);
    }
  };

  const handleChange = (field: keyof ProposalData, value: any) => {
    onChange({ ...data, [field]: value });
  };

  const handleNestedChange = (
    parent: 'logistics' | 'financial' | 'bankingDetails',
    field: string,
    value: any
  ) => {
    onChange({
      ...data,
      [parent]: {
        ...data[parent],
        [field]: value,
      },
    });
  };

  const handleAddInstallment = () => {
    handleNestedChange('financial', 'installments', [...data.financial.installments, '']);
  };

  const handleGenerateInstallments = () => {
    const start = parseBrDate(genFirstDate);
    if (!start || genCount < 1) return;
    const generated: string[] = [];
    const baseDay = start.getDate();
    for (let i = 0; i < genCount; i++) {
      const target = new Date(start.getFullYear(), start.getMonth() + i, 1);
      const lastDayOfMonth = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
      target.setDate(Math.min(baseDay, lastDayOfMonth));
      generated.push(target.toLocaleDateString('pt-BR'));
    }
    handleNestedChange('financial', 'installments', generated);
    setShowInstallmentGen(false);
  };

  const handleInstallmentChange = (index: number, value: string) => {
    const masked = dateMask(value);
    const newInst = [...data.financial.installments];
    newInst[index] = masked;
    handleNestedChange('financial', 'installments', newInst);
  };

  const handleRemoveInstallment = (index: number) => {
    const newInst = data.financial.installments.filter((_, i) => i !== index);
    handleNestedChange('financial', 'installments', newInst);
  };

  const handleAddItem = () => {
    if (newItem.trim()) {
      onChange({
        ...data,
        includedItems: [...data.includedItems, newItem.trim()],
      });
      setNewItem('');
    }
  };

  const handleRemoveItem = (index: number) => {
    const newItems = [...data.includedItems];
    newItems.splice(index, 1);
    onChange({
      ...data,
      includedItems: newItems,
    });
  };

  const handleRestoreList = () => {
    onChange({ ...data, includedItems: [...adminDefaults.defaultIncludedItems] });
    triggerFeedback('list');
  };

  const handleRestoreText = (field: keyof ProposalData, defaultText: string) => {
    handleChange(field, defaultText);
    triggerFeedback(field);
  };

  const triggerFeedback = (id: string) => {
    setRestoreFeedback(id);
    setTimeout(() => setRestoreFeedback(null), 1500);
  };

  const handleApplyTemplate = (templateId: string) => {
    setSelectedTemplateId(templateId);
    if (!templateId) return;
    const tpl: RouteTemplate | undefined = adminDefaults.routeTemplates.find(
      (t) => t.id === templateId
    );
    if (!tpl) return;

    onChange({
      ...data,
      logistics: {
        ...data.logistics,
        destination: tpl.destination || data.logistics.destination,
        departureTime: tpl.departureTime || data.logistics.departureTime,
        returnTime: tpl.returnTime || data.logistics.returnTime,
      },
      financial: {
        ...data.financial,
        pricePerStudent: tpl.pricePerStudent || data.financial.pricePerStudent,
        paymentMethods: tpl.paymentMethods || data.financial.paymentMethods,
      },
      activitiesDescription: tpl.activitiesDescription ?? data.activitiesDescription,
      foodDescription: tpl.foodDescription ?? data.foodDescription,
      routeObservations: tpl.routeObservations || data.routeObservations,
      includedItems:
        tpl.includedItems && tpl.includedItems.length > 0
          ? [...tpl.includedItems]
          : data.includedItems,
    });
    triggerFeedback('template');
  };

  const travelWarning = useMemo(
    () => getInstallmentTravelWarning(data.logistics.travelDate, data.financial.installments),
    [data.logistics.travelDate, data.financial.installments]
  );

  const financialSummary = useMemo(() => {
    const students = parseInt(data.financial.studentCount, 10);
    if (!Number.isFinite(students) || students <= 0) return null;

    const unitPrice = parseBrCurrency(data.financial.pricePerStudent);
    const transferPerStudent = parseBrCurrency(data.schoolTransferValue);

    const totalRevenue = unitPrice ? students * unitPrice : null;
    const totalTransfer =
      data.showInvestmentSection && transferPerStudent ? students * transferPerStudent : null;

    if (!totalRevenue && !totalTransfer) return null;
    return { students, totalRevenue, totalTransfer };
  }, [
    data.financial.studentCount,
    data.financial.pricePerStudent,
    data.schoolTransferValue,
    data.showInvestmentSection,
  ]);

  const missingShareFields = useMemo(() => {
    const missing: string[] = [];
    if (!data.schoolName.trim()) missing.push('Escola');
    if (!data.logistics.destination.trim()) missing.push('Destino');
    if (!data.logistics.travelDate.trim()) missing.push('Data da Viagem');
    if (!data.financial.pricePerStudent.trim()) missing.push('Valor');
    return missing;
  }, [
    data.schoolName,
    data.logistics.destination,
    data.logistics.travelDate,
    data.financial.pricePerStudent,
  ]);

  const TextBlock = ({
    label,
    value,
    field,
    defaultText,
    colorClass = 'text-gray-700',
    heightClass = 'min-h-[100px]',
  }: {
    label: string;
    value: string;
    field: keyof ProposalData;
    defaultText: string;
    colorClass?: string;
    heightClass?: string;
  }) => (
    <div className="mb-6 group">
      <div className="flex justify-between items-end mb-1">
        <label className={`text-sm font-semibold ${colorClass}`}>{label}</label>
        <button
          type="button"
          onClick={() => handleRestoreText(field, defaultText)}
          disabled={isLocked}
          className="text-[10px] text-gray-400 hover:text-patitour flex items-center gap-1 transition-colors px-2 py-0.5 rounded hover:bg-gray-100 disabled:opacity-40"
        >
          {restoreFeedback === field ? (
            <Check size={10} className="text-green-600" />
          ) : (
            <RotateCcw size={10} />
          )}
          {restoreFeedback === field ? 'Restaurado' : 'Restaurar'}
        </button>
      </div>
      <textarea
        className={`w-full p-3 border border-gray-300 rounded-lg text-xs leading-relaxed focus:ring-1 focus:ring-patitour outline-none resize-none ${heightClass} disabled:bg-gray-50 disabled:text-gray-500`}
        value={value}
        onChange={(e) => handleChange(field, e.target.value)}
      />
    </div>
  );

  const sectionTitleStyle =
    'text-lg font-bold text-patitour border-l-4 border-patitour pl-3 mb-6 mt-2';
  const labelStyle = 'block text-sm font-semibold text-gray-700 mb-1';
  const inputStyle =
    'w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:ring-1 focus:ring-patitour focus:border-patitour outline-none transition-shadow disabled:bg-gray-50 disabled:text-gray-500';
  const textareaStyle =
    'w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:ring-1 focus:ring-patitour focus:border-patitour outline-none min-h-[80px] resize-none disabled:bg-gray-50 disabled:text-gray-500';

  return (
    <div className="h-full flex flex-col bg-white border-r shadow-xl overflow-hidden">
      {/* Barra de Ferramentas */}
      <div className="bg-white p-3.5 border-b border-gray-200 flex justify-between items-center shadow-sm shrink-0 z-20 gap-2">
        <div className="flex gap-1">
          <Button
            type="button"
            variant="secondary"
            onClick={onNew}
            title="Nova Proposta"
            icon={<FilePlus size={18} />}
            className="px-2.5"
          />
          <Button
            type="button"
            variant="secondary"
            onClick={onOpenSaved}
            title="Minhas Propostas"
            icon={<FolderOpen size={18} />}
            className="px-2.5"
          />
          <Button
            type="button"
            onClick={onSave}
            disabled={isLocked}
            title={data.id ? 'Atualizar na Nuvem' : 'Salvar na Nuvem'}
            icon={<Save size={18} />}
            className="px-2.5 disabled:opacity-40"
          />
          <Button
            type="button"
            variant="outline"
            onClick={onDuplicate}
            title="Duplicar como Novo Orçamento Limpo (sem assinatura)"
            icon={<Copy size={18} />}
            className="px-2.5"
          />
        </div>

        <div className="relative">
          <Button
            type="button"
            variant="outline"
            className="text-xs py-1.5 border-dashed"
            onClick={() => setShowShareOptions(!showShareOptions)}
            icon={<Share2 size={14} />}
          >
            Links
          </Button>

          {showShareOptions && (
            <div className="absolute right-0 mt-2 w-64 bg-white border border-gray-200 rounded-lg shadow-xl z-50 overflow-hidden">
              {missingShareFields.length > 0 && (
                <div className="px-3 py-2 bg-amber-50 border-b border-amber-100 text-[11px] text-amber-800 flex items-start gap-2">
                  <AlertTriangle size={14} className="shrink-0 mt-0.5 text-amber-600" />
                  <span>
                    Campos vazios: <strong>{missingShareFields.join(', ')}</strong>.
                  </span>
                </div>
              )}
              <div className="p-2 flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => {
                    onCopyLink('proposal');
                    setShowShareOptions(false);
                  }}
                  className="flex items-center gap-2 w-full p-2.5 text-left text-xs hover:bg-patitour-lighter text-gray-700 rounded transition-colors"
                >
                  <FileText size={14} className="text-patitour" /> Link da Proposta Comercial
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onCopyLink('contract');
                    setShowShareOptions(false);
                  }}
                  className="flex items-center gap-2 w-full p-2.5 text-left text-xs hover:bg-patitour-lighter text-gray-700 rounded transition-colors"
                >
                  <FileSignature size={14} className="text-orange-600" /> Link Direto p/ Contrato
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Faixa de Proteção para Contratos Assinados */}
      {docStatus === 'signed' && (
        <div
          className={`px-4 py-3 border-b text-xs shrink-0 ${
            isLocked
              ? 'bg-green-50 border-green-200 text-green-900'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2">
              {isLocked ? (
                <Lock size={15} className="text-green-700 mt-0.5 shrink-0" />
              ) : (
                <Unlock size={15} className="text-amber-700 mt-0.5 shrink-0" />
              )}
              <div>
                <p className="font-bold">
                  {isLocked
                    ? 'Contrato Assinado — Protegido contra edição'
                    : 'Edição desbloqueada em contrato assinado'}
                </p>
                <p className="text-[11px] opacity-85 mt-0.5">
                  {isLocked
                    ? 'Para usar este roteiro em outra escola/data sem assinatura antiga, clique em Duplicar.'
                    : 'Salve após alterar ou duplique para gerar uma nova proposta limpa.'}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 mt-2.5">
            <button
              type="button"
              onClick={onDuplicate}
              className="px-3 py-1.5 rounded-md bg-patitour text-white hover:bg-patitour-light text-[11px] font-bold flex items-center gap-1.5 transition"
            >
              <Copy size={12} /> Duplicar como Nova Proposta
            </button>
            {isLocked && (
              <button
                type="button"
                onClick={onUnlockEdit}
                className="px-3 py-1.5 rounded-md border border-green-300 bg-white text-green-800 hover:bg-green-100 text-[11px] font-semibold flex items-center gap-1.5 transition"
              >
                <Unlock size={12} /> Desbloquear Edição
              </button>
            )}
          </div>
        </div>
      )}

      {/* Formulário Rolável */}
      <div className="p-6 overflow-y-auto scroll-smooth pb-20 flex-1">
        <fieldset disabled={isLocked} className="space-y-8 min-w-0">
          {/* Seletor Rápido de Roteiro Salvo no /#/admin */}
          {adminDefaults.routeTemplates.length > 0 && !isLocked && (
            <div className="bg-patitour-lighter/60 border border-green-200 rounded-xl p-3.5">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label className="text-xs font-bold text-patitour flex items-center gap-1.5">
                  <MapPin size={14} /> Carregar Modelo de Roteiro
                </label>
                {restoreFeedback === 'template' && (
                  <span className="text-[11px] font-semibold text-green-700 flex items-center gap-1">
                    <Check size={12} /> Modelo aplicado!
                  </span>
                )}
              </div>
              <select
                value={selectedTemplateId}
                onChange={(e) => handleApplyTemplate(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-green-200 rounded-lg text-xs font-medium text-gray-800 outline-none focus:border-patitour"
              >
                <option value="">Selecione um destino salvo no Admin...</option>
                {adminDefaults.routeTemplates.map((tpl) => (
                  <option key={tpl.id} value={tpl.id}>
                    {tpl.name} ({tpl.destination})
                  </option>
                ))}
              </select>
            </div>
          )}

          <section>
            <h3 className={sectionTitleStyle}>Informações Básicas</h3>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className={labelStyle}>Nº Proposta</label>
                <input
                  type="text"
                  className={inputStyle}
                  value={data.proposalNumber}
                  onChange={(e) => handleChange('proposalNumber', e.target.value)}
                />
              </div>
              <div>
                <label className={labelStyle}>Validade da Proposta</label>
                <input
                  type="text"
                  className={inputStyle}
                  value={data.validityDate}
                  onChange={(e) => handleDateChange('validityDate', e.target.value)}
                  placeholder="DD/MM/AAAA"
                  maxLength={10}
                />
              </div>
            </div>

            <div className="mb-4">
              <label className={labelStyle}>Escola / Grupo</label>
              <input
                type="text"
                className={inputStyle}
                placeholder="Ex: Colégio Saber"
                value={data.schoolName}
                onChange={(e) => handleChange('schoolName', e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className={labelStyle}>Ano / Série</label>
                <input
                  type="text"
                  className={inputStyle}
                  placeholder="Ex: 5º Ano B"
                  value={data.grade}
                  onChange={(e) => handleChange('grade', e.target.value)}
                />
              </div>
              <div>
                <label className={labelStyle}>Nome Coord. (Responsável)</label>
                <input
                  type="text"
                  className={inputStyle}
                  placeholder="Quem vai assinar?"
                  value={data.coordinatorName}
                  onChange={(e) => handleChange('coordinatorName', e.target.value)}
                />
              </div>
            </div>

            <div className="mb-4">
              <label className={labelStyle}>Nome do Cliente (Contato)</label>
              <input
                type="text"
                className={inputStyle}
                placeholder="Ex: Prof. Maria Silva"
                value={data.clientName}
                onChange={(e) => handleChange('clientName', e.target.value)}
              />
            </div>

            <div className="mb-4">
              <label className={labelStyle}>Destino</label>
              <input
                type="text"
                className={inputStyle}
                placeholder="Ex: Fazendinha Pedagógica"
                value={data.logistics.destination}
                onChange={(e) => handleNestedChange('logistics', 'destination', e.target.value)}
              />
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div className="col-span-1">
                <label className={labelStyle}>Data da Viagem</label>
                <input
                  type="text"
                  className={inputStyle}
                  placeholder="DD/MM/AAAA"
                  value={data.logistics.travelDate}
                  onChange={(e) => handleDateChange('travelDate', e.target.value, 'logistics')}
                  maxLength={10}
                />
              </div>
              <div className="col-span-1">
                <label className={labelStyle}>Saída (h)</label>
                <input
                  type="time"
                  className={inputStyle}
                  value={data.logistics.departureTime}
                  onChange={(e) => handleNestedChange('logistics', 'departureTime', e.target.value)}
                />
              </div>
              <div className="col-span-1">
                <label className={labelStyle}>Retorno (h)</label>
                <input
                  type="time"
                  className={inputStyle}
                  value={data.logistics.returnTime}
                  onChange={(e) => handleNestedChange('logistics', 'returnTime', e.target.value)}
                />
              </div>
            </div>
          </section>

          <section>
            <h3 className={sectionTitleStyle}>Orçamento &amp; Pagamento</h3>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className={labelStyle}>Nº Estimado de Alunos</label>
                <input
                  type="number"
                  className={inputStyle}
                  placeholder="Ex: 40"
                  value={data.financial.studentCount}
                  onChange={(e) => handleNestedChange('financial', 'studentCount', e.target.value)}
                />
              </div>
              <div>
                <label className={labelStyle}>Valor/Parcelamento</label>
                <input
                  type="text"
                  className={inputStyle}
                  placeholder="Ex: 3x R$ 120,00"
                  value={data.financial.pricePerStudent}
                  onChange={(e) =>
                    handleNestedChange('financial', 'pricePerStudent', e.target.value)
                  }
                />
              </div>
            </div>

            {financialSummary && (
              <div className="mb-4 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-600 flex flex-wrap gap-x-4 gap-y-1 tabular-nums">
                {financialSummary.totalRevenue !== null && (
                  <span>
                    Bruto estimado ({financialSummary.students} alunos):{' '}
                    <strong className="text-gray-900">
                      {formatBrCurrency(financialSummary.totalRevenue)}
                    </strong>
                  </span>
                )}
                {financialSummary.totalTransfer !== null && (
                  <span>
                    Repasse escola:{' '}
                    <strong className="text-orange-700">
                      {formatBrCurrency(financialSummary.totalTransfer)}
                    </strong>
                  </span>
                )}
              </div>
            )}

            <div className="mb-4">
              <label className={labelStyle}>Formas de Pagamento</label>
              <input
                type="text"
                className={inputStyle}
                value={data.financial.paymentMethods}
                onChange={(e) => handleNestedChange('financial', 'paymentMethods', e.target.value)}
              />
            </div>

            <div className="mb-4">
              <div className="flex items-center justify-between mb-1">
                <label className="text-sm font-semibold text-gray-700">Datas das Parcelas</label>
                {!isLocked && (
                  <button
                    type="button"
                    onClick={() => setShowInstallmentGen(!showInstallmentGen)}
                    className="text-[11px] font-semibold text-patitour hover:underline flex items-center gap-1"
                  >
                    <Wand2 size={12} /> Gerar Parcelas
                  </button>
                )}
              </div>

              {showInstallmentGen && (
                <div className="mb-3 p-3 bg-patitour-lighter/50 border border-green-200 rounded-lg space-y-2.5">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                        Qtd. Parcelas
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={12}
                        className={inputStyle}
                        value={genCount}
                        onChange={(e) =>
                          setGenCount(Math.max(1, Math.min(12, parseInt(e.target.value, 10) || 1)))
                        }
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-gray-700 mb-1">
                        1º Vencimento
                      </label>
                      <input
                        type="text"
                        className={inputStyle}
                        placeholder="DD/MM/AAAA"
                        maxLength={10}
                        value={genFirstDate}
                        onChange={(e) => setGenFirstDate(dateMask(e.target.value))}
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowInstallmentGen(false)}
                      className="px-2.5 py-1 text-xs text-gray-600"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={handleGenerateInstallments}
                      className="px-3 py-1.5 bg-patitour text-white rounded-md text-xs font-semibold"
                    >
                      Gerar Datas Mensais
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-3 mb-2">
                {data.financial.installments.map((inst, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <span className="text-sm font-bold text-gray-500 w-6 text-right tabular-nums">
                      {index + 1}ª:
                    </span>
                    <input
                      type="text"
                      className={inputStyle}
                      value={inst}
                      onChange={(e) => handleInstallmentChange(index, e.target.value)}
                      placeholder="DD/MM/AAAA"
                      maxLength={10}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPendingDelete({
                          type: 'installment',
                          index,
                          label: `${index + 1}ª parcela${inst ? ` (${inst})` : ''}`,
                        })
                      }
                      className="text-red-400 hover:text-red-600 p-2"
                      title="Excluir parcela"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>

              {travelWarning && (
                <div className="mb-2 p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-[11px] text-amber-800 flex items-start gap-2">
                  <AlertTriangle size={14} className="shrink-0 mt-0.5 text-amber-600" />
                  <span>{travelWarning}</span>
                </div>
              )}

              <button
                type="button"
                onClick={handleAddInstallment}
                className="w-full py-2 border-2 border-dashed border-green-300 rounded-lg text-patitour font-medium text-sm hover:bg-patitour-lighter transition flex items-center justify-center gap-2"
              >
                <Calendar size={16} /> Adicionar Parcela
              </button>
            </div>

            <div className="mb-4">
              <div className="flex justify-between items-end mb-1">
                <label className="text-sm font-semibold text-gray-700">
                  Política de Pagamento (20 dias)
                </label>
                <button
                  type="button"
                  onClick={() =>
                    handleNestedChange(
                      'financial',
                      'paymentPolicy',
                      adminDefaults.defaultPaymentPolicy
                    )
                  }
                  className="text-[10px] text-gray-400 hover:text-patitour flex items-center gap-1 px-2 py-0.5 rounded hover:bg-gray-100"
                >
                  <RotateCcw size={10} /> Restaurar
                </button>
              </div>
              <textarea
                className={textareaStyle}
                value={data.financial.paymentPolicy}
                onChange={(e) => handleNestedChange('financial', 'paymentPolicy', e.target.value)}
              />
            </div>

            <div className="mb-4">
              <label className={labelStyle}>Link de Pagamento</label>
              <div className="relative">
                <input
                  type="text"
                  className={`${inputStyle} pl-3`}
                  value={data.financial.paymentLink}
                  onChange={(e) => handleNestedChange('financial', 'paymentLink', e.target.value)}
                  placeholder="https://pagamento.patitour.com.br/..."
                />
              </div>
            </div>
          </section>

          <section className="bg-orange-50/30 p-4 rounded-xl border border-orange-100 shadow-inner">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-orange-800">7. Investimento &amp; Repasse</h3>
              <button
                type="button"
                onClick={() => handleChange('showInvestmentSection', !data.showInvestmentSection)}
                className={`p-1.5 rounded-full transition-colors ${
                  data.showInvestmentSection ? 'text-patitour' : 'text-gray-300'
                }`}
              >
                {data.showInvestmentSection ? (
                  <Check className="bg-patitour text-white rounded-full p-1" size={24} />
                ) : (
                  <Plus size={24} />
                )}
              </button>
            </div>

            <div
              className={`space-y-4 transition-all duration-300 ${
                data.showInvestmentSection ? 'opacity-100' : 'opacity-30 pointer-events-none'
              }`}
            >
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelStyle}>Investimento/Aluno (R$)</label>
                  <input
                    type="text"
                    className={inputStyle}
                    placeholder="Ex: 450,00"
                    value={data.investmentValuePerStudent}
                    onChange={(e) => handleChange('investmentValuePerStudent', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelStyle}>Repasse Escola (R$)</label>
                  <input
                    type="text"
                    className={inputStyle}
                    placeholder="Ex: 20,00"
                    value={data.schoolTransferValue}
                    onChange={(e) => handleChange('schoolTransferValue', e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className={labelStyle}>Meses dos Vencimentos</label>
                <input
                  type="text"
                  className={inputStyle}
                  placeholder="Ex: Março, Abril e Maio"
                  value={data.installmentMonths}
                  onChange={(e) => handleChange('installmentMonths', e.target.value)}
                />
              </div>
              <div className="bg-white/60 p-3 rounded-lg border border-dashed border-orange-200">
                <p className="text-[10px] text-orange-600 font-medium italic">
                  Nota: Os dados bancários do recebedor serão preenchidos pelo coordenador diretamente no link do contrato.
                </p>
              </div>
            </div>
          </section>

          <section>
            <h3 className={sectionTitleStyle}>Detalhes do Roteiro</h3>

            <div className="mb-4">
              <label className={labelStyle}>Atividades Inclusas (Descrição)</label>
              <textarea
                className={textareaStyle}
                value={data.activitiesDescription}
                onChange={(e) => handleChange('activitiesDescription', e.target.value)}
                placeholder="Descreva o que ficou definido..."
              />
            </div>

            <div className="mb-4">
              <label className={labelStyle}>Alimentação</label>
              <textarea
                className={textareaStyle}
                value={data.foodDescription}
                onChange={(e) => handleChange('foodDescription', e.target.value)}
                placeholder="Descrição das refeições..."
              />
            </div>

            <div className="mb-4">
              <div className="flex justify-between items-end mb-1">
                <label className="text-sm font-semibold text-gray-700">Observações do Roteiro</label>
                <button
                  type="button"
                  onClick={() =>
                    handleRestoreText('routeObservations', adminDefaults.defaultRouteObservations)
                  }
                  className="text-[10px] text-gray-400 hover:text-patitour flex items-center gap-1 px-2 py-0.5 rounded hover:bg-gray-100"
                >
                  <RotateCcw size={10} /> Restaurar
                </button>
              </div>
              <textarea
                className={textareaStyle}
                value={data.routeObservations}
                onChange={(e) => handleChange('routeObservations', e.target.value)}
                placeholder="Detalhes extras sobre a logística ou roteiro..."
              />
            </div>
          </section>

          <section className="bg-white rounded-lg pt-2">
            <div className="flex justify-between items-center mb-4 border-l-4 border-patitour pl-3">
              <h3 className="text-lg font-bold text-gray-800">Checklist de Inclusos</h3>
              <button
                type="button"
                onClick={handleRestoreList}
                className={`text-xs px-3 py-1.5 rounded-full flex items-center gap-1.5 transition-all shadow-sm active:scale-95 font-medium ${
                  restoreFeedback === 'list'
                    ? 'bg-green-100 text-green-700'
                    : 'bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-patitour'
                }`}
              >
                {restoreFeedback === 'list' ? (
                  <>
                    <Check size={14} /> Restaurado!
                  </>
                ) : (
                  <>
                    <RotateCcw size={14} /> Restaurar Padrão
                  </>
                )}
              </button>
            </div>

            <div className="border border-gray-200 rounded-lg overflow-hidden mb-4 shadow-sm">
              <div className="max-h-[300px] overflow-y-auto bg-white p-1">
                {data.includedItems.length === 0 && (
                  <div className="text-center py-8 text-gray-400 text-sm italic">Lista vazia.</div>
                )}
                {data.includedItems.map((item, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-3 p-3 hover:bg-green-50/50 border-b border-gray-100 last:border-0 transition-colors group"
                  >
                    <div className="mt-0.5 shrink-0 text-patitour">
                      <div className="bg-patitour text-white rounded-full p-0.5 shadow-sm">
                        <Check size={12} strokeWidth={3} />
                      </div>
                    </div>
                    <span className="text-sm text-gray-700 flex-1 leading-snug">{item}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setPendingDelete({
                          type: 'checklist',
                          index,
                          label: item,
                        })
                      }
                      className="text-gray-300 hover:text-red-500 transition-colors p-1 rounded hover:bg-red-50"
                      title="Excluir item"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                className="flex-1 p-3 border border-gray-300 rounded-lg text-sm focus:ring-1 focus:ring-patitour outline-none shadow-sm disabled:bg-gray-50"
                placeholder="Adicionar item personalizado..."
                value={newItem}
                onChange={(e) => setNewItem(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddItem();
                  }
                }}
              />
              <button
                type="button"
                onClick={handleAddItem}
                className="bg-patitour hover:bg-patitour-light text-white rounded-lg px-4 flex items-center justify-center shadow transition-all disabled:opacity-40"
              >
                <Plus size={24} />
              </button>
            </div>
          </section>

          <section>
            <h3 className={sectionTitleStyle}>Regras e Cancelamento</h3>

            <TextBlock
              label="Termos de Cancelamento"
              value={data.cancellationTerms}
              field="cancellationTerms"
              defaultText={adminDefaults.defaultCancellationTerms}
              heightClass="min-h-[200px]"
              colorClass="text-gray-800"
            />

            <TextBlock
              label="Box: Documentação Necessária"
              value={data.documentationReq}
              field="documentationReq"
              defaultText={adminDefaults.defaultDocumentationReq}
              colorClass="text-purple-700"
            />

            <TextBlock
              label="Box: Pesquisa de Interesse (Urgente)"
              value={data.interestResearch}
              field="interestResearch"
              defaultText={adminDefaults.defaultInterestResearch}
              heightClass="min-h-[150px]"
              colorClass="text-pink-700"
            />

            <TextBlock
              label="Box: Política PCD"
              value={data.pcdPolicy}
              field="pcdPolicy"
              defaultText={adminDefaults.defaultPcdPolicy}
              heightClass="min-h-[150px]"
              colorClass="text-teal-700"
            />

            <TextBlock
              label="Regras Gerais (Rodapé)"
              value={data.generalRules}
              field="generalRules"
              defaultText={adminDefaults.defaultGeneralRules}
              heightClass="min-h-[250px]"
              colorClass="text-gray-800"
            />

            <TextBlock
              label="Observações de Capacidade (Rodapé)"
              value={data.capacityNotes}
              field="capacityNotes"
              defaultText={adminDefaults.defaultCapacityNotes}
              colorClass="text-gray-800"
            />
          </section>
        </fieldset>
      </div>

      <ConfirmModal
        isOpen={Boolean(pendingDelete)}
        title={
          pendingDelete?.type === 'installment'
            ? 'Excluir parcela?'
            : 'Excluir item do checklist?'
        }
        message={
          pendingDelete
            ? `Tem certeza que deseja excluir "${pendingDelete.label}"?`
            : ''
        }
        confirmLabel="Sim, excluir"
        onConfirm={() => {
          if (!pendingDelete) return;
          if (pendingDelete.type === 'installment') {
            handleRemoveInstallment(pendingDelete.index);
          } else {
            handleRemoveItem(pendingDelete.index);
          }
          setPendingDelete(null);
        }}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
};
