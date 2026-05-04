import React, { useState, useEffect } from 'react';
import AdminPanel from './features/admin/AdminPanel';
import WaiterView from './features/waiter/WaiterView';
import KitchenView from './features/kitchen/KitchenView';
import { ChefHat, UserCircle2, UtensilsCrossed, Monitor, ArrowLeft } from 'lucide-react';
import { motion } from 'motion/react';
import { seedDatabase } from './lib/seed';

export default function App() {
  const [view, setView] = useState<'landing' | 'waiter' | 'admin' | 'kitchen'>('landing');

  useEffect(() => {
    // Carga automática del menú al iniciar la aplicación
    seedDatabase().catch(err => console.error("Error auto-seeding menu:", err));
  }, []);

  if (view === 'landing') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 bg-[radial-gradient(ellipse_at_bottom_left,_var(--tw-gradient-stops))] from-slate-100 via-slate-50 to-indigo-50">
        <div className="max-w-5xl w-full">
          <div className="text-center mb-12">
            <motion.div 
               initial={{ scale: 0 }}
               animate={{ scale: 1 }}
               className="bg-indigo-600 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl shadow-indigo-100"
            >
              <UtensilsCrossed className="text-white" size={32} />
            </motion.div>
            <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight sm:text-5xl">Smart Restaurant System</h1>
            <p className="mt-4 text-lg text-slate-500">Selecciona tu perfil de acceso para continuar.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 px-4">
            <motion.button
              whileHover={{ y: -8 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setView('waiter')}
              className="bg-white p-6 rounded-[2rem] shadow-xl shadow-slate-200/50 border border-slate-100 flex flex-col items-center text-center transition-all hover:bg-indigo-600 hover:text-white group"
            >
              <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center mb-4 group-hover:bg-indigo-500 transition-colors">
                <ChefHat className="text-indigo-600 group-hover:text-white transition-colors" size={32} />
              </div>
              <h3 className="text-xl font-bold mb-2">Mesero</h3>
              <p className="text-xs text-slate-500 group-hover:text-indigo-100">Comandas de mesas, gestión de pedidos y notas con IA.</p>
            </motion.button>

            <motion.button
              whileHover={{ y: -8 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setView('kitchen')}
              className="bg-white p-6 rounded-[2rem] shadow-xl shadow-slate-200/50 border border-slate-100 flex flex-col items-center text-center transition-all hover:bg-emerald-600 hover:text-white group"
            >
              <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex items-center justify-center mb-4 group-hover:bg-emerald-500 transition-colors">
                <Monitor className="text-emerald-600 group-hover:text-white transition-colors" size={32} />
              </div>
              <h3 className="text-xl font-bold mb-2">Cocina</h3>
              <p className="text-xs text-slate-500 group-hover:text-emerald-100">Visualiza pedidos en tiempo real y gestiona su preparación.</p>
            </motion.button>

            <motion.button
              whileHover={{ y: -8 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => setView('admin')}
              className="bg-white p-6 rounded-[2rem] shadow-xl shadow-slate-200/50 border border-slate-100 flex flex-col items-center text-center transition-all hover:bg-slate-900 hover:text-white group"
            >
              <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mb-4 group-hover:bg-slate-800 transition-colors">
                <UserCircle2 className="text-slate-600 group-hover:text-white transition-colors" size={32} />
              </div>
              <h3 className="text-xl font-bold mb-2">Admin</h3>
              <p className="text-xs text-slate-500 group-hover:text-slate-400">Gestionar productos, precios, categorías y disponibilidad.</p>
            </motion.button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 relative">
      <button 
        onClick={() => setView('landing')}
        className="fixed bottom-6 left-6 z-50 bg-white shadow-2xl border border-slate-100 px-4 py-2 rounded-full text-xs font-bold text-slate-500 hover:text-indigo-600 transition-all flex items-center gap-2 group"
      >
        <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
        Volver al Inicio
      </button>

      {view === 'admin' ? <AdminPanel /> : view === 'kitchen' ? <KitchenView /> : <WaiterView />}
    </div>
  );
}

