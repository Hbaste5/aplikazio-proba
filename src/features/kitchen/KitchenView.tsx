import React, { useEffect, useState } from 'react';
import { db } from '../../lib/firebase';
import { 
  collection, 
  query, 
  onSnapshot, 
  orderBy, 
  doc, 
  updateDoc 
} from 'firebase/firestore';
import { Pedido } from '../../types';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Clock, 
  CheckCircle2, 
  ChefHat, 
  AlertCircle,
  Play,
  Check,
  PackageCheck
} from 'lucide-react';

export default function KitchenView() {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'pedidos'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Pedido[];
      
      // Filtramos para mostrar solo los que no están entregados todavía
      setPedidos(data.filter(p => p.estado !== 'entregado'));
      setLoading(false);
    }, (error) => {
      console.error("Error in kitchen snapshot:", error);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const updateStatus = async (pedidoId: string, nuevoEstado: Pedido['estado']) => {
    try {
      const pedido = pedidos.find(p => p.id === pedidoId);
      if (!pedido) return;

      const updates: any = { estado: nuevoEstado };
      
      // Si se marca como listo, marcamos todos los artículos como listos
      if (nuevoEstado === 'listo') {
        updates.articulos = pedido.articulos.map(art => ({ ...art, listo: true }));
      }

      await updateDoc(doc(db, 'pedidos', pedidoId), updates);
    } catch (error) {
      console.error('Error actualizando pedido:', error);
    }
  };

  const toggleItemReady = async (pedidoId: string, itemIndex: number) => {
    try {
      const pedido = pedidos.find(p => p.id === pedidoId);
      if (!pedido) return;

      const newArticulos = [...pedido.articulos];
      newArticulos[itemIndex] = { 
        ...newArticulos[itemIndex], 
        listo: !newArticulos[itemIndex].listo 
      };

      const allReady = newArticulos.every(art => art.listo);
      const updates: any = { 
        articulos: newArticulos,
        estado: allReady ? 'listo' : 'preparando'
      };

      await updateDoc(doc(db, 'pedidos', pedidoId), updates);
    } catch (error) {
      console.error('Error actualizando artículo:', error);
    }
  };

  const getStatusColor = (estado: string) => {
    switch (estado) {
      case 'pendiente': return 'border-amber-200 bg-amber-50 text-amber-700';
      case 'preparando': return 'border-blue-200 bg-blue-50 text-blue-700';
      case 'listo': return 'border-emerald-200 bg-emerald-50 text-emerald-700';
      default: return 'border-slate-200 bg-slate-50 text-slate-700';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-emerald-600 p-2 rounded-lg text-white">
            <ChefHat size={20} />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Dashboard de Cocina</h1>
          <span className="bg-slate-100 text-slate-500 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider">Live</span>
        </div>
        <div className="flex items-center gap-6 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            <span className="text-slate-500 font-medium">{pedidos.filter(p => p.estado === 'pendiente').length} Pendientes</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
            <span className="text-slate-500 font-medium">{pedidos.filter(p => p.estado === 'preparando').length} En Curso</span>
          </div>
        </div>
      </header>

      <main className="p-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-40 text-slate-400">
            <ChefHat className="animate-bounce mb-4" size={48} />
            <p className="font-bold">Sincronizando con la cocina...</p>
          </div>
        ) : pedidos.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-40 bg-white rounded-3xl border-2 border-dashed border-slate-200 text-slate-400">
            <CheckCircle2 size={64} className="mb-4 text-emerald-100" />
            <p className="text-lg font-bold text-slate-500">¡Todo al día!</p>
            <p className="text-sm">No hay pedidos pendientes en este momento.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            <AnimatePresence mode="popLayout">
              {pedidos.map((pedido) => (
                <motion.div
                  key={pedido.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
                  className={`bg-white rounded-[2rem] shadow-sm border-2 transition-all p-5 flex flex-col justify-between ${getStatusColor(pedido.estado)}`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <div className="bg-white/80 backdrop-blur-sm p-1.5 rounded-xl shadow-sm">
                          <span className="text-lg font-black">Mesa {pedido.numero_mesa}</span>
                        </div>
                        {pedido.requiere_prioridad && (
                          <div className="bg-rose-500 text-white p-1 rounded-lg animate-pulse" title="Prioridad Alta">
                            <AlertCircle size={14} />
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase opacity-70">
                        <Clock size={12} />
                        {pedido.createdAt ? new Date(pedido.createdAt.seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--'}
                      </div>
                    </div>

                    <div className="space-y-3 mb-6">
                      {pedido.articulos.map((art, idx) => (
                        <div key={idx} className="flex items-start gap-3 group">
                          <button 
                            onClick={() => toggleItemReady(pedido.id!, idx)}
                            className={`w-7 h-7 flex items-center justify-center rounded-lg text-sm flex-shrink-0 transition-all font-black ${
                              art.listo 
                                ? 'bg-emerald-500 text-white shadow-sm' 
                                : 'bg-rose-50 text-rose-500 hover:bg-emerald-50 hover:text-emerald-500'
                            }`}
                          >
                            {art.listo ? <Check size={16} strokeWidth={4} /> : art.cantidad}
                          </button>
                          <div className={`flex flex-col flex-1 ${art.listo ? 'opacity-40 grayscale line-through' : ''}`}>
                            <span className="font-bold text-slate-800 leading-tight">{art.nombre_producto}</span>
                            {art.alergenos && art.alergenos !== 'Ninguno' && (
                              <span className="text-[10px] font-bold text-rose-500 uppercase tracking-tighter mt-0.5">
                                [ {art.alergenos} ]
                              </span>
                            )}
                            {art.notas_para_cocina && (
                              <span className="text-xs text-rose-600 bg-rose-50/50 px-2 py-0.5 rounded-md italic mt-0.5 border border-rose-100">
                                "{art.notas_para_cocina}"
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100/50 flex flex-col gap-2">
                    {pedido.estado === 'pendiente' && (
                      <button
                        onClick={() => updateStatus(pedido.id!, 'preparando')}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-2xl shadow-lg shadow-blue-100 flex items-center justify-center gap-2 transition-all active:scale-95"
                      >
                        <Play size={18} fill="currentColor" />
                        Comenzar Prep.
                      </button>
                    )}
                    {pedido.estado === 'preparando' && (
                      <button
                        onClick={() => updateStatus(pedido.id!, 'listo')}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-2xl shadow-lg shadow-emerald-100 flex items-center justify-center gap-2 transition-all active:scale-95"
                      >
                        <Check size={20} strokeWidth={3} />
                        Marcar Listo
                      </button>
                    )}
                    {pedido.estado === 'listo' && (
                      <div className="flex items-center justify-center gap-2 py-2 text-emerald-600 font-bold uppercase text-[10px] tracking-widest bg-emerald-100/50 rounded-xl">
                        <PackageCheck size={16} />
                        Esperando entrega
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </main>
    </div>
  );
}
