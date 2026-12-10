
import React, { useState } from 'react';
import { ProposalData } from '../types';
import { SignaturePad } from './SignaturePad';
import { AlertTriangle, Download, Send, Mail, X, Copy, ExternalLink, ArrowLeft, ChevronDown, ChevronUp, Link as LinkIcon, Wallet, CheckCircle2, Loader2 } from 'lucide-react';
import { db } from '../firebase';
import { doc, updateDoc } from 'firebase/firestore';

interface ContractProps {
  data: ProposalData;
  onUpdateData?: (newData: ProposalData) => void;
  onSignatureSave: (data: string | null) => void;
  onDownloadPdf: () => void;
  id?: string;
  isSimulationMode?: boolean;
  companyPhone?: string;
  companyEmail?: string;
}

const DEFAULT_PHONE = "5519997474575"; 
const DEFAULT_EMAIL = "patitour.com.br@gmail.com";

export const PreviewContract: React.FC<ContractProps> = ({
  data,
  onUpdateData,
  onSignatureSave,
  onDownloadPdf,
  id = "contract-preview",
  isSimulationMode = false,
  companyPhone = DEFAULT_PHONE,
  companyEmail = DEFAULT_EMAIL,
}) => {
  const [showEmailOptions, setShowEmailOptions] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [hasSavedToCloud, setHasSavedToCloud] = useState(false);
  const today = new Date().toLocaleDateString('pt-BR');
  const activePhone = companyPhone || DEFAULT_PHONE;
  const activeEmail = companyEmail || DEFAULT_EMAIL;

  const handleBankingChange = (field: string, value: string) => {
    if (onUpdateData) {
      onUpdateData({
        ...data,
        bankingDetails: {
          ...data.bankingDetails,
          [field]: value
        }
      });
    }
  };

  const handleConfirmAndSave = async () => {
    if (!data.id) return alert("Erro: ID da proposta não encontrado.");
    if (!data.signatureBase64) return alert("Por favor, assine antes de confirmar.");

    setIsSaving(true);
    try {
      const docRef = doc(db, "proposals", data.id);
      const { id: _, ...dataToSave } = data;
      await updateDoc(docRef, {
        "status": "signed",
        "data.signatureBase64": data.signatureBase64,
        "data.bankingDetails": data.bankingDetails,
        "data.clientConfirmedAt": new Date().toISOString()
      });
      setHasSavedToCloud(true);
      alert("Contrato assinado com sucesso! Ele foi movido para a pasta 'Assinados' no sistema Patitour.");
    } catch (e) {
      console.error(e);
      alert("Erro ao salvar assinatura na nuvem. Você ainda pode baixar o PDF e enviar manualmente.");
    } finally {
      setIsSaving(false);
    }
  };

  const SectionTitle = ({ number, title }: { number: string, title: string }) => (
    <div className="flex items-center gap-3 mb-4 mt-6">
      <div className="w-1.5 h-6 bg-patitour"></div>
      <h3 className="font-bold text-gray-800 text-sm uppercase">{number}. {title}</h3>
    </div>
  );

  const getMessageData = () => {
    const subject = `CONTRATO ASSINADO - ${data.schoolName || 'Cliente'}`;
    const body = `Olá Equipe Patitour,

Estou enviando em anexo o meu contrato devidamente preenchido e assinado.

Escola: ${data.schoolName || ''}
Responsável: ${data.coordinatorName || ''}
Destino: ${data.logistics.destination || ''}

Atenciosamente,
${data.coordinatorName || 'Cliente'}`;
    return { subject, body };
  };

  const handleWhatsApp = () => {
    const text = `Olá Patitour! Segue em anexo o contrato assinado referente ao passeio.
Escola: ${data.schoolName || 'N/A'}
Turma: ${data.grade || 'N/A'}
Destino: ${data.logistics.destination || 'N/A'}
Assinado por: ${data.coordinatorName || 'Cliente'}`;
    const encodedText = encodeURIComponent(text);
    const whatsappUrl = `https://wa.me/${activePhone}?text=${encodedText}`;
    window.open(whatsappUrl, '_blank');
  };

  const handleGmailWeb = () => {
    const { subject, body } = getMessageData();
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${activeEmail}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.open(gmailUrl, '_blank');
  };

  const handleDefaultEmailApp = () => {
    const { subject, body } = getMessageData();
    const mailtoUrl = `mailto:${activeEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailtoUrl;
  };

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(activeEmail);
    alert('E-mail copiado!');
  };

  const inputStyle = "w-full bg-transparent border-b border-gray-300 focus:border-patitour outline-none text-[11px] py-1 font-medium transition-colors placeholder:text-gray-300";

  return (
    <div className="flex flex-col gap-6 bg-gray-100 pb-20 relative min-h-full">
      <div id={id} className="a4-screen text-xs leading-relaxed relative bg-white flex flex-col font-sans text-gray-700 shadow-xl">
        <header className="flex items-center justify-between gap-4 mb-8 pb-4 border-b-2 border-patitour">
          <img
            src="/logo-patitour-verde.png"
            alt="Patitour - Turismo Pedagógico e Experiências"
            className="h-20 w-20 object-contain shrink-0"
            referrerPolicy="no-referrer"
          />
          <div className="text-right">
            <h1 className="text-xl font-bold text-patitour uppercase tracking-wide">Contrato de Prestação de Serviços</h1>
            <p className="text-gray-500 text-[10px] uppercase tracking-widest mt-0.5">Patitour Turismo Pedagógico</p>
            <p className="text-gray-400 text-[9px] mt-1">Ref. Proposta Comercial Nº {data.proposalNumber}</p>
          </div>
        </header>

        <div className="space-y-4 text-justify">
          <p className="mb-6 leading-relaxed">
            Pelo presente instrumento particular, de um lado <strong>PATITOUR TURISMO PEDAGÓGICO</strong>, e de outro lado <strong>{data.schoolName || '____________________'}</strong>, representada por <strong>{data.coordinatorName || '____________________'}</strong>, doravante denominada CONTRATANTE, têm entre si justo e contratado o seguinte:
          </p>

          <SectionTitle number="1" title="DO OBJETO E DATA" />
          <div className="bg-gray-50 p-4 rounded-sm">
            <p>
              O presente contrato tem por objeto a prestação de serviços de turismo pedagógico para o destino <strong>{data.logistics.destination || '____________________'}</strong>, 
              a ser realizado na data de <strong>{data.logistics.travelDate || '___/___/_____'}</strong>.
            </p>
          </div>

          <SectionTitle number="2" title="DOS SERVIÇOS E ROTEIRO" />
          <div className="bg-gray-50/50 p-4 rounded-sm space-y-4 text-justify">
              <div>
                <strong className="text-patitour block mb-1">Itens Inclusos (Checklist):</strong>
                <ul className="list-disc pl-4 space-y-0.5 text-gray-600">
                  {data.includedItems.map((item, i) => (<li key={i}>{item}</li>))}
                </ul>
              </div>
              {data.activitiesDescription && (
                <div>
                  <strong className="text-patitour block mb-1">Descrição das Atividades:</strong>
                  <p className="text-gray-600">{data.activitiesDescription}</p>
                </div>
              )}
              {data.foodDescription && (
                <div>
                  <strong className="text-patitour block mb-1">Alimentação:</strong>
                  <p className="text-gray-600">{data.foodDescription}</p>
                </div>
              )}
              {data.routeObservations && (
                <div>
                  <strong className="text-patitour block mb-1">Observações do Roteiro:</strong>
                  <p className="text-gray-600">{data.routeObservations}</p>
                </div>
              )}
          </div>

          <SectionTitle number="3" title="DO VALOR E PAGAMENTO" />
          <div className="space-y-3 pl-2">
            <p>O valor acordado por aluno é de <strong>{data.financial.pricePerStudent || 'R$ ____'}</strong>.</p>
            <p><strong>Condições:</strong> {data.financial.paymentMethods}.</p>
            {data.financial.installments.length > 0 && (<p><strong>Vencimentos:</strong> {data.financial.installments.join(', ')}.</p>)}
            <div className="mt-4 bg-[#EFF6FF] border-l-4 border-blue-500 p-4 text-blue-900 rounded-r-sm text-justify">
              <strong className="block text-blue-700 mb-1">Política de Encerramento:</strong>
              {data.financial.paymentPolicy}
            </div>
          </div>

          <SectionTitle number="4" title="CANCELAMENTO E DESISTÊNCIA" />
          <div className="bg-[#FFF8F0] border border-orange-100 rounded-lg p-5 text-[#7C2D12] text-[10px] leading-relaxed whitespace-pre-line text-justify">
            {data.cancellationTerms}
          </div>

          <SectionTitle number="5" title="DOCUMENTAÇÃO E NORMAS" />
          <div className="space-y-3">
              <div className="bg-[#F5F3FF] border-l-4 border-purple-500 p-3 rounded-r-sm text-justify">
                <strong className="block text-[#5B21B6] mb-1 uppercase text-[10px]">DOCUMENTAÇÃO:</strong>
                {data.documentationReq}
              </div>
              <div className="bg-[#FFF0F5] border-l-4 border-pink-500 p-3 rounded-r-sm text-justify">
                <strong className="block text-[#9D174D] mb-1 uppercase text-[10px]">PESQUISA:</strong>
                {data.interestResearch}
              </div>
          </div>

          <SectionTitle number="6" title="ATENÇÃO!!" />
          <div className="pl-4">
            <ul className="list-disc space-y-2 text-gray-600 text-[10px] marker:text-orange-500 text-justify">
              {data.generalRules.split('\n').filter(l => l.trim()).map((line, idx) => (<li key={idx}>{line}</li>))}
            </ul>
          </div>

          {data.showInvestmentSection && (
            <>
              <SectionTitle number="7" title="DO INVESTIMENTO" />
              <div className="space-y-4 text-justify mb-8">
                <p>O investimento por aluno será de <strong>R$ {data.investmentValuePerStudent || '____'}</strong>, pago em parcelas nos meses de <strong> {data.installmentMonths || '____________'}</strong>.</p>
                <p>Haverá um repasse de <strong>R$ {data.schoolTransferValue || '____'}</strong> por aluno ao Colégio.</p>
                <div className="border border-gray-200 rounded-lg overflow-hidden mt-6 bg-white shadow-sm" data-html2pdf-ignore="false">
                  <div className="bg-gray-50 p-2 border-b border-gray-100 flex items-center gap-2">
                    <Wallet size={14} className="text-patitour" />
                    <span className="font-bold text-[10px] uppercase text-gray-600 tracking-tight">DADOS BANCÁRIOS / PIX</span>
                  </div>
                  <div className="p-4 grid grid-cols-2 gap-x-6 gap-y-4">
                    <div className="col-span-2 md:col-span-1">
                      <label className="block text-[9px] uppercase font-bold text-gray-400 mb-0.5">Recebedor</label>
                      <input type="text" className={inputStyle} value={data.bankingDetails.recipientName} onChange={e => handleBankingChange('recipientName', e.target.value)} />
                    </div>
                    <div className="col-span-2 md:col-span-1">
                      <label className="block text-[9px] uppercase font-bold text-gray-400 mb-0.5">Chave PIX</label>
                      <input type="text" className={inputStyle} value={data.bankingDetails.pixKey} onChange={e => handleBankingChange('pixKey', e.target.value)} />
                    </div>
                    <div>
                      <label className="block text-[9px] uppercase font-bold text-gray-400 mb-0.5">Banco</label>
                      <input type="text" className={inputStyle} value={data.bankingDetails.bank} onChange={e => handleBankingChange('bank', e.target.value)} />
                    </div>
                    <div>
                      <label className="block text-[9px] uppercase font-bold text-gray-400 mb-0.5">Agência/Conta</label>
                      <div className="flex gap-2">
                        <input type="text" className={inputStyle} value={data.bankingDetails.agency} onChange={e => handleBankingChange('agency', e.target.value)} />
                        <input type="text" className={inputStyle} value={data.bankingDetails.accountNumber} onChange={e => handleBankingChange('accountNumber', e.target.value)} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          <div className="mt-12 pt-8 text-center">
              <p className="italic text-gray-500 mb-8 text-sm">E por estarem assim justos e contratados, assinam o presente.</p>
              <p className="font-bold text-lg mb-12">Data: {today}</p>
              <div className="grid grid-cols-2 gap-12 items-end">
                <div className="flex flex-col items-center">
                    <div className="mb-1 h-16 flex items-end">
                      <span className="font-handwriting text-4xl text-patitour transform -rotate-1 block">Patitour</span>
                    </div>
                    <div className="border-t border-gray-800 w-full pt-2">
                      <p className="font-bold uppercase text-[10px]">PATITOUR TURISMO PEDAGÓGICO</p>
                    </div>
                </div>
                <div className="flex flex-col items-center">
                    <div className="h-16 mb-1 flex items-end justify-center w-full">
                      {data.signatureBase64 ? (
                          <img src={data.signatureBase64} alt="Assinatura" className="max-h-full" />
                      ) : (
                          <div className="w-full text-center text-[10px] text-gray-300 italic border-b border-gray-200 pb-2">
                            (Aguardando assinatura digital abaixo)
                          </div>
                      )}
                    </div>
                    <div className="border-t border-gray-800 w-full pt-2">
                      <p className="font-bold uppercase text-[10px]">{data.coordinatorName || 'Contratante'}</p>
                    </div>
                </div>
              </div>
          </div>
        </div>
      </div>

      <div className="max-w-[800px] mx-auto w-full p-6 space-y-8" data-html2pdf-ignore="true">
        <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-200">
           <div className="flex items-center gap-3 mb-4">
              <div className="bg-patitour text-white w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm shadow-sm">1</div>
              <h3 className="font-bold text-gray-800 text-lg">Assinatura Digital</h3>
           </div>
           <SignaturePad onSave={onSignatureSave} initialData={data.signatureBase64} />
           
           {data.signatureBase64 && !hasSavedToCloud && (
             <button 
               onClick={handleConfirmAndSave}
               disabled={isSaving}
               className="w-full mt-4 bg-patitour hover:bg-patitour-light text-white font-bold py-4 rounded-xl shadow-lg flex items-center justify-center gap-3 transition-all active:scale-95 disabled:opacity-50"
             >
               {isSaving ? <Loader2 className="animate-spin" /> : <CheckCircle2 />}
               {isSaving ? "Salvando..." : "Confirmar e Salvar no Sistema Patitour"}
             </button>
           )}

           {hasSavedToCloud && (
             <div className="mt-4 bg-green-50 text-green-700 p-4 rounded-xl flex items-center gap-3 font-bold text-sm border border-green-100 animate-in fade-in">
               <CheckCircle2 size={24}/> Assinatura Gravada na Nuvem! Siga para o próximo passo.
             </div>
           )}
        </div>

        {(data.signatureBase64 || hasSavedToCloud) && (
          <div className="animate-in slide-in-from-bottom-4">
             <div className="flex items-center gap-3 mb-6">
                <div className="bg-patitour text-white w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm shadow-sm">2</div>
                <h3 className="font-bold text-gray-800 text-lg">Finalizar e Enviar Cópia</h3>
             </div>
             
             <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <button onClick={onDownloadPdf} className="flex flex-col items-center justify-center gap-3 bg-white border border-gray-200 hover:border-patitour p-6 rounded-xl transition-all group">
                  <Download size={32} className="text-patitour group-hover:scale-110"/>
                  <span className="font-bold text-gray-700 text-sm">Baixar PDF Assinado</span>
                </button>
                <button onClick={() => setShowEmailOptions(!showEmailOptions)} className="flex flex-col items-center justify-center gap-3 bg-orange-50 border border-transparent hover:border-orange-200 p-6 rounded-xl transition-all group">
                  <Mail size={32} className="text-orange-500 group-hover:scale-110"/>
                  <span className="font-bold text-orange-600 text-sm">Enviar p/ E-mail</span>
                </button>
                <button onClick={handleWhatsApp} className="flex flex-col items-center justify-center gap-3 bg-green-50 border border-transparent hover:border-green-200 p-6 rounded-xl transition-all group">
                  <Send size={32} className="text-green-600 group-hover:scale-110"/>
                  <span className="font-bold text-green-700 text-sm">Enviar p/ WhatsApp</span>
                </button>
             </div>

             {showEmailOptions && (
                <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-md mb-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
                        <button onClick={handleGmailWeb} className="bg-[#EA4335] text-white font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-3">
                          <Mail size={18} /> Gmail (Web)
                        </button>
                        <button onClick={handleDefaultEmailApp} className="bg-white border-2 border-blue-500 text-blue-600 font-bold py-3 px-4 rounded-lg flex items-center justify-center gap-3">
                          <ExternalLink size={18} /> App Padrão
                        </button>
                    </div>
                    <button onClick={handleCopyEmail} className="text-xs text-gray-400 w-full text-center hover:text-patitour">
                      Copiar e-mail: {activeEmail}
                    </button>
                </div>
             )}
          </div>
        )}
      </div>
    </div>
  );
};
