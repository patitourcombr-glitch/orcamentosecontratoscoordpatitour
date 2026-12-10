import React from 'react';
import { ProposalData } from '../types';
import { 
  Check, Shield, GraduationCap, Bus, Clock, Calendar, Users, 
  AlertTriangle, Award, Smile, MessageCircle,
  Flag, Utensils, MapPin
} from 'lucide-react';

interface PreviewProps {
  data: ProposalData;
  id?: string;
}

export const PreviewProposal: React.FC<PreviewProps> = ({ data, id = "proposal-preview" }) => {
  // Função para quebrar o texto de regras em lista
  const renderGeneralRulesList = (text: string) => {
    return text.split('\n').filter(line => line.trim().length > 0).map((line, index) => (
      <li key={index} className="flex items-start gap-2 mb-2 text-gray-700 leading-snug">
        <span className="mt-1.5 w-1.5 h-1.5 bg-gray-400 rounded-full shrink-0"></span>
        <span>{line}</span>
      </li>
    ));
  };

  const today = new Date().toLocaleDateString('pt-BR');

  return (
    <div id={id} className="a4-screen text-xs leading-relaxed relative bg-white font-sans text-gray-700 flex flex-col min-h-[297mm]">
      
      <div className="flex-1">
        {/* ================= HEADER ================= */}
        <header className="flex justify-between items-center mb-6 border-b-2 border-patitour pb-4">
          <div className="flex items-center">
            <img
              src="/logo-patitour-verde.png"
              alt="Patitour - Turismo Pedagógico e Experiências"
              className="h-24 w-24 object-contain"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="text-right">
            <div className="text-lg font-bold text-patitour uppercase mb-1">Proposta Nº {data.proposalNumber}</div>
            <div className="text-gray-500 text-[10px]">Proposta Comercial</div>
            <div className="text-gray-500 text-[10px]">Emissão: {today}</div>
            <div className="text-patitour font-bold text-[10px] mt-0.5">Validade: {data.validityDate}</div>
          </div>
        </header>

        {/* ================= CLIENT INFO (RESTAURADO) ================= */}
        {(data.schoolName || data.clientName || data.grade) && (
          <div className="flex justify-between items-end mb-8 bg-gray-50 p-4 rounded-lg border-l-4 border-patitour">
            <div>
                <div className="text-[10px] text-gray-500 uppercase font-bold mb-1">Instituição de Ensino</div>
                <div className="text-xl font-bold text-gray-800 leading-none">{data.schoolName || 'Nome da Escola'}</div>
            </div>
            <div className="text-right">
                <div className="text-[10px] text-gray-500 uppercase font-bold mb-1">Responsável / Turma</div>
                <div className="text-sm font-medium text-gray-700">
                  {data.clientName || 'Nome do Contato'} 
                  {data.grade && <span className="mx-2 text-gray-300">|</span>}
                  {data.grade && <span className="text-patitour font-bold">{data.grade}</span>}
                </div>
            </div>
          </div>
        )}

        <div className="space-y-6">
          
          {/* ================= DESTINO ================= */}
          {/* Removido data.activitiesDescription daqui */}
          <div>
            <h2 className="text-3xl font-bold text-patitour mb-2">{data.logistics.destination || 'Destino da Viagem'}</h2>
          </div>

          {/* ================= GRID LOGÍSTICO (VERDE CLARO) ================= */}
          <div className="grid grid-cols-4 bg-[#F2F7F0] rounded-lg border border-[#E0EBE0] overflow-hidden shadow-sm">
            <div className="p-4 border-r border-[#E0EBE0]">
              <div className="flex items-center gap-2 text-gray-500 font-bold mb-1 uppercase text-[10px] tracking-wider">
                <Calendar size={14} className="text-patitour"/> DATA PRETENDIDA
              </div>
              <div className="text-sm font-bold text-gray-800">{data.logistics.travelDate || 'A definir'}</div>
            </div>
            <div className="p-4 border-r border-[#E0EBE0]">
              <div className="flex items-center gap-2 text-gray-500 font-bold mb-1 uppercase text-[10px] tracking-wider">
                <Clock size={14} className="text-patitour"/> SAÍDA
              </div>
              <div className="text-sm font-bold text-gray-800">{data.logistics.departureTime}</div>
            </div>
            <div className="p-4 border-r border-[#E0EBE0]">
              <div className="flex items-center gap-2 text-gray-500 font-bold mb-1 uppercase text-[10px] tracking-wider">
                <Clock size={14} className="text-patitour"/> RETORNO
              </div>
              <div className="text-sm font-bold text-gray-800">{data.logistics.returnTime}</div>
            </div>
            <div className="p-4">
              <div className="flex items-center gap-2 text-gray-500 font-bold mb-1 uppercase text-[10px] tracking-wider">
                <Users size={14} className="text-patitour"/> ALUNOS (ESTIMADO)
              </div>
              <div className="text-sm font-bold text-gray-800">{data.financial.studentCount || '---'}</div>
            </div>
          </div>

          {/* ================= INCLUSOS ================= */}
          <div>
            <h3 className="text-patitour font-bold uppercase text-xs mb-3 pl-1">Incluso em nossos serviços</h3>
            <ul className="grid grid-cols-2 gap-x-8 gap-y-3">
              {data.includedItems.map((item, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <div className="mt-0.5 text-patitour shrink-0">
                    <div className="border border-patitour rounded-full p-0.5">
                      <Check size={10} strokeWidth={3} />
                    </div>
                  </div>
                  <span className="text-gray-600 text-sm leading-snug">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* ================= DETALHES DO ROTEIRO, ALIMENTAÇÃO E OBS (NOVA SEÇÃO) ================= */}
          <div className="space-y-4 border-t border-gray-100 pt-6">
             {data.activitiesDescription && (
                <div>
                   <h4 className="flex items-center gap-2 font-bold text-patitour text-xs uppercase mb-1">
                      <Flag size={14} /> Atividades Inclusas
                   </h4>
                   <div className="text-gray-600 text-sm pl-6 whitespace-pre-line">{data.activitiesDescription}</div>
                </div>
             )}

             {data.foodDescription && (
                <div>
                   <h4 className="flex items-center gap-2 font-bold text-patitour text-xs uppercase mb-1">
                      <Utensils size={14} /> Alimentação
                   </h4>
                   <div className="text-gray-600 text-sm pl-6 whitespace-pre-line">{data.foodDescription}</div>
                </div>
             )}

             {data.routeObservations && (
                <div>
                   <h4 className="flex items-center gap-2 font-bold text-patitour text-xs uppercase mb-1">
                      <MapPin size={14} /> Observações do Roteiro
                   </h4>
                   <div className="text-gray-600 text-sm pl-6 whitespace-pre-line">{data.routeObservations}</div>
                </div>
             )}
          </div>

          {/* ================= POR QUE ESCOLHER A PATITOUR (6 ITENS) ================= */}
          <div>
            <h3 className="text-patitour font-bold uppercase text-xs mb-3 pl-1 mt-10">Por que escolher a Patitour?</h3>
            <div className="grid grid-cols-3 gap-4">
                {/* Item 1 */}
                <div className="border border-gray-100 rounded-lg p-3 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-2 mb-2">
                      <Award className="text-patitour" size={20}/>
                      <div className="font-bold text-[10px] uppercase text-patitour leading-tight">+ 20 ANOS DE MERCADO</div>
                  </div>
                  <div className="text-[10px] text-gray-500 leading-tight">Especializados em turismo pedagógico com mais de 20 anos de experiência.</div>
                </div>
                {/* Item 2 */}
                <div className="border border-gray-100 rounded-lg p-3 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-2 mb-2">
                      <Shield className="text-patitour" size={20}/>
                      <div className="font-bold text-[10px] uppercase text-patitour leading-tight">SEGURANÇA TOTAL</div>
                  </div>
                  <div className="text-[10px] text-gray-500 leading-tight">Monitores treinados, primeiros socorros e seguro viagem individual.</div>
                </div>
                {/* Item 3 */}
                <div className="border border-gray-100 rounded-lg p-3 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-2 mb-2">
                      <GraduationCap className="text-patitour" size={20}/>
                      <div className="font-bold text-[10px] uppercase text-patitour leading-tight">PEDAGÓGICO REAL</div>
                  </div>
                  <div className="text-[10px] text-gray-500 leading-tight">Roteiros desenhados como extensão da sala de aula (Alinhado à BNCC).</div>
                </div>
                {/* Item 4 */}
                <div className="border border-gray-100 rounded-lg p-3 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-2 mb-2">
                      <Bus className="text-patitour" size={20}/>
                      <div className="font-bold text-[10px] uppercase text-patitour leading-tight">FROTA QUALIFICADA</div>
                  </div>
                  <div className="text-[10px] text-gray-500 leading-tight">Transporte executivo vistoriado, com ar-condicionado e conforto.</div>
                </div>
                {/* Item 5 */}
                <div className="border border-gray-100 rounded-lg p-3 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-2 mb-2">
                      <Smile className="text-patitour" size={20}/>
                      <div className="font-bold text-[10px] uppercase text-patitour leading-tight">ZERO TRABALHO P/ ESCOLA</div>
                  </div>
                  <div className="text-[10px] text-gray-500 leading-tight">Cuidamos dos agendamentos, financeiro e burocracia.</div>
                </div>
                {/* Item 6 */}
                <div className="border border-gray-100 rounded-lg p-3 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-2 mb-2">
                      <MessageCircle className="text-patitour" size={20}/>
                      <div className="font-bold text-[10px] uppercase text-patitour leading-tight">SUPORTE ÀS FAMÍLIAS</div>
                  </div>
                  <div className="text-[10px] text-gray-500 leading-tight">Canal de atendimento direto para tirar dúvidas dos pais e responsáveis.</div>
                </div>
            </div>
          </div>

          {/* ================= INVESTIMENTO ================= */}
          <div className="mt-4">
            <div className="bg-[#F2F7F0] border border-[#E0EBE0] rounded-t-lg p-6 text-center">
              <div className="text-patitour font-bold uppercase tracking-widest text-xs mb-2">INVESTIMENTO (POR ALUNO)</div>
              <div className="text-4xl font-bold text-gray-400 mb-4">{data.financial.pricePerStudent || 'A calcular'}</div>
              <div className="border-t border-[#D0E0D0] w-2/3 mx-auto my-3"></div>
              <div className="font-bold text-patitour text-sm">PAGAMENTO: <span className="text-gray-700 font-normal">{data.financial.paymentMethods}</span></div>
              {data.financial.installments.length > 0 && (
                  <div className="flex justify-center gap-4 mt-2">
                     {data.financial.installments.map((inst, idx) => (
                        <div key={idx} className="bg-white border border-gray-200 px-3 py-1 rounded text-[10px] font-medium text-gray-600 shadow-sm">
                           <span className="font-bold text-patitour mr-1">{idx + 1}ª:</span> {inst}
                        </div>
                     ))}
                  </div>
              )}
            </div>
            {/* Caixa Azul de Aviso e Link */}
            <div className="bg-[#EFF6FF] border border-blue-100 rounded-b-lg p-4 text-center text-blue-900 text-xs font-medium leading-relaxed">
              <div className="mb-2 whitespace-pre-line">{data.financial.paymentPolicy}</div>
              {data.financial.paymentLink && (
                 <div className="font-bold text-blue-900">
                    Link de pagamento: <a href={data.financial.paymentLink.startsWith('http') ? data.financial.paymentLink : `https://${data.financial.paymentLink}`} target="_blank" rel="noopener noreferrer" className="underline">{data.financial.paymentLink}</a>
                 </div>
              )}
            </div>
          </div>

          {/* ================= BLOCOS DE TEXTO JURÍDICO / AVISOS ================= */}
          <div className="space-y-4 pt-4">
            
            {/* CANCELAMENTO (BEGE/LARANJA) */}
            <div className="bg-[#FFF8F0] border border-orange-100 rounded-lg p-5">
                <h4 className="text-[#9C4221] font-bold text-xs uppercase mb-3">TERMOS DE CANCELAMENTO E DESISTÊNCIA</h4>
                <div className="text-[#7C2D12] text-[10px] whitespace-pre-line leading-relaxed">
                  {data.cancellationTerms}
                </div>
            </div>

            {/* PESQUISA (ROSA) */}
            <div className="bg-[#FFF0F5] border border-pink-100 rounded-lg p-5">
                <div className="text-[#9D174D] text-[10px] whitespace-pre-line leading-relaxed font-medium">
                  {data.interestResearch}
                </div>
            </div>

            {/* DOCUMENTAÇÃO (ROXO) */}
            <div className="bg-[#F5F3FF] border border-purple-100 rounded-lg p-4">
                <div className="text-[#5B21B6] text-xs font-medium">
                  {data.documentationReq}
                </div>
            </div>

            {/* PCD (VERDE ÁGUA/TEAL) */}
            <div className="bg-[#F0FDFA] border border-teal-100 rounded-lg p-4">
                <div className="text-[#115E59] text-[10px] leading-relaxed whitespace-pre-line">
                  {data.pcdPolicy}
                </div>
            </div>

            {/* CAPACIDADE (AMARELO) */}
            <div className="bg-[#FEFCE8] border border-yellow-200 rounded-lg p-4 text-center">
                <div className="text-[#854D0E] text-xs font-bold">
                  {data.capacityNotes}
                </div>
            </div>

            {/* REGRAS GERAIS (ATENÇÃO - LISTA) */}
            <div className="pt-4 pb-2">
              <h4 className="flex items-center gap-2 text-gray-800 font-bold text-xs uppercase mb-3 border-t border-dashed border-gray-300 pt-4">
                <AlertTriangle size={14} className="text-orange-500"/> ATENÇÃO!!
              </h4>
              <ul className="text-[10px]">
                {renderGeneralRulesList(data.generalRules)}
              </ul>
            </div>

          </div>
        </div>
      </div>

      {/* Rodapé Final */}
      <div className="text-center pt-8 pb-4 border-t border-gray-100 mt-8">
         <div className="text-patitour font-bold text-sm mb-1">Patitour Turismo Pedagógico</div>
         <div className="text-gray-400 text-xs italic">Transformando viagens em aprendizado e memórias inesquecíveis.</div>
      </div>

    </div>
  );
};