
import React, { useEffect, useState } from 'react';
import { Button } from './ui/Button';
import { Trash2, FolderOpen, X, Loader2, Cloud, FileText, FileSignature, CheckCircle2, Clock, Search, Filter, CalendarDays } from 'lucide-react';
import { ProposalData } from '../types';
import { db } from '../firebase';
import { collection, query, getDocs, deleteDoc, doc, orderBy } from 'firebase/firestore';

interface SavedItem {
  id: string;
  name: string;
  date: string;
  data: ProposalData;
  status?: 'draft' | 'signed';
}

interface SavedProposalsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoad: (data: ProposalData) => void;
}

export const SavedProposalsModal: React.FC<SavedProposalsModalProps> = ({ isOpen, onClose, onLoad }) => {
  const [items, setItems] = useState<SavedItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'open' | 'signed'>('open');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedYear, setSelectedYear] = useState('Todos');

  useEffect(() => {
    if (isOpen) {
      fetchProposals();
    }
  }, [isOpen]);

  const fetchProposals = async () => {
    setLoading(true);
    try {
      const q = query(
        collection(db, "proposals"), 
        orderBy("createdAt", "desc")
      );
      const querySnapshot = await getDocs(q);
      const loadedItems: SavedItem[] = [];
      querySnapshot.forEach((doc) => {
        const docData = doc.data();
        const status = docData.status || (docData.data?.signatureBase64 ? 'signed' : 'draft');
        
        loadedItems.push({
          id: doc.id,
          name: docData.name,
          date: docData.date,
          status: status,
          data: { ...docData.data, id: doc.id }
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
    if (confirm('Excluir permanentemente da nuvem?')) {
      try {
        await deleteDoc(doc(db, "proposals", id));
        setItems(prev => prev.filter(i => i.id !== id));
      } catch (e) {
        alert('Erro ao excluir.');
      }
    }
  };

  // Extrair anos únicos para o filtro
  // Fix: Explicitly type the filter result to ensure TypeScript recognizes the elements as strings for sort/localeCompare
  const availableYears = [
    'Todos',
    ...Array.from(new Set(items.map(item => {
      const parts = item.date.split('/');
      return parts.length === 3 ? parts[2] : '';
    })))
    .filter((y): y is string => y !== '')
    .sort((a, b) => b.localeCompare(a))
  ];

  const filteredItems = items.filter(item => {
    const matchesTab = activeTab === 'signed' ? item.status === 'signed' : item.status !== 'signed';
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          item.data.proposalNumber.toLowerCase().includes(searchTerm.toLowerCase());
    
    const itemYear = item.date.split('/').pop();
    const matchesYear = selectedYear === 'Todos' || itemYear === selectedYear;

    return matchesTab && matchesSearch && matchesYear;
  });

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl flex flex-col max-h-[90vh] overflow-hidden border border-gray-100">
        
        {/* Cabeçalho */}
        <div className="p-6 border-b flex justify-between items-center bg-patitour-lighter/30">
          <h3 className="font-bold text-patitour flex items-center gap-2">
            <Cloud size={20}/> Dashboard de Propostas
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-red-500 transition p-2 hover:bg-red-50 rounded-full">
            <X size={20}/>
          </button>
        </div>

        {/* Barra de Busca e Filtros Principais */}
        <div className="p-4 bg-white border-b space-y-4">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Buscar por escola, destino ou número da proposta..."
              className="w-full pl-12 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl text-sm outline-none focus:ring-2 focus:ring-patitour/10 focus:border-patitour transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
            {/* Abas de Status */}
            <div className="flex bg-gray-100 p-1 rounded-xl w-full md:w-auto">
              <button 
                onClick={() => setActiveTab('open')}
                className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-xs font-bold transition-all ${activeTab === 'open' ? 'bg-white text-patitour shadow-sm' : 'text-gray-500 hover:text-patitour'}`}
              >
                <Clock size={16} /> EM ABERTO
              </button>
              <button 
                onClick={() => setActiveTab('signed')}
                className={`flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg text-xs font-bold transition-all ${activeTab === 'signed' ? 'bg-patitour text-white shadow-sm' : 'text-gray-500 hover:text-patitour'}`}
              >
                <CheckCircle2 size={16} /> ASSINADOS
              </button>
            </div>

            {/* Filtro por Ano */}
            <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto no-scrollbar pb-1 md:pb-0">
              <Filter size={14} className="text-gray-400 shrink-0" />
              <div className="flex gap-1">
                {availableYears.map(year => (
                  <button
                    key={year}
                    onClick={() => setSelectedYear(year)}
                    className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all border ${selectedYear === year ? 'bg-patitour border-patitour text-white' : 'bg-white border-gray-100 text-gray-400 hover:border-patitour/30'}`}
                  >
                    {year}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
        
        {/* Lista de Itens */}
        <div className="p-4 overflow-y-auto flex-1 space-y-3 bg-gray-50/50">
          {loading ? (
            <div className="text-center py-20 flex flex-col items-center gap-3">
              <Loader2 className="animate-spin text-patitour" size={40} />
              <p className="text-xs text-gray-400 font-bold uppercase tracking-widest">Acessando Banco de Dados...</p>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="text-center text-gray-300 py-20 flex flex-col items-center">
              <FolderOpen size={64} className="mb-4 opacity-10"/>
              <p className="font-bold text-sm uppercase tracking-widest">Nenhum registro encontrado</p>
              <p className="text-xs mt-1">Tente ajustar seus filtros ou busca.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {filteredItems.map(item => (
                <div 
                  key={item.id} 
                  className={`group relative border rounded-2xl p-4 flex justify-between items-center hover:shadow-xl transition-all cursor-pointer bg-white ${item.status === 'signed' ? 'border-green-100 hover:border-green-400' : 'border-gray-100 hover:border-patitour/30'}`} 
                  onClick={() => onLoad(item.data)}
                >
                  <div className="flex-1 flex items-center gap-4">
                    <div className={`p-4 rounded-2xl shrink-0 transition-transform group-hover:scale-110 ${item.status === 'signed' ? 'bg-green-50 text-green-600' : 'bg-gray-50 text-gray-400'}`}>
                      {item.status === 'signed' ? <FileSignature size={28}/> : <FileText size={28}/>}
                    </div>
                    <div className="min-w-0 pr-4">
                      <div className="font-bold text-gray-800 text-base truncate group-hover:text-patitour transition-colors">
                        {item.name}
                      </div>
                      <div className="flex flex-wrap items-center gap-y-1 gap-x-3 mt-1.5">
                        <span className={`flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-full ${item.status === 'signed' ? 'bg-green-100 text-green-700' : 'bg-patitour/10 text-patitour'}`}>
                          #{item.data.proposalNumber}
                        </span>
                        <div className="flex items-center gap-1.5 text-[10px] text-gray-400 font-bold">
                          <CalendarDays size={12} />
                          {item.date}
                        </div>
                        {item.status === 'signed' ? (
                          <div className="flex items-center gap-1 text-[10px] text-green-600 font-black uppercase tracking-wider">
                            <CheckCircle2 size={12} /> Assinado
                          </div>
                        ) : (
                          <div className="flex items-center gap-1 text-[10px] text-gray-300 font-black uppercase tracking-wider">
                            <Clock size={12} /> Rascunho
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={(e) => { e.stopPropagation(); handleDelete(item.id); }}
                      className="p-3 text-gray-200 hover:text-red-600 rounded-xl hover:bg-red-50 transition-all opacity-0 group-hover:opacity-100"
                      title="Excluir Permanentemente"
                    >
                      <Trash2 size={20} />
                    </button>
                    <div className="text-patitour p-2 group-hover:translate-x-1 transition-transform">
                      <FolderOpen size={20} className="opacity-40" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Rodapé do Modal */}
        <div className="p-6 border-t bg-white flex items-center justify-between gap-4">
           <div className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">
             Total: {filteredItems.length} registros
           </div>
           <Button onClick={onClose} variant="outline" className="rounded-2xl px-8 py-3 font-bold uppercase text-xs tracking-widest border-2">
             Fechar Pasta
           </Button>
        </div>
      </div>
    </div>
  );
};
