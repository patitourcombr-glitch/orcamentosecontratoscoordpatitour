
import React, { useState } from 'react';
import { ProposalData } from '../types';
import { Button } from './ui/Button';
import { Plus, Trash2, Calendar, Save, FolderOpen, Copy, RotateCcw, Check, FilePlus, Share2, Link as LinkIcon, FileText, FileSignature } from 'lucide-react';
import { 
  TEXT_CANCELLATION, 
  TEXT_DOCUMENTATION, 
  TEXT_RESEARCH, 
  TEXT_PCD, 
  TEXT_GENERAL_RULES, 
  TEXT_CAPACITY 
} from '../constants';

const DEFAULT_ITEMS_LOCAL = [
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

interface EditorProps {
  data: ProposalData;
  onChange: (newData: ProposalData) => void;
  onSave: (asNew?: boolean) => void;
  onNew: () => void;
  onOpenSaved: () => void;
  onCopyLink: (mode: 'proposal' | 'contract') => void;
}

export const Editor: React.FC<EditorProps> = ({ data, onChange, onSave, onNew, onOpenSaved, onCopyLink }) => {
  const [newItem, setNewItem] = useState('');
  const [restoreFeedback, setRestoreFeedback] = useState<string | null>(null);
  const [showShareOptions, setShowShareOptions] = useState(false);
  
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

  const handleNestedChange = (parent: 'logistics' | 'financial' | 'bankingDetails', field: string, value: any) => {
    onChange({
      ...data,
      [parent]: {
        ...data[parent],
        [field]: value
      }
    });
  };

  const handleAddInstallment = () => {
    handleNestedChange('financial', 'installments', [...data.financial.installments, '']);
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
        includedItems: [...data.includedItems, newItem]
      });
      setNewItem('');
    }
  };

  const handleRemoveItem = (index: number) => {
    const newItems = [...data.includedItems];
    newItems.splice(index, 1);
    onChange({
      ...data,
      includedItems: newItems
    });
  };

  const handleRestoreList = () => {
    onChange({ ...data, includedItems: [...DEFAULT_ITEMS_LOCAL] });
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

  const TextBlock = ({ 
    label, 
    value, 
    field, 
    defaultText, 
    colorClass = "text-gray-700",
    heightClass = "min-h-[100px]"
  }: { 
    label: string, 
    value: string, 
    field: keyof ProposalData, 
    defaultText: string,
    colorClass?: string,
    heightClass?: string
  }) => (
    <div className="mb-6 group">
      <div className="flex justify-between items-end mb-1">
        <label className={`text-sm font-semibold ${colorClass}`}>{label}</label>
        <button 
           type="button" 
           onClick={() => handleRestoreText(field, defaultText)}
           className="text-[10px] text-gray-400 hover:text-patitour flex items-center gap-1 transition-colors px-2 py-0.5 rounded hover:bg-gray-100"
        >
           {restoreFeedback === field ? <Check size={10} className="text-green-600"/> : <RotateCcw size={10}/>}
           {restoreFeedback === field ? 'Restaurado' : 'Restaurar'}
        </button>
      </div>
      <textarea 
        className={`w-full p-3 border border-gray-300 rounded-lg text-xs leading-relaxed focus:ring-1 focus:ring-patitour outline-none resize-none ${heightClass}`}
        value={value}
        onChange={e => handleChange(field, e.target.value)}
      />
    </div>
  );

  const sectionTitleStyle = "text-lg font-bold text-patitour border-l-4 border-patitour pl-3 mb-6 mt-2";
  const labelStyle = "block text-sm font-semibold text-gray-700 mb-1";
  const inputStyle = "w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:ring-1 focus:ring-patitour focus:border-patitour outline-none transition-shadow";
  const textareaStyle = "w-full p-2.5 border border-gray-300 rounded-lg text-sm focus:ring-1 focus:ring-patitour focus:border-patitour outline-none min-h-[80px] resize-none";

  return (
    <div className="h-full flex flex-col bg-white border-r shadow-xl overflow-hidden">
      <div className="bg-white p-4 border-b border-gray-200 flex justify-between items-center shadow-sm shrink-0 z-20 gap-2">
        <div className="flex gap-1">
          <Button type="button" variant="secondary" onClick={onNew} title="Nova Proposta" icon={<FilePlus size={18}/>} className="px-2.5" />
          <Button type="button" variant="secondary" onClick={onOpenSaved} title="Minhas Propostas" icon={<FolderOpen size={18}/>} className="px-2.5" />
          <Button type="button" onClick={() => onSave(false)} title={data.id ? "Atualizar" : "Salvar"} icon={<Save size={18}/>} className="px-2.5" />
          <Button type="button" variant="outline" onClick={() => onSave(true)} title="Salvar como Cópia" icon={<Copy size={18}/>} className="px-2.5" />
        </div>
        
        <div className="relative">
          <Button 
            type="button" 
            variant="outline" 
            className="text-xs py-1.5 border-dashed" 
            onClick={() => setShowShareOptions(!showShareOptions)} 
            icon={<Share2 size={14}/>}
          >
            Links
          </Button>

          {showShareOptions && (
            <div className="absolute right-0 mt-2 w-56 bg-white border border-gray-200 rounded-lg shadow-xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2">
              <div className="p-2 flex flex-col gap-1">
                 <button 
                  onClick={() => { onCopyLink('proposal'); setShowShareOptions(false); }}
                  className="flex items-center gap-2 w-full p-2.5 text-left text-xs hover:bg-patitour-lighter text-gray-700 rounded transition-colors"
                 >
                   <FileText size={14} className="text-patitour"/> Link da Proposta Comercial
                 </button>
                 <button 
                  onClick={() => { onCopyLink('contract'); setShowShareOptions(false); }}
                  className="flex items-center gap-2 w-full p-2.5 text-left text-xs hover:bg-patitour-lighter text-gray-700 rounded transition-colors"
                 >
                   <FileSignature size={14} className="text-orange-600"/> Link Direto p/ Contrato
                 </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="p-6 space-y-8 overflow-y-auto scroll-smooth pb-20">
        
        <section>
          <h3 className={sectionTitleStyle}>Informações Básicas</h3>
          
          <div className="grid grid-cols-2 gap-4 mb-4">
             <div>
                <label className={labelStyle}>Nº Proposta</label>
                <input type="text" className={inputStyle} value={data.proposalNumber} onChange={e => handleChange('proposalNumber', e.target.value)} />
             </div>
             <div>
                <label className={labelStyle}>Validade da Proposta</label>
                <input 
                  type="text" 
                  className={inputStyle}
                  value={data.validityDate} 
                  onChange={e => handleDateChange('validityDate', e.target.value)} 
                  placeholder="DD/MM/AAAA" 
                  maxLength={10}
                />
             </div>
          </div>
          
          <div className="mb-4">
            <label className={labelStyle}>Escola / Grupo</label>
            <input type="text" className={inputStyle} placeholder="Ex: Colégio Saber" value={data.schoolName} onChange={e => handleChange('schoolName', e.target.value)} />
          </div>

          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className={labelStyle}>Ano / Série</label>
              <input type="text" className={inputStyle} placeholder="Ex: 5º Ano B" value={data.grade} onChange={e => handleChange('grade', e.target.value)} />
            </div>
            <div>
               <label className={labelStyle}>Nome Coord. (Responsável)</label>
               <input type="text" className={inputStyle} placeholder="Quem vai assinar?" value={data.coordinatorName} onChange={e => handleChange('coordinatorName', e.target.value)} />
            </div>
          </div>

          <div className="mb-4">
              <label className={labelStyle}>Nome do Cliente (Contato)</label>
              <input type="text" className={inputStyle} placeholder="Ex: Prof. Maria Silva" value={data.clientName} onChange={e => handleChange('clientName', e.target.value)} />
          </div>

          <div className="mb-4">
            <label className={labelStyle}>Destino</label>
            <input type="text" className={inputStyle} placeholder="Ex: Fazendinha Pedagógica" value={data.logistics.destination} onChange={e => handleNestedChange('logistics', 'destination', e.target.value)} />
          </div>

          <div className="grid grid-cols-3 gap-4">
             <div className="col-span-1">
                <label className={labelStyle}>Data da Viagem</label>
                <input 
                  type="text" 
                  className={inputStyle}
                  placeholder="DD/MM/AAAA" 
                  value={data.logistics.travelDate} 
                  onChange={e => handleDateChange('travelDate', e.target.value, 'logistics')} 
                  maxLength={10}
                />
             </div>
             <div className="col-span-1">
                <label className={labelStyle}>Saída (h)</label>
                <input type="time" className={inputStyle} value={data.logistics.departureTime} onChange={e => handleNestedChange('logistics', 'departureTime', e.target.value)} />
             </div>
             <div className="col-span-1">
                <label className={labelStyle}>Retorno (h)</label>
                <input type="time" className={inputStyle} value={data.logistics.returnTime} onChange={e => handleNestedChange('logistics', 'returnTime', e.target.value)} />
             </div>
          </div>
        </section>


        <section>
          <h3 className={sectionTitleStyle}>Orçamento & Pagamento</h3>
          
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <label className={labelStyle}>Nº Estimado de Alunos</label>
              <input type="number" className={inputStyle} placeholder="Ex: 40" value={data.financial.studentCount} onChange={e => handleNestedChange('financial', 'studentCount', e.target.value)} />
            </div>
            <div>
              <label className={labelStyle}>Valor/Parcelamento</label>
              <input type="text" className={inputStyle} placeholder="Ex: 3x R$ 120,00" value={data.financial.pricePerStudent} onChange={e => handleNestedChange('financial', 'pricePerStudent', e.target.value)} />
            </div>
          </div>

          <div className="mb-4">
            <label className={labelStyle}>Formas de Pagamento</label>
            <input type="text" className={inputStyle} value={data.financial.paymentMethods} onChange={e => handleNestedChange('financial', 'paymentMethods', e.target.value)} />
          </div>
          
          <div className="mb-4">
            <label className={labelStyle}>Datas das Parcelas</label>
            <div className="space-y-3 mb-2">
              {data.financial.installments.map((inst, index) => (
                <div key={index} className="flex items-center gap-2">
                   <span className="text-sm font-bold text-gray-500 w-6 text-right">{index + 1}ª:</span>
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
                    onClick={() => handleRemoveInstallment(index)}
                    className="text-red-400 hover:text-red-600 p-2"
                   >
                     <Trash2 size={16}/>
                   </button>
                </div>
              ))}
            </div>
            <button 
              type="button"
              onClick={handleAddInstallment}
              className="w-full py-2 border-2 border-dashed border-green-300 rounded-lg text-patitour font-medium text-sm hover:bg-patitour-lighter transition flex items-center justify-center gap-2"
            >
              <Calendar size={16}/> Adicionar Parcela
            </button>
          </div>

          <div className="mb-4">
             <label className={labelStyle}>Política de Pagamento (20 dias)</label>
             <textarea 
                className={textareaStyle}
                value={data.financial.paymentPolicy} 
                onChange={e => handleNestedChange('financial', 'paymentPolicy', e.target.value)} 
             />
          </div>

          <div className="mb-4">
             <label className={labelStyle}>Link de Pagamento</label>
             <div className="relative">
                <input 
                  type="text" 
                  className={`${inputStyle} pl-3`} 
                  value={data.financial.paymentLink} 
                  onChange={e => handleNestedChange('financial', 'paymentLink', e.target.value)} 
                  placeholder="https://pagamento.patitour.com.br/..." 
                />
             </div>
          </div>
        </section>

        <section className="bg-orange-50/30 p-4 rounded-xl border border-orange-100 shadow-inner">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold text-orange-800">7. Investimento & Repasse</h3>
            <button 
              type="button" 
              onClick={() => handleChange('showInvestmentSection', !data.showInvestmentSection)}
              className={`p-1.5 rounded-full transition-colors ${data.showInvestmentSection ? 'text-patitour' : 'text-gray-300'}`}
            >
              {data.showInvestmentSection ? <Check className="bg-patitour text-white rounded-full p-1" size={24}/> : <Plus size={24}/>}
            </button>
          </div>
          
          <div className={`space-y-4 transition-all duration-300 ${data.showInvestmentSection ? 'opacity-100' : 'opacity-30 pointer-events-none'}`}>
             <div className="grid grid-cols-2 gap-4">
               <div>
                  <label className={labelStyle}>Investimento/Aluno (R$)</label>
                  <input type="text" className={inputStyle} placeholder="Ex: 450,00" value={data.investmentValuePerStudent} onChange={e => handleChange('investmentValuePerStudent', e.target.value)} />
               </div>
               <div>
                  <label className={labelStyle}>Repasse Escola (R$)</label>
                  <input type="text" className={inputStyle} placeholder="Ex: 20,00" value={data.schoolTransferValue} onChange={e => handleChange('schoolTransferValue', e.target.value)} />
               </div>
             </div>
             <div>
                <label className={labelStyle}>Meses dos Vencimentos</label>
                <input type="text" className={inputStyle} placeholder="Ex: Março, Abril e Maio" value={data.installmentMonths} onChange={e => handleChange('installmentMonths', e.target.value)} />
             </div>
             <div className="bg-white/60 p-3 rounded-lg border border-dashed border-orange-200">
                <p className="text-[10px] text-orange-600 font-medium italic">Nota: Os dados bancários do recebedor serão preenchidos pelo coordenador diretamente no link do contrato.</p>
             </div>
          </div>
        </section>

        <section>
          <h3 className={sectionTitleStyle}>Detalhes do Roteiro</h3>
          
          <div className="mb-4">
            <label className={labelStyle}>Atividades Inclusas (Descrição)</label>
            <textarea className={textareaStyle} value={data.activitiesDescription} onChange={e => handleChange('activitiesDescription', e.target.value)} placeholder="Descreva o que ficou definido..." />
          </div>
          
          <div className="mb-4">
            <label className={labelStyle}>Alimentação</label>
            <textarea className={textareaStyle} value={data.foodDescription} onChange={e => handleChange('foodDescription', e.target.value)} placeholder="Descrição das refeições..." />
          </div>
          
          <div className="mb-4">
            <label className={labelStyle}>Observações do Roteiro</label>
            <textarea className={textareaStyle} value={data.routeObservations} onChange={e => handleChange('routeObservations', e.target.value)} placeholder="Detalhes extras sobre a logística ou roteiro..." />
          </div>
        </section>


        <section className="bg-white rounded-lg pt-2">
          <div className="flex justify-between items-center mb-4 border-l-4 border-patitour pl-3">
             <h3 className="text-lg font-bold text-gray-800">Checklist de Inclusos</h3>
             <button 
               type="button" 
               onClick={handleRestoreList}
               className={`
                 text-xs px-3 py-1.5 rounded-full flex items-center gap-1.5 transition-all shadow-sm active:scale-95 font-medium
                 ${restoreFeedback === 'list' ? 'bg-green-100 text-green-700' : 'bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-patitour'}
               `}
             >
               {restoreFeedback === 'list' ? <><Check size={14}/> Restaurado!</> : <><RotateCcw size={14}/> Restaurar Padrão</>}
             </button>
          </div>
          
          <div className="border border-gray-200 rounded-lg overflow-hidden mb-4 shadow-sm">
             <div className="max-h-[300px] overflow-y-auto bg-white p-1">
               {data.includedItems.length === 0 && <div className="text-center py-8 text-gray-400 text-sm italic">Lista vazia.</div>}
               {data.includedItems.map((item, index) => (
                  <div key={index} className="flex items-start gap-3 p-3 hover:bg-green-50/50 border-b border-gray-100 last:border-0 transition-colors group">
                    <div className="mt-0.5 shrink-0 text-patitour"><div className="bg-patitour text-white rounded-full p-0.5 shadow-sm"><Check size={12} strokeWidth={3} /></div></div>
                    <span className="text-sm text-gray-700 flex-1 leading-snug">{item}</span>
                    <button type="button" onClick={() => handleRemoveItem(index)} className="text-gray-300 hover:text-red-500 transition-colors p-1 rounded hover:bg-red-50"><Trash2 size={16} /></button>
                  </div>
               ))}
             </div>
          </div>

          <div className="flex gap-2">
            <input 
              type="text" 
              className="flex-1 p-3 border border-gray-300 rounded-lg text-sm focus:ring-1 focus:ring-patitour outline-none shadow-sm" 
              placeholder="Adicionar item personalizado..."
              value={newItem}
              onChange={e => setNewItem(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleAddItem()}
            />
            <button type="button" onClick={handleAddItem} className="bg-patitour hover:bg-patitour-light active:bg-patitour-dark text-white rounded-lg px-4 flex items-center justify-center shadow transition-all"><Plus size={24}/></button>
          </div>
        </section>

        <section>
          <h3 className={sectionTitleStyle}>Regras e Cancelamento</h3>
          
          <TextBlock 
            label="Termos de Cancelamento" 
            value={data.cancellationTerms} 
            field="cancellationTerms" 
            defaultText={TEXT_CANCELLATION}
            heightClass="min-h-[200px]"
            colorClass="text-gray-800"
          />

          <TextBlock 
            label="Box: Documentação Necessária" 
            value={data.documentationReq} 
            field="documentationReq" 
            defaultText={TEXT_DOCUMENTATION}
            colorClass="text-purple-700"
          />

          <TextBlock 
            label="Box: Pesquisa de Interesse (Urgente)" 
            value={data.interestResearch} 
            field="interestResearch" 
            defaultText={TEXT_RESEARCH}
            heightClass="min-h-[150px]"
            colorClass="text-pink-700"
          />

          <TextBlock 
            label="Box: Política PCD" 
            value={data.pcdPolicy} 
            field="pcdPolicy" 
            defaultText={TEXT_PCD}
            heightClass="min-h-[150px]"
            colorClass="text-teal-700"
          />

          <TextBlock 
            label="Regras Gerais (Rodapé)" 
            value={data.generalRules} 
            field="generalRules" 
            defaultText={TEXT_GENERAL_RULES}
            heightClass="min-h-[250px]"
            colorClass="text-gray-800"
          />

          <TextBlock 
            label="Observações de Capacidade (Rodapé)" 
            value={data.capacityNotes} 
            field="capacityNotes" 
            defaultText={TEXT_CAPACITY}
            colorClass="text-gray-800"
          />

        </section>

      </div>
    </div>
  );
};
