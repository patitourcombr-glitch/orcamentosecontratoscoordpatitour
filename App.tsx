
import React, { useState, useEffect } from 'react';
import { Editor } from './components/Editor';
import { PreviewProposal } from './components/PreviewProposal';
import { PreviewContract } from './components/PreviewContract';
import { SavedProposalsModal } from './components/SavedProposalsModal';
import { Login } from './components/Login';
import { ProposalData } from './types';
import { getInitialProposalData } from './constants';
import { FileText, FileSignature, Download, Edit, ArrowLeft, LogOut, CloudUpload, Loader2 } from 'lucide-react';
import { db } from './firebase';
import { collection, addDoc, getDocs, doc, updateDoc, query, orderBy, limit, getDoc, onSnapshot } from 'firebase/firestore';

type Tab = 'editor' | 'proposal' | 'contract';

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [data, setData] = useState<ProposalData>(getInitialProposalData());
  const [activeTab, setActiveTab] = useState<Tab>('editor');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSimulationMode, setIsSimulationMode] = useState(false);
  const [migrating, setMigrating] = useState(false);
  const [loadingData, setLoadingData] = useState(false);

  useEffect(() => {
    const authStatus = sessionStorage.getItem('patitour_authenticated');
    if (authStatus === 'true') {
      setIsAuthenticated(true);
      checkAndMigrateData();
    }
    loadFromUrl();
  }, []);

  // Monitoramento em tempo real (Real-time) do documento ativo
  useEffect(() => {
    if (data.id) {
      const unsubscribe = onSnapshot(doc(db, "proposals", data.id), (docSnap) => {
        if (docSnap.exists()) {
          const docData = docSnap.data();
          const remoteData = docData.data;

          setData(prev => {
            // Verificação inteligente para evitar sobrescrever o que o admin está digitando agora
            // Só atualizamos o estado local se houver mudança na assinatura ou dados bancários vindo da nuvem
            // ou se estivermos em modo de simulação (cliente visualizando).
            const signatureChanged = remoteData.signatureBase64 !== prev.signatureBase64;
            const bankingChanged = JSON.stringify(remoteData.bankingDetails) !== JSON.stringify(prev.bankingDetails);
            
            if (isSimulationMode || signatureChanged || bankingChanged) {
              return { 
                ...prev, 
                ...remoteData, 
                id: docSnap.id 
              };
            }
            return prev;
          });
        }
      }, (error) => {
        console.error("Erro no listener de tempo real:", error);
      });

      return () => unsubscribe();
    }
  }, [data.id, isSimulationMode]);

  const loadFromUrl = async () => {
    const searchParams = new URLSearchParams(window.location.search);
    const id = searchParams.get('id');
    const mode = searchParams.get('mode');
    const sharedData = searchParams.get('d'); // Legado

    if (id) {
      setLoadingData(true);
      try {
        const docRef = doc(db, "proposals", id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const docData = docSnap.data();
          setData({ ...docData.data, id: docSnap.id });
          if (mode === 'contract' || mode === 'proposal') {
            setActiveTab(mode as Tab);
            setIsSimulationMode(true);
          }
        }
      } catch (e) {
        console.error("Erro ao carregar ID:", e);
      } finally {
        setLoadingData(false);
        setAuthLoading(false);
      }
    } else if (sharedData) {
      // Suporte para links antigos em Base64
      try {
        const decoded = JSON.parse(decodeURIComponent(atob(sharedData)));
        setData(decoded);
        if (mode === 'contract' || mode === 'proposal') {
          setActiveTab(mode as Tab);
          setIsSimulationMode(true);
        }
      } catch (e) { console.error(e); }
      setAuthLoading(false);
    } else {
      setAuthLoading(false);
    }
  };

  const getNextGlobalNumber = async () => {
    try {
      const q = query(collection(db, "proposals"), orderBy("data.proposalNumber", "desc"), limit(1));
      const querySnapshot = await getDocs(q);
      const year = new Date().getFullYear();
      let nextNum = 101;

      if (!querySnapshot.empty) {
        const lastDoc = querySnapshot.docs[0].data();
        const lastPropNum = lastDoc.data.proposalNumber;
        const parts = lastPropNum.split('.');
        if (parts.length > 1) {
          nextNum = parseInt(parts[1]) + 1;
        }
      }
      return `${year}.${nextNum}`;
    } catch (e) {
      return `${new Date().getFullYear()}.101`;
    }
  };

  const handleNewProposal = async () => {
    if (confirm('Deseja criar uma nova proposta?')) {
      const nextNum = await getNextGlobalNumber();
      const newData = getInitialProposalData();
      newData.proposalNumber = nextNum;
      setData(newData);
      setActiveTab('editor');
    }
  };

  const checkAndMigrateData = async () => {
    const savedLocal = localStorage.getItem('patitour_proposals');
    if (savedLocal) {
      try {
        const items = JSON.parse(savedLocal);
        if (Array.isArray(items) && items.length > 0) {
          if (confirm(`Sincronizar ${items.length} propostas locais com a nuvem?`)) {
            setMigrating(true);
            const proposalsRef = collection(db, "proposals");
            for (const item of items) {
              const { id: _, ...cleanData } = item.data;
              await addDoc(proposalsRef, {
                name: item.name,
                date: item.date,
                data: cleanData,
                status: cleanData.signatureBase64 ? 'signed' : 'draft',
                migrated: true,
                ownerId: "patitour_master",
                createdAt: new Date().toISOString()
              });
            }
            localStorage.removeItem('patitour_proposals');
          }
        }
      } catch (e) { console.error(e); } finally { setMigrating(false); }
    }
  };

  const handleSave = async (asNew = false) => {
    // Sincronização automática do nome do arquivo baseada no conteúdo da proposta
    const automaticName = `${data.schoolName || 'Nova Proposta'} - ${data.logistics.destination || 'Sem destino'}`;
    let nameToSave = automaticName;
    
    // Apenas solicitamos um nome manual se estiver "Salvando como Cópia"
    // para permitir que o usuário diferencie os arquivos manualmente se desejar.
    if (asNew) {
      const promptedName = prompt("Nome desta nova cópia no sistema:", automaticName);
      if (promptedName === null) return;
      nameToSave = promptedName || automaticName;
    }

    try {
      const { id: currentId, ...dataToSave } = data;
      if (data.id && !asNew) {
        const docRef = doc(db, "proposals", data.id);
        await updateDoc(docRef, {
          name: automaticName, // Sempre atualiza o nome conforme a escola/destino digitados
          date: new Date().toLocaleDateString('pt-BR'),
          data: { ...dataToSave, updatedAt: new Date().toISOString() }
        });
        alert('Atualizado na nuvem!');
      } else {
        const proposalsRef = collection(db, "proposals");
        const docRef = await addDoc(proposalsRef, {
          name: nameToSave,
          date: new Date().toLocaleDateString('pt-BR'),
          data: dataToSave,
          status: 'draft',
          createdAt: new Date().toISOString(),
          ownerId: "patitour_master"
        });
        setData({ ...data, id: docRef.id });
        alert('Salvo na nuvem com sucesso!');
      }
    } catch (e) {
      console.error(e);
      alert('Erro ao salvar no Firebase.');
    }
  };

  const generatePDF = () => {
    const mode = activeTab === 'contract' ? 'contract' : 'proposal';
    const elementId = mode === 'proposal' ? 'proposal-preview' : 'contract-preview';
    const element = document.getElementById(elementId);
    if (!element || !window.html2pdf) return;
    window.scrollTo(0, 0);
    const opt = {
      margin: 0,
      filename: `Patitour-${mode}-${data.schoolName || 'Proposta'}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, scrollY: 0 },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };
    window.html2pdf().set(opt).from(element).save();
  };

  if (authLoading || loadingData) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-gray-50 text-patitour">
        <Loader2 size={48} className="animate-spin mb-4" />
        <p className="font-bold animate-pulse uppercase tracking-widest text-xs">Carregando Patitour Cloud...</p>
      </div>
    );
  }

  if (!isAuthenticated && !isSimulationMode) {
    return <Login onLoginSuccess={() => setIsAuthenticated(true)} />;
  }

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-gray-100">
      {migrating && (
        <div className="fixed inset-0 bg-patitour/90 backdrop-blur-md z-[100] flex items-center justify-center text-white">
          <div className="flex flex-col items-center gap-4">
            <CloudUpload size={48} className="animate-bounce" />
            <p className="font-bold text-lg">Sincronizando com a Nuvem...</p>
          </div>
        </div>
      )}

      <SavedProposalsModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onLoad={(d) => { setData(d); setIsModalOpen(false); setActiveTab('editor'); }} 
      />

      {!isSimulationMode && (
        <div className="bg-patitour text-white flex justify-between items-center shadow-md z-20 px-4">
          <div className="flex gap-4 md:hidden overflow-x-auto no-scrollbar">
            <button onClick={() => setActiveTab('editor')} className={`py-4 px-2 flex items-center gap-2 text-[10px] uppercase font-bold ${activeTab === 'editor' ? 'border-b-4 border-white' : 'opacity-60'}`}>
              <Edit size={14}/> Editar
            </button>
            <button onClick={() => setActiveTab('proposal')} className={`py-4 px-2 flex items-center gap-2 text-[10px] uppercase font-bold ${activeTab === 'proposal' ? 'border-b-4 border-white' : 'opacity-60'}`}>
              <FileText size={14}/> Proposta
            </button>
            <button onClick={() => setActiveTab('contract')} className={`py-4 px-2 flex items-center gap-2 text-[10px] uppercase font-bold ${activeTab === 'contract' ? 'border-b-4 border-white' : 'opacity-60'}`}>
              <FileSignature size={14}/> Contrato
            </button>
          </div>
          <div className="hidden md:block py-4">
             <span className="font-black tracking-tighter text-2xl">PATITOUR</span>
          </div>
          <button onClick={() => { sessionStorage.removeItem('patitour_authenticated'); setIsAuthenticated(false); }} className="py-2 px-4 rounded-lg bg-white/10 hover:bg-white/20 transition flex items-center gap-2 text-xs font-bold">
             <LogOut size={16}/> <span className="hidden md:inline">Sair</span>
          </button>
        </div>
      )}

      <div className="flex flex-1 overflow-hidden relative">
        {!isSimulationMode && (
          <div className={`w-full md:w-[400px] lg:w-[450px] bg-white h-full z-10 transition-transform duration-300 absolute md:relative border-r ${activeTab === 'editor' ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
            <Editor 
              data={data} 
              onChange={setData} 
              onSave={handleSave} 
              onNew={handleNewProposal} 
              onOpenSaved={() => setIsModalOpen(true)} 
              onCopyLink={(mode) => {
                if (!data.id) return alert('Salve a proposta na nuvem antes de gerar o link!');
                const url = `${window.location.origin}${window.location.pathname}?id=${data.id}&mode=${mode}`;
                navigator.clipboard.writeText(url);
                alert('Link curto copiado!');
              }} 
            />
          </div>
        )}

        <div className="flex-1 bg-gray-200 h-full overflow-y-auto flex flex-col items-center pt-8 pb-20 relative">
          {!isSimulationMode && (
            <div className="hidden md:flex bg-white p-1.5 rounded-xl shadow-lg gap-1 mb-6 sticky top-4 z-30 border border-gray-100">
              <button onClick={() => setActiveTab('proposal')} className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-xs font-bold transition-all ${activeTab === 'proposal' ? 'bg-patitour text-white' : 'hover:bg-gray-100 text-gray-500'}`}>
                <FileText size={16} /> Proposta
              </button>
              <button onClick={() => setActiveTab('contract')} className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-xs font-bold transition-all ${activeTab === 'contract' ? 'bg-patitour text-white' : 'hover:bg-gray-100 text-gray-500'}`}>
                <FileSignature size={16} /> Contrato
              </button>
              <div className="w-[1px] bg-gray-200 mx-1"></div>
              <button onClick={generatePDF} className="flex items-center gap-2 px-6 py-2.5 rounded-lg text-xs font-bold bg-gray-900 text-white hover:bg-black transition-all">
                <Download size={16} /> PDF
              </button>
            </div>
          )}

          <div className="shadow-2xl mb-12">
            {activeTab === 'contract' ? (
              <PreviewContract 
                data={data} 
                onUpdateData={setData} 
                onSignatureSave={(sig) => setData(prev => ({ ...prev, signatureBase64: sig }))} 
                onDownloadPdf={generatePDF}
                isSimulationMode={isSimulationMode}
              />
            ) : (
              <PreviewProposal data={data} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default App;
