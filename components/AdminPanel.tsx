import React, { useState } from 'react';
import { AdminDefaults, RouteTemplate } from '../types';
import { getFactoryAdminDefaults } from '../constants';
import { saveAdminDefaults } from '../utils/proposalHelpers';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  Loader2,
  LogOut,
  MapPin,
  Plus,
  RotateCcw,
  Save,
  Sliders,
  Trash2,
  Building2,
} from 'lucide-react';
import { ConfirmModal } from './ui/ConfirmModal';

interface AdminPanelProps {
  defaults: AdminDefaults;
  onDefaultsSaved: (updated: AdminDefaults) => void;
  onBackToGenerator: () => void;
  onLogout: () => void;
}

type AdminSection = 'defaults' | 'templates' | 'company';

export const AdminPanel: React.FC<AdminPanelProps> = ({
  defaults,
  onDefaultsSaved,
  onBackToGenerator,
  onLogout,
}) => {
  const [form, setForm] = useState<AdminDefaults>(defaults);
  const [activeSection, setActiveSection] = useState<AdminSection>('defaults');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [newChecklistItem, setNewChecklistItem] = useState('');
  const [confirmFactoryReset, setConfirmFactoryReset] = useState(false);

  // Estado para edição/criação de Modelo de Roteiro
  const [editingTemplate, setEditingTemplate] = useState<RouteTemplate | null>(null);
  const [templateChecklistInput, setTemplateChecklistInput] = useState('');
  const [pendingDelete, setPendingDelete] = useState<
    | { type: 'defaultChecklist'; index: number; label: string }
    | { type: 'templateChecklist'; index: number; label: string }
    | { type: 'template'; id: string; label: string }
    | null
  >(null);

  const updateField = <K extends keyof AdminDefaults>(field: K, value: AdminDefaults[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setSaveMessage(null);
  };

  const handlePersist = async (nextData: AdminDefaults = form, customMessage?: string) => {
    setSaving(true);
    setErrorMessage(null);
    setSaveMessage(null);
    try {
      await saveAdminDefaults(nextData);
      onDefaultsSaved(nextData);
      setSaveMessage(customMessage || 'Padrões salvos na nuvem com sucesso.');
    } catch (e) {
      console.error(e);
      setErrorMessage('Não foi possível salvar no Firebase. Verifique as regras de permissão do Firestore.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddChecklistItem = () => {
    if (!newChecklistItem.trim()) return;
    updateField('defaultIncludedItems', [...form.defaultIncludedItems, newChecklistItem.trim()]);
    setNewChecklistItem('');
  };

  const handleEditChecklistItem = (index: number, value: string) => {
    const next = [...form.defaultIncludedItems];
    next[index] = value;
    updateField('defaultIncludedItems', next);
  };

  const handleRemoveChecklistItem = (index: number) => {
    updateField(
      'defaultIncludedItems',
      form.defaultIncludedItems.filter((_, i) => i !== index)
    );
  };

  const handleFactoryReset = async () => {
    const factory = getFactoryAdminDefaults();
    const preservedTemplates = form.routeTemplates;
    const resetData: AdminDefaults = {
      ...factory,
      routeTemplates: preservedTemplates,
    };
    setForm(resetData);
    setConfirmFactoryReset(false);
    await handlePersist(resetData, 'Textos padrão restaurados para o modelo original e salvos.');
  };

  const handleStartNewTemplate = () => {
    setEditingTemplate({
      id: `tpl_${Date.now()}`,
      name: '',
      destination: '',
      departureTime: form.defaultDepartureTime || '07:00',
      returnTime: form.defaultReturnTime || '17:00',
      pricePerStudent: form.defaultPricePerStudent || '',
      paymentMethods: form.defaultPaymentMethods || 'Pix e Boleto Bancário',
      activitiesDescription: form.defaultActivitiesDescription || '',
      foodDescription: form.defaultFoodDescription || '',
      routeObservations: form.defaultRouteObservations || '',
      includedItems: [...form.defaultIncludedItems],
    });
    setTemplateChecklistInput('');
  };

  const handleSaveTemplate = async () => {
    if (!editingTemplate) return;
    if (!editingTemplate.name.trim() && !editingTemplate.destination.trim()) {
      setErrorMessage('Informe ao menos o nome do modelo ou o destino.');
      return;
    }

    const normalized: RouteTemplate = {
      ...editingTemplate,
      name: editingTemplate.name.trim() || editingTemplate.destination.trim(),
      destination: editingTemplate.destination.trim() || editingTemplate.name.trim(),
    };

    const exists = form.routeTemplates.some((t) => t.id === normalized.id);
    const updatedTemplates = exists
      ? form.routeTemplates.map((t) => (t.id === normalized.id ? normalized : t))
      : [normalized, ...form.routeTemplates];

    const nextForm = { ...form, routeTemplates: updatedTemplates };
    setForm(nextForm);
    setEditingTemplate(null);
    await handlePersist(nextForm, 'Modelo de roteiro salvo na nuvem.');
  };

  const handleDeleteTemplate = async (id: string) => {
    const nextForm = {
      ...form,
      routeTemplates: form.routeTemplates.filter((t) => t.id !== id),
    };
    setForm(nextForm);
    await handlePersist(nextForm, 'Modelo de roteiro removido.');
  };

  const inputClass =
    'w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm bg-white focus:ring-2 focus:ring-patitour/20 focus:border-patitour outline-none transition';
  const labelClass = 'block text-xs font-semibold text-gray-700 mb-1.5';
  const cardClass = 'bg-white rounded-xl border border-gray-200 p-6 space-y-5';

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col font-sans">
      {/* Faixa Verde Superior com Logo Branca */}
      <header className="bg-patitour text-white px-4 md:px-8 py-3 shadow-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <img
              src="/logo-patitour-branca.png"
              alt="Patitour"
              className="h-11 w-11 object-contain shrink-0"
              referrerPolicy="no-referrer"
            />
            <div>
              <h1 className="text-base md:text-lg font-bold tracking-tight leading-tight whitespace-nowrap">
                Painel Administrativo
              </h1>
              <p className="text-[11px] text-white/75 whitespace-nowrap">
                Padrões do Editor, Regras e Modelos de Roteiros
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onBackToGenerator}
              className="px-3.5 py-2 rounded-lg bg-white/15 hover:bg-white/25 transition text-xs font-semibold flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <ArrowLeft size={15} />
              <span className="hidden sm:inline">Voltar ao Gerador</span>
            </button>
            <button
              type="button"
              onClick={() => handlePersist()}
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-white text-patitour hover:bg-patitour-lighter transition text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-60 shadow-sm"
            >
              {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
              {saving ? 'Salvando...' : 'Salvar Padrões'}
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 transition text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
              title="Sair"
            >
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 md:px-8 py-6 space-y-6">
        {/* Feedbacks */}
        {saveMessage && (
          <div className="bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-xl flex items-center justify-between gap-3 text-sm font-medium">
            <span className="flex items-center gap-2">
              <CheckCircle2 size={18} className="text-green-600 shrink-0" />
              {saveMessage}
            </span>
            <button
              type="button"
              onClick={() => setSaveMessage(null)}
              className="text-xs text-green-700 underline"
            >
              Fechar
            </button>
          </div>
        )}

        {errorMessage && (
          <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-xl flex items-center justify-between gap-3 text-sm font-medium">
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="text-xs text-red-700 underline"
            >
              Fechar
            </button>
          </div>
        )}

        {/* Navegação de Seções */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex bg-white border border-gray-200 p-1 rounded-xl gap-1">
            <button
              type="button"
              onClick={() => setActiveSection('defaults')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition whitespace-nowrap shrink-0 ${
                activeSection === 'defaults'
                  ? 'bg-patitour text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <Sliders size={15} />
              Padrões da Coluna Esquerda
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('templates')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition whitespace-nowrap shrink-0 ${
                activeSection === 'templates'
                  ? 'bg-patitour text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <MapPin size={15} />
              Modelos de Roteiros ({form.routeTemplates.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('company')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition whitespace-nowrap shrink-0 ${
                activeSection === 'company'
                  ? 'bg-patitour text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <Building2 size={15} />
              Contatos da Empresa
            </button>
          </div>

          {activeSection === 'defaults' && (
            <div className="flex items-center gap-2">
              {confirmFactoryReset ? (
                <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-lg text-xs">
                  <span className="text-amber-900 font-medium">Restaurar todos os textos originais?</span>
                  <button
                    type="button"
                    onClick={handleFactoryReset}
                    className="px-2.5 py-1 bg-amber-700 text-white rounded font-semibold hover:bg-amber-800"
                  >
                    Confirmar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmFactoryReset(false)}
                    className="px-2 py-1 text-gray-600 hover:text-gray-900"
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmFactoryReset(true)}
                  className="px-3 py-2 rounded-lg border border-gray-300 bg-white text-gray-600 hover:text-patitour hover:border-patitour text-xs font-semibold flex items-center gap-1.5 transition"
                >
                  <RotateCcw size={14} />
                  Restaurar Padrão Original
                </button>
              )}
            </div>
          )}
        </div>

        {/* SEÇÃO 1: PADRÕES DA COLUNA ESQUERDA */}
        {activeSection === 'defaults' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Coluna 1: Informações Básicas, Orçamento, Repasse, Roteiro */}
            <div className="space-y-6">
              <section className={cardClass}>
                <div>
                  <h2 className="text-base font-bold text-patitour">1. Informações Básicas (Padrão)</h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Valores preenchidos automaticamente ao clicar em &quot;Nova Proposta&quot;.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className={labelClass}>Validade (dias)</label>
                    <input
                      type="number"
                      min={1}
                      max={90}
                      className={inputClass}
                      value={form.defaultValidityDays}
                      onChange={(e) =>
                        updateField('defaultValidityDays', Math.max(1, parseInt(e.target.value, 10) || 7))
                      }
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Saída Padrão</label>
                    <input
                      type="time"
                      className={inputClass}
                      value={form.defaultDepartureTime}
                      onChange={(e) => updateField('defaultDepartureTime', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Retorno Padrão</label>
                    <input
                      type="time"
                      className={inputClass}
                      value={form.defaultReturnTime}
                      onChange={(e) => updateField('defaultReturnTime', e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Destino Padrão (opcional — deixe vazio se variar sempre)</label>
                  <input
                    type="text"
                    className={inputClass}
                    placeholder="Ex: Fazendinha Pedagógica"
                    value={form.defaultDestination}
                    onChange={(e) => updateField('defaultDestination', e.target.value)}
                  />
                </div>
              </section>

              <section className={cardClass}>
                <h2 className="text-base font-bold text-patitour">2. Orçamento &amp; Pagamento (Padrão)</h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Valor/Parcelamento Padrão (opcional)</label>
                    <input
                      type="text"
                      className={inputClass}
                      placeholder="Ex: 3x R$ 120,00"
                      value={form.defaultPricePerStudent}
                      onChange={(e) => updateField('defaultPricePerStudent', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Formas de Pagamento Padrão</label>
                    <input
                      type="text"
                      className={inputClass}
                      value={form.defaultPaymentMethods}
                      onChange={(e) => updateField('defaultPaymentMethods', e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Link de Pagamento Padrão (opcional)</label>
                  <input
                    type="text"
                    className={inputClass}
                    placeholder="https://pagamento.patitour.com.br/..."
                    value={form.defaultPaymentLink}
                    onChange={(e) => updateField('defaultPaymentLink', e.target.value)}
                  />
                </div>

                <div>
                  <label className={labelClass}>Política de Pagamento (Box Azul)</label>
                  <textarea
                    rows={3}
                    className={inputClass}
                    value={form.defaultPaymentPolicy}
                    onChange={(e) => updateField('defaultPaymentPolicy', e.target.value)}
                  />
                </div>
              </section>

              <section className={cardClass}>
                <div className="flex items-center justify-between gap-4">
                  <h2 className="text-base font-bold text-orange-800">3. Investimento &amp; Repasse (Cláusula 7)</h2>
                  <button
                    type="button"
                    onClick={() =>
                      updateField('defaultShowInvestmentSection', !form.defaultShowInvestmentSection)
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                      form.defaultShowInvestmentSection
                        ? 'bg-patitour text-white'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    <Check size={14} />
                    {form.defaultShowInvestmentSection ? 'Ativo por padrão' : 'Oculto por padrão'}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Investimento/Aluno Padrão (R$)</label>
                    <input
                      type="text"
                      className={inputClass}
                      placeholder="Ex: 450,00"
                      value={form.defaultInvestmentValuePerStudent}
                      onChange={(e) => updateField('defaultInvestmentValuePerStudent', e.target.value)}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Repasse Escola Padrão (R$)</label>
                    <input
                      type="text"
                      className={inputClass}
                      placeholder="Ex: 20,00"
                      value={form.defaultSchoolTransferValue}
                      onChange={(e) => updateField('defaultSchoolTransferValue', e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Meses dos Vencimentos Padrão (opcional)</label>
                  <input
                    type="text"
                    className={inputClass}
                    placeholder="Ex: Março, Abril e Maio"
                    value={form.defaultInstallmentMonths}
                    onChange={(e) => updateField('defaultInstallmentMonths', e.target.value)}
                  />
                </div>
              </section>

              <section className={cardClass}>
                <h2 className="text-base font-bold text-patitour">4. Detalhes do Roteiro (Padrão)</h2>

                <div>
                  <label className={labelClass}>Atividades Inclusas (Descrição Padrão)</label>
                  <textarea
                    rows={3}
                    className={inputClass}
                    placeholder="Deixe em branco ou preencha um texto base..."
                    value={form.defaultActivitiesDescription}
                    onChange={(e) => updateField('defaultActivitiesDescription', e.target.value)}
                  />
                </div>

                <div>
                  <label className={labelClass}>Alimentação (Padrão)</label>
                  <textarea
                    rows={3}
                    className={inputClass}
                    placeholder="Deixe em branco ou preencha um texto base..."
                    value={form.defaultFoodDescription}
                    onChange={(e) => updateField('defaultFoodDescription', e.target.value)}
                  />
                </div>

                <div>
                  <label className={labelClass}>Observações do Roteiro (Padrão)</label>
                  <textarea
                    rows={3}
                    className={inputClass}
                    value={form.defaultRouteObservations}
                    onChange={(e) => updateField('defaultRouteObservations', e.target.value)}
                  />
                </div>
              </section>
            </div>

            {/* Coluna 2: Checklist e os 6 Boxes de Regras */}
            <div className="space-y-6">
              <section className={cardClass}>
                <div>
                  <h2 className="text-base font-bold text-patitour">5. Checklist de Inclusos (Padrão)</h2>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Você pode editar o texto direto em cada linha, adicionar ou remover itens.
                  </p>
                </div>

                <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                  {form.defaultIncludedItems.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        className={inputClass}
                        value={item}
                        onChange={(e) => handleEditChecklistItem(idx, e.target.value)}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setPendingDelete({
                            type: 'defaultChecklist',
                            index: idx,
                            label: item,
                          })
                        }
                        className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition shrink-0"
                        title="Remover item"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2 pt-2 border-t border-gray-100">
                  <input
                    type="text"
                    className={inputClass}
                    placeholder="Novo item padrão do checklist..."
                    value={newChecklistItem}
                    onChange={(e) => setNewChecklistItem(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddChecklistItem()}
                  />
                  <button
                    type="button"
                    onClick={handleAddChecklistItem}
                    className="px-4 py-2 bg-patitour text-white rounded-lg hover:bg-patitour-light text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Plus size={16} /> Adicionar
                  </button>
                </div>
              </section>

              <section className={cardClass}>
                <h2 className="text-base font-bold text-patitour">6. Boxes de Regras e Cancelamento</h2>

                <div>
                  <label className={labelClass}>Termos de Cancelamento</label>
                  <textarea
                    rows={8}
                    className={`${inputClass} text-xs leading-relaxed`}
                    value={form.defaultCancellationTerms}
                    onChange={(e) => updateField('defaultCancellationTerms', e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-purple-800 mb-1.5">
                    Box: Documentação Necessária
                  </label>
                  <textarea
                    rows={3}
                    className={`${inputClass} text-xs leading-relaxed`}
                    value={form.defaultDocumentationReq}
                    onChange={(e) => updateField('defaultDocumentationReq', e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-pink-800 mb-1.5">
                    Box: Pesquisa de Interesse (Urgente)
                  </label>
                  <textarea
                    rows={5}
                    className={`${inputClass} text-xs leading-relaxed`}
                    value={form.defaultInterestResearch}
                    onChange={(e) => updateField('defaultInterestResearch', e.target.value)}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-teal-800 mb-1.5">
                    Box: Política PCD
                  </label>
                  <textarea
                    rows={5}
                    className={`${inputClass} text-xs leading-relaxed`}
                    value={form.defaultPcdPolicy}
                    onChange={(e) => updateField('defaultPcdPolicy', e.target.value)}
                  />
                </div>

                <div>
                  <label className={labelClass}>Regras Gerais (Rodapé — 1 regra por linha)</label>
                  <textarea
                    rows={8}
                    className={`${inputClass} text-xs leading-relaxed`}
                    value={form.defaultGeneralRules}
                    onChange={(e) => updateField('defaultGeneralRules', e.target.value)}
                  />
                </div>

                <div>
                  <label className={labelClass}>Observações de Capacidade (Box Amarelo)</label>
                  <textarea
                    rows={3}
                    className={`${inputClass} text-xs leading-relaxed`}
                    value={form.defaultCapacityNotes}
                    onChange={(e) => updateField('defaultCapacityNotes', e.target.value)}
                  />
                </div>
              </section>
            </div>
          </div>
        )}

        {/* SEÇÃO 2: MODELOS DE ROTEIROS */}
        {activeSection === 'templates' && (
          <div className="space-y-6">
            <div className="bg-white border border-gray-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-patitour">Catálogo de Roteiros / Destinos</h2>
                <p className="text-xs text-gray-500 mt-1">
                  Cadastre destinos frequentes uma única vez para preencher propostas novas com 1 clique no editor.
                </p>
              </div>
              {!editingTemplate && (
                <button
                  type="button"
                  onClick={handleStartNewTemplate}
                  className="px-4 py-2.5 bg-patitour text-white rounded-lg hover:bg-patitour-light text-xs font-bold flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <Plus size={16} /> Novo Modelo de Roteiro
                </button>
              )}
            </div>

            {editingTemplate ? (
              <div className={cardClass}>
                <div className="flex items-center justify-between border-b border-gray-100 pb-4">
                  <h3 className="text-base font-bold text-gray-800">
                    {form.routeTemplates.some((t) => t.id === editingTemplate.id)
                      ? 'Editar Modelo de Roteiro'
                      : 'Novo Modelo de Roteiro'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingTemplate(null)}
                    className="text-xs font-semibold text-gray-500 hover:text-gray-800"
                  >
                    Cancelar
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={labelClass}>Nome do Modelo (ex: Fazendinha Integral)</label>
                    <input
                      type="text"
                      className={inputClass}
                      value={editingTemplate.name}
                      onChange={(e) =>
                        setEditingTemplate({ ...editingTemplate, name: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Destino na Proposta</label>
                    <input
                      type="text"
                      className={inputClass}
                      value={editingTemplate.destination}
                      onChange={(e) =>
                        setEditingTemplate({ ...editingTemplate, destination: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <label className={labelClass}>Saída</label>
                    <input
                      type="time"
                      className={inputClass}
                      value={editingTemplate.departureTime}
                      onChange={(e) =>
                        setEditingTemplate({ ...editingTemplate, departureTime: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Retorno</label>
                    <input
                      type="time"
                      className={inputClass}
                      value={editingTemplate.returnTime}
                      onChange={(e) =>
                        setEditingTemplate({ ...editingTemplate, returnTime: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Valor/Parcelamento Base</label>
                    <input
                      type="text"
                      className={inputClass}
                      placeholder="Ex: 3x R$ 130,00"
                      value={editingTemplate.pricePerStudent}
                      onChange={(e) =>
                        setEditingTemplate({ ...editingTemplate, pricePerStudent: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Formas de Pagamento</label>
                    <input
                      type="text"
                      className={inputClass}
                      value={editingTemplate.paymentMethods}
                      onChange={(e) =>
                        setEditingTemplate({ ...editingTemplate, paymentMethods: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className={labelClass}>Atividades Inclusas</label>
                    <textarea
                      rows={4}
                      className={inputClass}
                      value={editingTemplate.activitiesDescription}
                      onChange={(e) =>
                        setEditingTemplate({
                          ...editingTemplate,
                          activitiesDescription: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Alimentação</label>
                    <textarea
                      rows={4}
                      className={inputClass}
                      value={editingTemplate.foodDescription}
                      onChange={(e) =>
                        setEditingTemplate({ ...editingTemplate, foodDescription: e.target.value })
                      }
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Observações do Roteiro</label>
                    <textarea
                      rows={4}
                      className={inputClass}
                      value={editingTemplate.routeObservations}
                      onChange={(e) =>
                        setEditingTemplate({
                          ...editingTemplate,
                          routeObservations: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="space-y-3 pt-2 border-t border-gray-100">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-gray-700">
                      Checklist de Inclusos deste Roteiro ({editingTemplate.includedItems.length})
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingTemplate({
                          ...editingTemplate,
                          includedItems: [...form.defaultIncludedItems],
                        })
                      }
                      className="text-xs text-patitour font-semibold flex items-center gap-1 hover:underline"
                    >
                      <Copy size={13} /> Copiar Checklist Padrão
                    </button>
                  </div>

                  <div className="space-y-2 max-h-56 overflow-y-auto">
                    {editingTemplate.includedItems.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          className={inputClass}
                          value={item}
                          onChange={(e) => {
                            const next = [...editingTemplate.includedItems];
                            next[idx] = e.target.value;
                            setEditingTemplate({ ...editingTemplate, includedItems: next });
                          }}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setPendingDelete({
                              type: 'templateChecklist',
                              index: idx,
                              label: item,
                            })
                          }
                          className="p-2 text-gray-400 hover:text-red-600 rounded-lg"
                          title="Remover item"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="flex gap-2">
                    <input
                      type="text"
                      className={inputClass}
                      placeholder="Adicionar item específico para este roteiro..."
                      value={templateChecklistInput}
                      onChange={(e) => setTemplateChecklistInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && templateChecklistInput.trim()) {
                          setEditingTemplate({
                            ...editingTemplate,
                            includedItems: [
                              ...editingTemplate.includedItems,
                              templateChecklistInput.trim(),
                            ],
                          });
                          setTemplateChecklistInput('');
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (!templateChecklistInput.trim()) return;
                        setEditingTemplate({
                          ...editingTemplate,
                          includedItems: [
                            ...editingTemplate.includedItems,
                            templateChecklistInput.trim(),
                          ],
                        });
                        setTemplateChecklistInput('');
                      }}
                      className="px-4 py-2 bg-gray-800 text-white rounded-lg text-xs font-semibold whitespace-nowrap shrink-0"
                    >
                      Adicionar Item
                    </button>
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => setEditingTemplate(null)}
                    className="px-4 py-2 rounded-lg border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveTemplate}
                    disabled={saving}
                    className="px-5 py-2 rounded-lg bg-patitour text-white hover:bg-patitour-light text-xs font-bold flex items-center gap-2"
                  >
                    <Save size={15} /> Salvar Modelo na Nuvem
                  </button>
                </div>
              </div>
            ) : form.routeTemplates.length === 0 ? (
              <div className="bg-white border border-dashed border-gray-300 rounded-xl p-12 text-center">
                <MapPin size={36} className="mx-auto text-gray-300 mb-3" />
                <p className="text-sm font-semibold text-gray-700">Nenhum modelo de roteiro cadastrado ainda</p>
                <p className="text-xs text-gray-500 mt-1 mb-5">
                  Crie modelos como &quot;Fazendinha Pedagógica&quot; ou &quot;Museu do Ipiranga&quot; para preencher orçamentos em segundos.
                </p>
                <button
                  type="button"
                  onClick={handleStartNewTemplate}
                  className="px-4 py-2 bg-patitour text-white rounded-lg text-xs font-bold inline-flex items-center gap-2"
                >
                  <Plus size={15} /> Cadastrar Primeiro Roteiro
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {form.routeTemplates.map((tpl) => (
                  <div
                    key={tpl.id}
                    className="bg-white border border-gray-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-bold text-gray-900 text-sm">{tpl.name}</h3>
                          <p className="text-xs text-patitour font-medium mt-0.5">
                            {tpl.destination} · {tpl.departureTime} às {tpl.returnTime}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => setEditingTemplate(tpl)}
                            className="p-2 text-gray-500 hover:text-patitour hover:bg-patitour-lighter rounded-lg transition"
                            title="Editar modelo"
                          >
                            <Edit3 size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingDelete({
                                type: 'template',
                                id: tpl.id,
                                label: tpl.name,
                              })
                            }
                            className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                            title="Excluir modelo"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                      {tpl.pricePerStudent && (
                        <p className="text-xs text-gray-600 mt-2">
                          Valor base: <span className="font-semibold">{tpl.pricePerStudent}</span>
                        </p>
                      )}
                      <p className="text-xs text-gray-400 mt-1">
                        {tpl.includedItems.length} itens inclusos configurados
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SEÇÃO 3: CONTATOS DA EMPRESA */}
        {activeSection === 'company' && (
          <section className={`${cardClass} max-w-2xl`}>
            <div>
              <h2 className="text-base font-bold text-patitour">Contatos para Recebimento do Contrato</h2>
              <p className="text-xs text-gray-500 mt-1">
                Usados nos botões de &quot;Enviar p/ WhatsApp&quot; e &quot;Enviar p/ E-mail&quot; exibidos ao cliente após assinar o contrato.
              </p>
            </div>

            <div>
              <label className={labelClass}>WhatsApp da Patitour (somente números, com DDI 55 e DDD)</label>
              <input
                type="text"
                className={inputClass}
                placeholder="5519997474575"
                value={form.companyPhone}
                onChange={(e) => updateField('companyPhone', e.target.value.replace(/\D/g, ''))}
              />
            </div>

            <div>
              <label className={labelClass}>E-mail da Patitour</label>
              <input
                type="email"
                className={inputClass}
                placeholder="patitour.com.br@gmail.com"
                value={form.companyEmail}
                onChange={(e) => updateField('companyEmail', e.target.value)}
              />
            </div>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => handlePersist()}
                disabled={saving}
                className="px-5 py-2.5 bg-patitour text-white rounded-lg hover:bg-patitour-light text-xs font-bold inline-flex items-center gap-2"
              >
                {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                Salvar Contatos
              </button>
            </div>
          </section>
        )}
      </main>

      <ConfirmModal
        isOpen={Boolean(pendingDelete)}
        title={
          pendingDelete?.type === 'template'
            ? 'Excluir modelo de roteiro?'
            : 'Excluir item do checklist?'
        }
        message={
          pendingDelete?.type === 'template'
            ? `Tem certeza que deseja excluir o modelo "${pendingDelete.label}"?`
            : pendingDelete
              ? `Tem certeza que deseja excluir o item "${pendingDelete.label}"?`
              : ''
        }
        confirmLabel="Sim, excluir"
        onConfirm={() => {
          if (!pendingDelete) return;
          if (pendingDelete.type === 'defaultChecklist') {
            handleRemoveChecklistItem(pendingDelete.index);
          } else if (pendingDelete.type === 'templateChecklist' && editingTemplate) {
            setEditingTemplate({
              ...editingTemplate,
              includedItems: editingTemplate.includedItems.filter(
                (_, i) => i !== pendingDelete.index
              ),
            });
          } else if (pendingDelete.type === 'template') {
            handleDeleteTemplate(pendingDelete.id);
          }
          setPendingDelete(null);
        }}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
};
