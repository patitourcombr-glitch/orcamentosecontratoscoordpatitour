import React, { useEffect, useState } from 'react';
import { Editor } from './components/Editor';
import { PreviewProposal } from './components/PreviewProposal';
import { PreviewContract } from './components/PreviewContract';
import { SavedProposalsModal } from './components/SavedProposalsModal';
import { Login } from './components/Login';
import { AdminPanel } from './components/AdminPanel';
import { AdminDefaults, ProposalData, ProposalStatus } from './types';
import { getFactoryAdminDefaults, getInitialProposalData } from './constants';
import {
  buildCleanDuplicateProposal,
  fetchAdminDefaults,
} from './utils/proposalHelpers';
import {
  CheckCircle2,
  CloudUpload,
  Download,
  Edit,
  FileSignature,
  FileText,
  Loader2,
  LogOut,
  Sliders,
} from 'lucide-react';
import { db } from './firebase';
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
} from 'firebase/firestore';

type Tab = 'editor' | 'proposal' | 'contract';

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [adminDefaults, setAdminDefaults] = useState<AdminDefaults>(getFactoryAdminDefaults());
  const [data, setData] = useState<ProposalData>(getInitialProposalData());
  const [activeDocStatus, setActiveDocStatus] = useState<ProposalStatus>('draft');
  const [isSignedLocked, setIsSignedLocked] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('editor');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSimulationMode, setIsSimulationMode] = useState(false);
  const [migrating, setMigrating] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [routeHash, setRouteHash] = useState<string>(() => window.location.hash);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3200);
  };

  useEffect(() => {
    const onHashChange = () => setRouteHash(window.location.hash);
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const authStatus = sessionStorage.getItem('patitour_authenticated');
    if (authStatus === 'true') {
      setIsAuthenticated(true);
      checkAndMigrateData();
    }
    initApp();
  }, []);

  const initApp = async () => {
    const loadedDefaults = await fetchAdminDefaults();
    setAdminDefaults(loadedDefaults);

    const searchParams = new URLSearchParams(window.location.search);
    const hasUrlDoc = Boolean(searchParams.get('id') || searchParams.get('d'));
    if (!hasUrlDoc) {
      setData((prev) => {
        if (!prev.id && !prev.schoolName && !prev.logistics.destination) {
          return getInitialProposalData(loadedDefaults);
        }
        return prev;
      });
    }

    await loadFromUrl();
  };

  // Monitoramento em tempo real (Real-time) do documento ativo
  useEffect(() => {
    if (data.id) {
      const unsubscribe = onSnapshot(
        doc(db, 'proposals', data.id),
        (docSnap) => {
          if (docSnap.exists()) {
            const docData = docSnap.data();
            const remoteData = docData.data as ProposalData;
            const remoteStatus = (docData.status as ProposalStatus) || (remoteData.signatureBase64 ? 'signed' : 'draft');

            if (remoteStatus === 'signed' && !isSimulationMode) {
              setActiveDocStatus('signed');
            }

            setData((prev) => {
              const signatureChanged = remoteData.signatureBase64 !== prev.signatureBase64;
              const bankingChanged =
                JSON.stringify(remoteData.bankingDetails) !== JSON.stringify(prev.bankingDetails);

              if (isSimulationMode || signatureChanged || bankingChanged) {
                return {
                  ...prev,
                  ...remoteData,
                  id: docSnap.id,
                };
              }
              return prev;
            });
          }
        },
        (error) => {
          console.error('Erro no listener de tempo real:', error);
        }
      );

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
        const docRef = doc(db, 'proposals', id);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const docData = docSnap.data();
          const loadedStatus: ProposalStatus =
            docData.status || (docData.data?.signatureBase64 ? 'signed' : 'draft');
          setData({ ...docData.data, id: docSnap.id });
          setActiveDocStatus(loadedStatus);
          setIsSignedLocked(loadedStatus === 'signed');
          if (mode === 'contract' || mode === 'proposal') {
            setActiveTab(mode as Tab);
            setIsSimulationMode(true);
          }
        }
      } catch (e) {
        console.error('Erro ao carregar ID:', e);
      } finally {
        setLoadingData(false);
        setAuthLoading(false);
      }
    } else if (sharedData) {
      try {
        const decoded = JSON.parse(decodeURIComponent(atob(sharedData)));
        setData(decoded);
        if (mode === 'contract' || mode === 'proposal') {
          setActiveTab(mode as Tab);
          setIsSimulationMode(true);
        }
      } catch (e) {
        console.error(e);
      }
      setAuthLoading(false);
    } else {
      setAuthLoading(false);
    }
  };

  const getNextGlobalNumber = async () => {
    try {
      const q = query(
        collection(db, 'proposals'),
        orderBy('data.proposalNumber', 'desc'),
        limit(1)
      );
      const querySnapshot = await getDocs(q);
      const year = new Date().getFullYear();
      let nextNum = 101;

      if (!querySnapshot.empty) {
        const lastDoc = querySnapshot.docs[0].data();
        const lastPropNum = lastDoc.data?.proposalNumber || '';
        const parts = String(lastPropNum).split('.');
        if (parts.length > 1 && !Number.isNaN(parseInt(parts[1], 10))) {
          nextNum = parseInt(parts[1], 10) + 1;
        }
      }
      return `${year}.${nextNum}`;
    } catch (e) {
      return `${new Date().getFullYear()}.101`;
    }
  };

  const handleNewProposal = async () => {
    const nextNum = await getNextGlobalNumber();
    const newData = getInitialProposalData(adminDefaults);
    newData.proposalNumber = nextNum;
    setData(newData);
    setActiveDocStatus('draft');
    setIsSignedLocked(false);
    setActiveTab('editor');
    showToast(`Nova proposta ${nextNum} iniciada com os padrões atuais.`);
  };

  const checkAndMigrateData = async () => {
    const savedLocal = localStorage.getItem('patitour_proposals');
    if (savedLocal) {
      try {
        const items = JSON.parse(savedLocal);
        if (Array.isArray(items) && items.length > 0) {
          if (confirm(`Sincronizar ${items.length} propostas locais com a nuvem?`)) {
            setMigrating(true);
            const proposalsRef = collection(db, 'proposals');
            for (const item of items) {
              const { id: _, ...cleanData } = item.data;
              await addDoc(proposalsRef, {
                name: item.name,
                date: item.date,
                data: cleanData,
                status: cleanData.signatureBase64 ? 'signed' : 'draft',
                migrated: true,
                ownerId: 'patitour_master',
                createdAt: new Date().toISOString(),
              });
            }
            localStorage.removeItem('patitour_proposals');
          }
        }
      } catch (e) {
        console.error(e);
      } finally {
        setMigrating(false);
      }
    }
  };

  const handleSave = async () => {
    const automaticName = `${data.schoolName || 'Nova Proposta'} - ${
      data.logistics.destination || 'Sem destino'
    }`;

    try {
      const { id: _currentId, ...dataToSave } = data;
      const assignedNumber =
        !data.id && data.proposalNumber === 'Aguardando...'
          ? await getNextGlobalNumber()
          : data.proposalNumber;

      const finalPayload = {
        ...dataToSave,
        proposalNumber: assignedNumber,
        updatedAt: new Date().toISOString(),
      };

      if (data.id) {
        const docRef = doc(db, 'proposals', data.id);
        await updateDoc(docRef, {
          name: automaticName,
          date: new Date().toLocaleDateString('pt-BR'),
          data: finalPayload,
        });
        setData((prev) => ({ ...prev, proposalNumber: assignedNumber }));
        showToast('Proposta atualizada na nuvem!');
      } else {
        const proposalsRef = collection(db, 'proposals');
        const docRef = await addDoc(proposalsRef, {
          name: automaticName,
          date: new Date().toLocaleDateString('pt-BR'),
          data: finalPayload,
          status: 'draft',
          createdAt: new Date().toISOString(),
          ownerId: 'patitour_master',
        });
        setData({ ...finalPayload, id: docRef.id });
        setActiveDocStatus('draft');
        setIsSignedLocked(false);
        showToast(`Salvo na nuvem (${assignedNumber})!`);
      }
    } catch (e) {
      console.error(e);
      showToast('Erro ao salvar no Firebase.', 'error');
    }
  };

  const handleDuplicate = async (sourceData: ProposalData = data) => {
    try {
      const nextNum = await getNextGlobalNumber();
      const cleanCopy = buildCleanDuplicateProposal(
        sourceData,
        nextNum,
        adminDefaults.defaultValidityDays
      );

      const copyName = `${cleanCopy.schoolName || 'Nova Proposta'} - ${
        cleanCopy.logistics.destination || 'Sem destino'
      } (Cópia)`;

      const { id: _unused, ...cleanPayload } = cleanCopy;
      const docRef = await addDoc(collection(db, 'proposals'), {
        name: copyName,
        date: new Date().toLocaleDateString('pt-BR'),
        data: cleanPayload,
        status: 'draft',
        createdAt: new Date().toISOString(),
        ownerId: 'patitour_master',
      });

      setData({ ...cleanCopy, id: docRef.id });
      setActiveDocStatus('draft');
      setIsSignedLocked(false);
      setActiveTab('editor');
      showToast(`Cópia limpa criada (${nextNum}) sem assinatura antiga!`);
    } catch (e) {
      console.error(e);
      showToast('Erro ao duplicar proposta.', 'error');
    }
  };

  const handleCopyLink = async (
    targetId: string | undefined,
    mode: 'proposal' | 'contract',
    currentStatus: ProposalStatus = activeDocStatus
  ) => {
    if (!targetId) {
      showToast('Salve a proposta na nuvem antes de gerar o link.', 'error');
      return;
    }

    const url = `${window.location.origin}${window.location.pathname}?id=${targetId}&mode=${mode}`;
    await navigator.clipboard.writeText(url);

    if (currentStatus === 'draft') {
      try {
        await updateDoc(doc(db, 'proposals', targetId), { status: 'sent' });
        if (targetId === data.id) {
          setActiveDocStatus('sent');
        }
      } catch (e) {
        console.warn('Não foi possível atualizar status para enviado:', e);
      }
    }

    showToast(
      mode === 'proposal' ? 'Link da Proposta copiado!' : 'Link do Contrato copiado!'
    );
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
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
    };
    window.html2pdf().set(opt).from(element).save();
  };

  const handleLogout = () => {
    sessionStorage.removeItem('patitour_authenticated');
    setIsAuthenticated(false);
  };

  const isAdminRoute = !isSimulationMode && routeHash.startsWith('#/admin');

  if (authLoading || loadingData) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-gray-50 text-patitour">
        <Loader2 size={48} className="animate-spin mb-4" />
        <p className="font-bold animate-pulse uppercase tracking-widest text-xs">
          Carregando Patitour Cloud...
        </p>
      </div>
    );
  }

  if (!isAuthenticated && !isSimulationMode) {
    return (
      <Login
        subtitle={isAdminRoute ? 'Painel Administrativo' : 'Acesso Restrito'}
        onLoginSuccess={() => setIsAuthenticated(true)}
      />
    );
  }

  if (isAdminRoute) {
    return (
      <AdminPanel
        defaults={adminDefaults}
        onDefaultsSaved={(updated) => {
          setAdminDefaults(updated);
          if (!data.id && !data.schoolName && !data.logistics.destination) {
            setData(getInitialProposalData(updated));
          }
        }}
        onBackToGenerator={() => {
          window.location.hash = '';
        }}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-gray-100">
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-[120] px-4 py-3 rounded-xl shadow-xl border text-xs font-semibold flex items-center gap-2 ${
            toast.type === 'error'
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-gray-900 border-gray-800 text-white'
          }`}
        >
          <CheckCircle2
            size={16}
            className={toast.type === 'error' ? 'text-red-600' : 'text-green-400'}
          />
          {toast.message}
        </div>
      )}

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
        onLoad={(loadedData, loadedStatus) => {
          setData(loadedData);
          setActiveDocStatus(loadedStatus);
          setIsSignedLocked(loadedStatus === 'signed');
          setIsModalOpen(false);
          setActiveTab('editor');
        }}
        onDuplicate={(sourceData) => handleDuplicate(sourceData)}
        onCopyLinkForItem={(id, mode, status) => handleCopyLink(id, mode, status)}
      />

      {!isSimulationMode && (
        <div className="bg-patitour text-white flex justify-between items-center shadow-md z-20 px-4 py-1.5">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/logo-patitour-branca.png"
              alt="Patitour"
              className="h-11 w-11 object-contain shrink-0"
              referrerPolicy="no-referrer"
            />
            <div className="flex gap-3 md:hidden overflow-x-auto no-scrollbar">
              <button
                onClick={() => setActiveTab('editor')}
                className={`py-3 px-1.5 flex items-center gap-1.5 text-[10px] uppercase font-bold whitespace-nowrap ${
                  activeTab === 'editor' ? 'border-b-4 border-white' : 'opacity-70'
                }`}
              >
                <Edit size={14} /> Editar
              </button>
              <button
                onClick={() => setActiveTab('proposal')}
                className={`py-3 px-1.5 flex items-center gap-1.5 text-[10px] uppercase font-bold whitespace-nowrap ${
                  activeTab === 'proposal' ? 'border-b-4 border-white' : 'opacity-70'
                }`}
              >
                <FileText size={14} /> Proposta
              </button>
              <button
                onClick={() => setActiveTab('contract')}
                className={`py-3 px-1.5 flex items-center gap-1.5 text-[10px] uppercase font-bold whitespace-nowrap ${
                  activeTab === 'contract' ? 'border-b-4 border-white' : 'opacity-70'
                }`}
              >
                <FileSignature size={14} /> Contrato
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                window.location.hash = '#/admin';
              }}
              className="py-2 px-3 rounded-lg bg-white/15 hover:bg-white/25 transition flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap"
              title="Configurar padrões e modelos de roteiros"
            >
              <Sliders size={15} />
              <span className="hidden sm:inline">Admin / Padrões</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="py-2 px-3 rounded-lg bg-white/10 hover:bg-white/20 transition flex items-center gap-1.5 text-xs font-bold whitespace-nowrap"
            >
              <LogOut size={15} /> <span className="hidden md:inline">Sair</span>
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-1 overflow-hidden relative">
        {!isSimulationMode && (
          <div
            className={`w-full md:w-[400px] lg:w-[450px] bg-white h-full z-10 transition-transform duration-300 absolute md:relative border-r ${
              activeTab === 'editor' ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
            }`}
          >
            <Editor
              data={data}
              adminDefaults={adminDefaults}
              docStatus={activeDocStatus}
              isLocked={isSignedLocked}
              onUnlockEdit={() => setIsSignedLocked(false)}
              onChange={setData}
              onSave={handleSave}
              onDuplicate={() => handleDuplicate(data)}
              onNew={handleNewProposal}
              onOpenSaved={() => setIsModalOpen(true)}
              onCopyLink={(mode) => handleCopyLink(data.id, mode, activeDocStatus)}
            />
          </div>
        )}

        <div className="flex-1 bg-gray-200 h-full overflow-y-auto flex flex-col items-center pt-8 pb-20 relative">
          {!isSimulationMode && (
            <div className="hidden md:flex bg-white p-1.5 rounded-xl shadow-lg gap-1 mb-6 sticky top-4 z-30 border border-gray-100">
              <button
                onClick={() => setActiveTab('proposal')}
                className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-xs font-bold transition-all ${
                  activeTab === 'proposal'
                    ? 'bg-patitour text-white'
                    : 'hover:bg-gray-100 text-gray-500'
                }`}
              >
                <FileText size={16} /> Proposta
              </button>
              <button
                onClick={() => setActiveTab('contract')}
                className={`flex items-center gap-2 px-6 py-2.5 rounded-lg text-xs font-bold transition-all ${
                  activeTab === 'contract'
                    ? 'bg-patitour text-white'
                    : 'hover:bg-gray-100 text-gray-500'
                }`}
              >
                <FileSignature size={16} /> Contrato
              </button>
              <div className="w-[1px] bg-gray-200 mx-1"></div>
              <button
                onClick={generatePDF}
                className="flex items-center gap-2 px-6 py-2.5 rounded-lg text-xs font-bold bg-gray-900 text-white hover:bg-black transition-all"
              >
                <Download size={16} /> PDF
              </button>
            </div>
          )}

          <div className="shadow-2xl mb-12">
            {activeTab === 'contract' ? (
              <PreviewContract
                data={data}
                onUpdateData={setData}
                onSignatureSave={(sig) => setData((prev) => ({ ...prev, signatureBase64: sig }))}
                onDownloadPdf={generatePDF}
                isSimulationMode={isSimulationMode}
                companyPhone={adminDefaults.companyPhone}
                companyEmail={adminDefaults.companyEmail}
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
