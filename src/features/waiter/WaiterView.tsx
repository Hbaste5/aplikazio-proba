import React, { useState, useEffect, useRef } from 'react';
import { 
  collection, 
  onSnapshot, 
  addDoc, 
  getDocs,
  limit,
  serverTimestamp,
  query,
  where,
  updateDoc,
  deleteDoc,
  doc,
  orderBy
} from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Producto, Pedido, ArticuloComanda } from '../../types';
import { cn } from '../../lib/utils';
import { 
  Search, 
  ShoppingCart, 
  Trash2, 
  Mic, 
  Send, 
  ArrowLeft, 
  CheckCircle2, 
  Table as TableIcon,
  Loader2,
  AlertCircle,
  Plus,
  Clock,
  ChefHat,
  PackageCheck,
  Check,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { seedDatabase } from '../../lib/seed';

const CATEGORIES = [
  'Todos', 'Entradas', 'Sopas', 'Ensaladas', 'Pizzas', 'Hamburguesas', 
  'Sándwiches', 'Carnes', 'Mariscos', 'Pastas', 'Tacos', 
  'Postres', 'Refrescos', 'Aguas', 'Jugos', 'Tés', 'Cafés', 'Cafés Fríos', 
  'Batidos', 'Cervezas', 'Vinos', 'Cócteles'
];

export default function WaiterView() {
  const [step, setStep] = useState<'table' | 'order'>('table');
  const [selectedTable, setSelectedTable] = useState<number | null>(null);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [seeding, setSeeding] = useState(false);
  const [cart, setCart] = useState<ArticuloComanda[]>([]);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('Todos');
  const [priority, setPriority] = useState(false);
  const [orderSent, setOrderSent] = useState(false);
  const [tableOrders, setTableOrders] = useState<Pedido[]>([]);
  const [allActiveOrders, setAllActiveOrders] = useState<Pedido[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);
  const [productToEdit, setProductToEdit] = useState<{producto: Producto, spec: string} | null>(null);
  const menuContainerRef = useRef<HTMLDivElement>(null);

  // Reset scroll when category or search changes
  useEffect(() => {
    if (menuContainerRef.current) {
      menuContainerRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [activeCategory, search]);

  useEffect(() => {
    const q = query(
      collection(db, 'pedidos')
    );
    const unsubscribeAll = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Pedido[];
      
      // Filtramos en memoria para evitar índices compuestos innecesarios
      const filteredData = data.filter(p => ['pendiente', 'preparando', 'listo'].includes(p.estado));
      setAllActiveOrders(filteredData);
    }, (error) => {
      console.error("Error in all active orders snapshot:", error);
    });
    return unsubscribeAll;
  }, []);

  useEffect(() => {
    if (selectedTable) {
      const q = query(
        collection(db, 'pedidos'), 
        where('numero_mesa', '==', selectedTable)
      );
      
      const unsubscribeTable = onSnapshot(q, (snapshot) => {
        const data = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        })) as Pedido[];
        
        // Filtramos en memoria por estado y ordenamos
        const sortedData = data
          .filter(p => ['pendiente', 'preparando', 'listo'].includes(p.estado))
          .sort((a: any, b: any) => {
            const timeA = a.createdAt?.seconds || 0;
            const timeB = b.createdAt?.seconds || 0;
            return timeB - timeA;
          });
        setTableOrders(sortedData);
      }, (error) => {
        console.error("Error in table orders snapshot:", error);
      });
      
      return unsubscribeTable;
    } else {
      setTableOrders([]);
      setShowHistory(false);
    }
  }, [selectedTable]);

  useEffect(() => {
    const checkSeeding = async () => {
      // Si ya sincronizamos en esta sesión, no hace falta ni mirar la DB
      if (localStorage.getItem('menu_last_sync_v6')) return;

      const snapshot = await getDocs(query(collection(db, 'productos'), limit(150)));
      if (snapshot.size < 140) {
        setSeeding(true);
        await seedDatabase();
        setSeeding(false);
      }
    };
    checkSeeding();

    const unsubscribe = onSnapshot(collection(db, 'productos'), (snapshot) => {
      const data = snapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() })) as Producto[];
      setProductos(data);
    });
    return unsubscribe;
  }, []);

  const filteredProducts = productos.filter(p => {
    const matchesSearch = !search || p.nombre.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = activeCategory === 'Todos' || p.categoria === activeCategory;
    return matchesSearch && matchesCategory;
  }).sort((a, b) => {
    const indexA = CATEGORIES.indexOf(a.categoria);
    const indexB = CATEGORIES.indexOf(b.categoria);
    return indexA - indexB;
  });

  const addToCart = (producto: Producto) => {
    if (!producto.disponible) return;
    setProductToEdit({ producto, spec: '' });
  };

  const confirmAddToCart = () => {
    if (!productToEdit) return;
    const { producto, spec } = productToEdit;
    
    setOrderSent(false); // Reset success state when adding new product
    
    setCart(prev => {
      // If same product with SAME specs already exists, just increase quantity
      const existing = prev.find(item => 
        item.nombre_producto === producto.nombre && 
        item.notas_para_cocina === spec
      );
      
      if (existing) {
        return prev.map(item => 
          (item.nombre_producto === producto.nombre && item.notas_para_cocina === spec)
            ? { ...item, cantidad: item.cantidad + 1 }
            : item
        );
      }
        const baseItem = { 
          nombre_producto: producto.nombre, 
          cantidad: 1,
          precio: producto.precio,
          alergenos: producto.alergenos
        };

        if (spec) {
          return [...prev, { ...baseItem, notas_para_cocina: spec }];
        }
        return [...prev, baseItem];
      });
      setProductToEdit(null);
    };

  const updateQuantity = (index: number, delta: number) => {
    setCart(prev => {
      const newCart = [...prev];
      const item = newCart[index];
      const newQuantity = item.cantidad + delta;
      
      if (newQuantity <= 0) {
        return prev.filter((_, i) => i !== index);
      }
      
      newCart[index] = { ...item, cantidad: newQuantity };
      return newCart;
    });
  };

  const updateItemNote = (index: number, notes: string) => {
    setOrderSent(false);
    setCart(prev => {
      const newCart = [...prev];
      newCart[index] = { ...newCart[index], notas_para_cocina: notes };
      return newCart;
    });
  };

  const removeFromCart = (index: number) => {
    setOrderSent(false);
    setCart(prev => prev.filter((_, i) => i !== index));
  };

  const sendOrder = async () => {
    if (cart.length === 0 || !selectedTable) return;
    
    // Capturamos los datos para el envío antes de limpiar el estado
    const orderToSend = {
      numero_mesa: selectedTable,
      articulos: [...cart],
      requiere_prioridad: priority,
      estado: 'pendiente' as const,
      createdAt: serverTimestamp()
    };
    
    try {
      // RESET INSTANTÁNEO
      setCart([]);
      setSearch('');
      setPriority(false);
      setActiveCategory('Todos');
      setOrderSent(true);
      
      // Enviamos en segundo plano
      await addDoc(collection(db, 'pedidos'), orderToSend);
      
      // Tras un breve delay visual de éxito, cambiamos vista
      setTimeout(() => {
        setOrderSent(false);
        setShowHistory(true);
      }, 1500);
    } catch (error) {
      console.error('Error sending order:', error);
      alert('Error al enviar el pedido. Por favor, revisa tu conexión.');
    }
  };

  const [dismissedNotifications, setDismissedNotifications] = useState<string[]>([]);

  const readyOrders = allActiveOrders.filter(p => 
    (p.estado === 'listo' || (p.estado === 'preparando' && p.articulos.some(a => a.listo))) && 
    !dismissedNotifications.includes(p.id!)
  );

  const deliverOrder = async (pedidoId: string) => {
    try {
      await updateDoc(doc(db, 'pedidos', pedidoId), {
        estado: 'entregado'
      });
      // Limpiamos de notificaciones descartadas si existía
      setDismissedNotifications(prev => prev.filter(id => id !== pedidoId));
    } catch (error) {
      console.error('Error delivering order:', error);
    }
  };

  const dismissNotification = (id: string) => {
    setDismissedNotifications(prev => [...prev, id]);
  };

  const cancelOrder = async (pedidoId: string) => {
    try {
      await deleteDoc(doc(db, 'pedidos', pedidoId));
      setConfirmingDeleteId(null);
    } catch (error) {
      console.error('Error canceling order:', error);
    }
  };

  if (step === 'table') {
    return (
      <div className="min-h-screen bg-indigo-600 flex items-center justify-center p-6 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-indigo-500 via-indigo-600 to-indigo-700">
        <div className="fixed top-0 left-0 right-0 z-50 p-4 pointer-events-none">
          <AnimatePresence>
            {readyOrders.map(pedido => (
              <motion.div
                key={pedido.id}
                initial={{ opacity: 0, y: -50 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="max-w-md mx-auto mb-3 bg-emerald-500 text-white p-4 rounded-2xl shadow-2xl flex items-center justify-between pointer-events-auto border-2 border-white/20"
              >
                <div className="flex items-center gap-3">
                  <div className="bg-white/20 p-2 rounded-xl animate-pulse">
                    <PackageCheck size={24} />
                  </div>
                  <div>
                    <p className="font-black text-sm uppercase tracking-wide">
                      {pedido.estado === 'listo' ? '¡Pedido Listo!' : '¡Platos Listos!'}
                    </p>
                    <p className="text-emerald-50 font-bold">
                      {pedido.estado === 'listo' 
                        ? `Mesa ${pedido.numero_mesa} completo.` 
                        : `Mesa ${pedido.numero_mesa}: Ver platos listos.`}
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => dismissNotification(pedido.id!)}
                  className="bg-black/10 hover:bg-black/20 p-2 rounded-xl transition-colors"
                >
                  <X size={20} />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-3xl shadow-2xl p-8 max-w-md w-full"
        >
          <div className="text-center mb-8">
            <div className="bg-indigo-100 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <TableIcon className="text-indigo-600" size={32} />
            </div>
            <h1 className="text-3xl font-bold text-slate-900">Nueva Comanda</h1>
            <p className="text-slate-500 mt-2">Selecciona la mesa para comenzar.</p>
          </div>

          <div className="grid grid-cols-3 gap-4 mb-8">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(num => {
              const tableOrdersCount = allActiveOrders.filter(p => p.numero_mesa === num).length;
              const hasReadyOrders = allActiveOrders.some(p => p.numero_mesa === num && p.estado === 'listo');
              
              return (
                <button
                  key={num}
                  onClick={() => setSelectedTable(num)}
                  className={cn(
                    "h-20 rounded-xl font-bold text-xl transition-all border-2 relative flex flex-col items-center justify-center pt-2",
                    selectedTable === num 
                      ? "bg-indigo-600 border-indigo-600 text-white shadow-lg shadow-indigo-200" 
                      : tableOrdersCount > 0
                        ? "bg-amber-50 border-amber-200 text-amber-700"
                        : "bg-white border-slate-100 text-slate-600 hover:border-indigo-200 hover:bg-slate-50"
                  )}
                >
                  {num}
                  {tableOrdersCount > 0 && (
                    <div className={cn(
                      "absolute -top-2 -right-2 w-6 h-6 rounded-full border-2 border-white text-[10px] flex items-center justify-center font-black shadow-sm",
                      hasReadyOrders ? "bg-emerald-500 text-white animate-bounce" : "bg-amber-500 text-white"
                    )}>
                      {tableOrdersCount}
                    </div>
                  )}
                  {tableOrdersCount > 0 && (
                    <span className="text-[8px] uppercase tracking-widest mt-1 opacity-70">
                      {hasReadyOrders ? '¡Listo!' : 'En prep.'}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <button
            disabled={!selectedTable}
            onClick={() => setStep('order')}
            className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold text-lg hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100 disabled:opacity-50 disabled:grayscale active:scale-95"
          >
            Siguiente
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row relative">
      <div className="fixed top-0 left-0 right-0 z-50 p-4 pointer-events-none">
        <AnimatePresence>
          {readyOrders.map(pedido => (
            <motion.div
              key={pedido.id}
              initial={{ opacity: 0, y: -50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="max-w-sm ml-auto mb-3 bg-emerald-500 text-white p-4 rounded-2xl shadow-2xl flex items-center justify-between pointer-events-auto border-2 border-white/20"
            >
              <div className="flex items-center gap-3">
                <div className="bg-white/20 p-2 rounded-xl animate-pulse">
                  <PackageCheck size={20} />
                </div>
                <div>
                  <p className="font-black text-[10px] uppercase tracking-wide">¡Pedido Listo!</p>
                  <p className="text-white text-sm font-bold leading-tight">Mesa {pedido.numero_mesa} ya puede servirse.</p>
                </div>
              </div>
              <button 
                onClick={() => dismissNotification(pedido.id!)}
                className="bg-black/10 hover:bg-black/20 p-1.5 rounded-lg transition-colors"
              >
                <X size={16} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      {/* Left Menu Section */}
      <div className="flex-1 overflow-hidden flex flex-col h-screen">
        <header className="p-4 md:p-6 bg-white border-b border-slate-200 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setStep('table')}
              className="p-2 hover:bg-slate-100 rounded-full text-slate-500 transition-all"
            >
              <ArrowLeft size={24} />
            </button>
            <div>
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                Mesa {selectedTable}
                <span className="text-xs font-normal text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full uppercase tracking-widest">Abierta</span>
              </h2>
            </div>
          </div>
          <div className="relative w-full max-w-xs ml-4 hidden md:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Buscar producto..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-100 border-none rounded-xl focus:ring-2 focus:ring-indigo-500 transition-all"
            />
          </div>
        </header>

        <div className="bg-white border-b border-slate-100 overflow-x-auto no-scrollbar flex items-center gap-2 p-3">
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={cn(
                "px-4 py-2 rounded-full text-sm font-bold whitespace-nowrap transition-all",
                activeCategory === cat 
                  ? "bg-indigo-600 text-white shadow-lg shadow-indigo-100" 
                  : "bg-slate-100 text-slate-500 hover:bg-slate-200"
              )}
            >
              {cat}
            </button>
          ))}
        </div>

        <div ref={menuContainerRef} className="flex-1 overflow-y-auto p-4 md:p-6">
          {seeding && productos.length === 0 ? (
            <div className="col-span-full py-20 flex flex-col items-center justify-center text-slate-400">
              <Loader2 className="animate-spin mb-4" size={48} />
              <p className="font-bold">Cargando menú oficial...</p>
              <p className="text-xs">Esto solo ocurre la primera vez.</p>
            </div>
          ) : (
            <div className="space-y-10">
              {CATEGORIES.filter(cat => cat !== 'Todos' && (activeCategory === 'Todos' || activeCategory === cat)).map(cat => {
                const categoryProducts = filteredProducts.filter(p => p.categoria === cat);
                if (categoryProducts.length === 0) return null;
                
                return (
                  <div key={cat} className="space-y-4">
                    <div className="flex items-center gap-3 px-2">
                      <h3 className="text-xs font-black text-slate-400 uppercase tracking-[0.3em]">{cat}</h3>
                      <div className="h-px flex-1 bg-slate-100"></div>
                      <span className="text-[10px] font-bold text-slate-300">{categoryProducts.length}</span>
                    </div>
                    <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                      {categoryProducts.map(producto => (
                        <motion.button
                          key={producto.id}
                          whileTap={producto.disponible ? { scale: 0.95 } : {}}
                          onClick={() => addToCart(producto)}
                          disabled={!producto.disponible}
                          className={cn(
                            "bg-white p-4 rounded-2xl border border-slate-200 text-left transition-all group relative overflow-hidden h-full flex flex-col",
                            producto.disponible 
                              ? "hover:border-indigo-400 hover:shadow-lg hover:shadow-indigo-50" 
                              : "opacity-60 grayscale cursor-not-allowed border-slate-100"
                          )}
                        >
                          {!producto.disponible && (
                            <div className="absolute top-2 left-2 z-10">
                              <span className="bg-slate-500 text-white text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full shadow-sm">
                                Agotado
                              </span>
                            </div>
                          )}
                          <div className="aspect-square rounded-xl bg-slate-100 mb-3 overflow-hidden shrink-0 relative">
                            {producto.imagen_url ? (
                              <img src={producto.imagen_url} alt={producto.nombre} className="w-full h-full object-cover transition-transform group-hover:scale-110" referrerPolicy="no-referrer" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-slate-300 uppercase text-[10px] tracking-widest font-bold">Sin foto</div>
                            )}
                            {!producto.disponible && <div className="absolute inset-0 bg-slate-200/20" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className={cn(
                              "font-bold group-hover:text-indigo-600 transition-colors line-clamp-2 leading-tight h-10",
                              producto.disponible ? "text-slate-900" : "text-slate-400"
                            )}>{producto.nombre}</h4>
                            <div className="flex flex-col gap-1 mt-1">
                              <p className={cn("font-bold", producto.disponible ? "text-indigo-600" : "text-slate-400")}>
                                ${producto.precio.toFixed(2)}
                              </p>
                              {producto.alergenos && producto.alergenos !== 'Ninguno' && (
                                <div className={cn(
                                  "px-2 py-0.5 rounded-md self-start border",
                                  producto.disponible ? "bg-rose-50 border-rose-100/50" : "bg-slate-50 border-slate-200"
                                )}>
                                  <span className={cn(
                                    "text-[8px] font-black italic flex items-center gap-1 uppercase tracking-tighter",
                                    producto.disponible ? "text-rose-500" : "text-slate-400"
                                  )}>
                                    <AlertCircle size={8} /> {producto.alergenos}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                          {producto.disponible && (
                            <div className="absolute top-2 right-2 bg-indigo-600 text-white p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                              <Plus size={16} />
                            </div>
                          )}
                        </motion.button>
                      ))}
                    </div>
                  </div>
                );
              })}
              {filteredProducts.length === 0 && (
                <div className="col-span-full py-20 text-center">
                  <p className="text-slate-400">No hay productos que coincidan con la búsqueda.</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right Sidebar - Comanda / Cart */}
      <div className="w-full md:w-96 bg-white border-l border-slate-200 flex flex-col h-[60vh] md:h-screen">
        <div className="p-4 border-b border-slate-200 flex flex-col gap-4">
          {tableOrders.length > 0 && (
            <div className="flex bg-slate-100 p-1 rounded-xl">
              <button 
                onClick={() => setShowHistory(false)}
                className={cn(
                  "flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2",
                  !showHistory ? "bg-white shadow-sm text-indigo-600" : "text-slate-500"
                )}
              >
                <ShoppingCart size={14} />
                Nueva Comanda
              </button>
              <button 
                onClick={() => setShowHistory(true)}
                className={cn(
                  "flex-1 py-2 text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2 relative",
                  showHistory ? "bg-white shadow-sm text-indigo-600" : "text-slate-500"
                )}
              >
                <Clock size={14} />
                Seguimiento
                {!showHistory && tableOrders.some(p => p.estado === 'listo') && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 text-white rounded-full flex items-center justify-center text-[10px] animate-bounce">
                    !
                  </span>
                )}
              </button>
            </div>
          )}
          
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              {showHistory ? (
                <><Clock size={20} className="text-indigo-600" /> Estado de Mesa</>
              ) : (
                <><ShoppingCart size={20} className="text-indigo-600" /> Comanda Actual</>
              )}
            </h3>
            <span className="bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
              {showHistory ? `${tableOrders.length} Pedidos` : `${cart.length} Artículos`}
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <AnimatePresence mode="popLayout">
            {!showHistory ? (
              <>
                {cart.map((item, index) => (
                  <motion.div
                    key={index}
                    layout
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="flex flex-col gap-2 p-3 bg-slate-50 rounded-2xl border border-slate-100 group"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-slate-900 text-sm line-clamp-2">{item.nombre_producto}</h4>
                        {item.notas_para_cocina && (
                          <p className="text-[10px] text-rose-500 font-medium italic mt-0.5">
                            "{item.notas_para_cocina}"
                          </p>
                        )}
                      </div>
                      <button 
                        onClick={() => removeFromCart(index)}
                        className="p-1 text-slate-300 hover:text-red-500 rounded-lg transition-all"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    
                    <div className="flex items-center justify-between mt-1">
                      <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl p-1 shadow-sm">
                        <button 
                          onClick={() => updateQuantity(index, -1)}
                          className="w-8 h-8 flex items-center justify-center text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors font-black text-xl"
                        >
                          -
                        </button>
                        <span className="w-8 text-center font-black text-slate-900 text-sm">
                          {item.cantidad}
                        </span>
                        <button 
                          onClick={() => updateQuantity(index, 1)}
                          className="w-8 h-8 flex items-center justify-center text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors font-black text-xl"
                        >
                          +
                        </button>
                      </div>
                      <span className="text-xs font-bold text-slate-400">
                        ${(item.precio * item.cantidad).toFixed(2)}
                      </span>
                    </div>
                  </motion.div>
                ))}
                {cart.length === 0 && !orderSent && (
                  <div className="h-full flex flex-col items-center justify-center text-center py-20">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mb-4">
                      <Plus size={32} className="text-slate-200" />
                    </div>
                    <p className="text-slate-400 font-medium text-sm">Comience a añadir platos</p>
                    <p className="text-[10px] text-slate-300 mt-1 max-w-[160px]">Toque los productos a la izquierda o escriba su pedido</p>
                  </div>
                )}
                {orderSent && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="h-full flex flex-col items-center justify-center text-center py-20"
                  >
                    <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center mb-4 text-emerald-500 shadow-inner">
                      <Check size={40} strokeWidth={3} />
                    </div>
                    <p className="text-emerald-600 font-black text-lg">¡Enviado!</p>
                    <p className="text-[10px] text-emerald-400 mt-1 uppercase tracking-[0.2em] font-black">Marchando en cocina</p>
                  </motion.div>
                )}
              </>
            ) : (
              <>
                {tableOrders.map((pedido) => (
                  <motion.div
                    key={pedido.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={cn(
                      "p-4 rounded-2xl border-2 transition-all",
                      pedido.estado === 'listo' ? "bg-emerald-50 border-emerald-100" : 
                      pedido.estado === 'preparando' ? "bg-blue-50 border-blue-100" : 
                      "bg-slate-50 border-slate-100"
                    )}
                  >
                    <div className="flex items-center justify-between mb-3 text-[10px] font-black uppercase tracking-widest">
                      <span className={cn(
                        "px-2 py-0.5 rounded-full",
                        pedido.estado === 'listo' ? "bg-emerald-500 text-white" : 
                        pedido.estado === 'preparando' ? "bg-blue-500 text-white" : 
                        "bg-amber-500 text-white"
                      )}>
                        {pedido.estado}
                      </span>
                        <div className="flex items-center gap-2">
                          <span className="text-slate-400">
                            {pedido.createdAt ? new Date((pedido.createdAt as any).seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '...'}
                          </span>
                          {confirmingDeleteId === pedido.id ? (
                            <div className="flex items-center gap-1 animate-in fade-in slide-in-from-right-2">
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  cancelOrder(pedido.id!);
                                }}
                                className="bg-rose-500 text-white px-2 py-1 rounded text-[10px] font-bold"
                              >
                                CONFIRMAR
                              </button>
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setConfirmingDeleteId(null);
                                }}
                                className="bg-slate-200 text-slate-600 px-2 py-1 rounded text-[10px] font-bold"
                              >
                                NO
                              </button>
                            </div>
                          ) : (
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmingDeleteId(pedido.id!);
                              }}
                              className="p-1.5 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all border border-transparent hover:border-rose-200"
                              title="Cancelar pedido"
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                    </div>
                    <div className="space-y-1 mb-4">
                      {pedido.articulos.map((art, idx) => (
                        <div key={idx} className="flex justify-between text-sm items-center">
                          <span className={`${art.listo ? 'text-emerald-600 font-bold' : 'text-slate-700 font-medium'}`}>
                            x{art.cantidad} {art.nombre_producto}
                          </span>
                          {art.listo && (
                            <CheckCircle2 size={12} className="text-emerald-500" />
                          )}
                        </div>
                      ))}
                    </div>
                    {pedido.estado === 'listo' ? (
                      <button 
                        onClick={() => deliverOrder(pedido.id!)}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 rounded-xl text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-100 transition-all active:scale-95"
                      >
                        <PackageCheck size={14} />
                        Entregar a Mesa
                      </button>
                    ) : (
                      <div className="flex items-center justify-center gap-2 text-slate-400 py-1.5 border border-dashed border-slate-200 rounded-xl text-[10px] font-bold">
                        {pedido.estado === 'pendiente' ? <Clock size={12} /> : <ChefHat size={12} />}
                        {pedido.estado === 'pendiente' ? 'Esperando inicio' : 'En cocina...'}
                      </div>
                    )}
                  </motion.div>
                ))}
                {tableOrders.length === 0 && (
                  <div className="h-full flex flex-col items-center justify-center text-center py-20">
                    <CheckCircle2 size={40} className="text-slate-100 mb-4" />
                    <p className="text-slate-400 font-medium text-sm">Sin pedidos activos</p>
                  </div>
                )}
              </>
            )}
          </AnimatePresence>
        </div>

        <div className="p-6 bg-slate-50 border-t border-slate-200 space-y-4">
          {!showHistory ? (
            <>
              <div className="flex items-center justify-between mb-2">
                 <label className="flex items-center gap-2 cursor-pointer group">
                   <input 
                    type="checkbox" 
                    checked={priority}
                    onChange={e => setPriority(e.target.checked)}
                    className="w-5 h-5 accent-indigo-600 rounded cursor-pointer transition-all"
                   />
                   <span className={cn("text-xs font-bold transition-colors select-none", priority ? "text-rose-600" : "text-slate-500")}>Prioridad Urgente</span>
                 </label>
                 {cart.length > 0 && <button onClick={() => setCart([])} className="text-[10px] font-bold text-slate-400 hover:text-red-500 uppercase tracking-wider transition-colors">Limpiar</button>}
              </div>

              <button 
                disabled={cart.length === 0 || orderSent}
                onClick={sendOrder}
                className={cn(
                  "w-full py-4 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all active:scale-95 shadow-xl",
                  orderSent 
                    ? "bg-green-500 text-white" 
                    : "bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-200"
                )}
              >
                {orderSent ? (
                   <>
                    <CheckCircle2 size={24} />
                    ¡Enviado a Cocina!
                   </>
                ) : (
                  <>
                    <Send size={20} />
                    Enviar Pedido
                  </>
                )}
              </button>
            </>
          ) : (
            <button 
              onClick={() => setShowHistory(false)}
              className="w-full py-4 bg-white border-2 border-indigo-600 text-indigo-600 rounded-2xl font-bold flex items-center justify-center gap-2 transition-all hover:bg-indigo-50 active:scale-95"
            >
              <Plus size={20} />
              Nuevo Pedido
            </button>
          )}
        </div>
      </div>

      {/* Specification Modal */}
      <AnimatePresence>
        {productToEdit && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setProductToEdit(null)}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-sm bg-white rounded-[2.5rem] shadow-2xl overflow-hidden"
            >
              <div className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-bold text-slate-900">Especificaciones</h3>
                  <button onClick={() => setProductToEdit(null)} className="p-2 hover:bg-slate-100 rounded-full text-slate-400">
                    <X size={20} />
                  </button>
                </div>
                
                <div className="flex items-center gap-4 mb-6 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <div className="w-16 h-16 rounded-xl overflow-hidden bg-white shrink-0">
                    <img src={productToEdit.producto.imagen_url} alt="" className="w-full h-full object-cover" />
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900">{productToEdit.producto.nombre}</h4>
                    <p className="text-xs text-indigo-600 font-bold">${productToEdit.producto.precio.toFixed(2)}</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2 px-1">Notas para la cocina</label>
                    <textarea 
                      autoFocus
                      placeholder="Ej: Sin cebolla, extra picante, término medio..."
                      value={productToEdit.spec}
                      onChange={e => setProductToEdit({...productToEdit, spec: e.target.value})}
                      className="w-full bg-slate-100 border-none rounded-2xl p-4 text-sm focus:ring-2 focus:ring-indigo-500 min-h-[100px] resize-none outline-none transition-all"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {['Sin cebolla', 'Poco picante', 'Término medio', 'Bien cocido', 'Para llevar'].map(quickNote => (
                      <button 
                        key={quickNote}
                        onClick={() => setProductToEdit({...productToEdit, spec: quickNote})}
                        className="text-[10px] font-bold px-3 py-1.5 bg-slate-100 text-slate-600 rounded-full hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                      >
                        {quickNote}
                      </button>
                    ))}
                  </div>

                  <button 
                    onClick={confirmAddToCart}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-4 rounded-2xl shadow-xl shadow-indigo-100 flex items-center justify-center gap-2 transition-all active:scale-95 mt-4"
                  >
                    <Plus size={20} strokeWidth={3} />
                    Añadir a Comanda
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
