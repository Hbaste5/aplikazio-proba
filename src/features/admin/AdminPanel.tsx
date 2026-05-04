import React, { useState, useEffect } from 'react';
import { 
  collection, 
  onSnapshot, 
  addDoc, 
  getDocs,
  limit,
  updateDoc, 
  deleteDoc, 
  doc, 
  query, 
  orderBy 
} from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Producto } from '../../types';
import { cn } from '../../lib/utils';
import { Plus, Edit2, Trash2, Check, X, Filter, Search, ChevronDown, Upload, Image as ImageIcon, Database } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { seedDatabase } from '../../lib/seed';

const CATEGORIES = [
  'Entradas', 'Sopas', 'Ensaladas', 'Pizzas', 'Hamburguesas', 
  'Sándwiches', 'Carnes', 'Mariscos', 'Pastas', 'Tacos', 
  'Postres', 'Refrescos', 'Aguas', 'Jugos', 'Tés', 'Cafés', 'Cafés Fríos', 
  'Batidos', 'Cervezas', 'Vinos', 'Cócteles'
];

export default function AdminPanel() {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Todos');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Producto | null>(null);

  useEffect(() => {
    const checkSeeding = async () => {
      if (localStorage.getItem('menu_last_sync_v2')) return;
      const snapshot = await getDocs(query(collection(db, 'productos'), limit(1)));
      if (snapshot.empty) {
        setSeeding(true);
        await seedDatabase();
        setSeeding(false);
      }
    };
    checkSeeding();

    const q = query(collection(db, 'productos'), orderBy('nombre'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as Producto[];
      setProductos(data);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  const filteredProducts = productos.filter(p => {
    const matchesSearch = p.nombre.toLowerCase().includes(search.toLowerCase()) || 
                         p.descripcion.toLowerCase().includes(search.toLowerCase());
    const matchesCategory = categoryFilter === 'Todos' || p.categoria === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const handleSeed = async (force = false) => {
    setSeeding(true);
    try {
      const added = await seedDatabase(force);
      if (added) {
        alert('Se cargaron los productos exitosamente.');
      } else if (!force) {
        alert('La base de datos ya tiene información suficiente.');
      }
    } catch (error) {
      console.error(error);
      alert('Error al cargar datos.');
    } finally {
      setSeeding(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('¿Estás seguro de eliminar este producto?')) {
      await deleteDoc(doc(db, 'productos', id));
    }
  };

  const toggleAvailability = async (id: string, currentStatus: boolean) => {
    await updateDoc(doc(db, 'productos', id), {
      disponible: !currentStatus
    });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans p-4 md:p-8">
      <div className="max-w-6xl mx-auto">
        <header className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Gestión del Menú</h1>
            <p className="text-slate-500 mt-1">Administra los platillos y bebidas de tu restaurante.</p>
          </div>
          <div className="flex gap-3">
            <button 
              onClick={() => handleSeed(true)}
              disabled={seeding}
              className="flex items-center justify-center gap-2 bg-white border border-slate-200 hover:bg-red-50 hover:text-red-600 hover:border-red-200 text-slate-500 px-4 py-3 rounded-xl font-semibold transition-all shadow-sm active:scale-95 disabled:opacity-50"
              title="Forzar carga completa del menú oficial"
            >
              <Database size={18} />
              {seeding ? 'Cargando...' : 'Restablecer Menú'}
            </button>
            <button 
              onClick={() => { setEditingProduct(null); setIsFormOpen(true); }}
              className="flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl font-semibold transition-all shadow-lg hover:shadow-indigo-200 active:scale-95"
            >
              <Plus size={20} />
              Nuevo Producto
            </button>
          </div>
        </header>

        <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 mb-8">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text"
                placeholder="Buscar por nombre o descripción..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
              />
            </div>
            <div className="flex gap-4">
              <div className="relative min-w-[160px]">
                <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <select 
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-full pl-10 pr-8 py-2 border border-slate-200 rounded-lg appearance-none focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all bg-white"
                >
                  <option value="Todos">Todas las Categorías</option>
                  {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
              </div>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence mode="popLayout">
            {loading ? (
              [...Array(6)].map((_, i) => (
                <div key={i} className="bg-white rounded-2xl p-6 border border-slate-100 animate-pulse">
                  <div className="h-6 w-2/3 bg-slate-100 rounded mb-4" />
                  <div className="h-4 w-full bg-slate-50 rounded mb-2" />
                  <div className="h-4 w-5/6 bg-slate-50 rounded mb-6" />
                  <div className="flex justify-between items-center mt-auto">
                    <div className="h-8 w-20 bg-slate-100 rounded" />
                    <div className="h-8 w-16 bg-slate-100 rounded" />
                  </div>
                </div>
              ))
            ) : filteredProducts.length > 0 ? (
              filteredProducts.map((product) => (
                <motion.div 
                  key={product.id}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className={cn(
                    "group bg-white rounded-2xl border transition-all hover:shadow-xl hover:shadow-indigo-50/50 flex flex-col overflow-hidden",
                    product.disponible ? "border-slate-200" : "border-red-100 bg-red-50/30 grayscale-[50%]"
                  )}
                >
                  <div className="relative h-48 w-full bg-slate-100 overflow-hidden">
                    {product.imagen_url ? (
                      <img 
                        src={product.imagen_url} 
                        alt={product.nombre}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-slate-300 gap-2">
                        <ImageIcon size={48} />
                        <span className="text-xs font-medium uppercase tracking-widest">Sin imagen</span>
                      </div>
                    )}
                    <div className="absolute top-4 left-4">
                      <span className="text-xs font-bold uppercase tracking-wider text-indigo-500 bg-white/90 backdrop-blur-sm px-2 py-1 rounded shadow-sm">
                        {product.categoria}
                      </span>
                    </div>
                  </div>

                  <div className="p-6 flex-1">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="text-xl font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                        {product.nombre}
                      </h3>
                      <span className="text-lg font-bold text-slate-800">
                        ${product.precio.toFixed(2)}
                      </span>
                    </div>
                    <p className="text-slate-500 text-sm line-clamp-2 mb-2">
                      {product.descripcion}
                    </p>
                    {product.alergenos && product.alergenos !== 'Ninguno' && (
                      <p className="text-[10px] text-rose-500 font-bold bg-rose-50 px-2 py-0.5 rounded inline-block">
                        {product.alergenos}
                      </p>
                    )}
                  </div>

                  <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 rounded-b-2xl flex items-center justify-between gap-2">
                    <button 
                      onClick={() => toggleAvailability(product.id!, product.disponible)}
                      className={cn(
                        "flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full transition-all",
                        product.disponible 
                          ? "bg-green-100 text-green-700 hover:bg-green-200"
                          : "bg-red-100 text-red-700 hover:bg-red-200"
                      )}
                    >
                      {product.disponible ? <Check size={14} /> : <X size={14} />}
                      {product.disponible ? 'Disponible' : 'Agotado'}
                    </button>
                    
                    <div className="flex gap-1">
                      <button 
                        onClick={() => { setEditingProduct(product); setIsFormOpen(true); }}
                        className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-white rounded-lg transition-all"
                        title="Editar"
                      >
                        <Edit2 size={18} />
                      </button>
                      <button 
                        onClick={() => handleDelete(product.id!)}
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-white rounded-lg transition-all"
                        title="Eliminar"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))
            ) : (
              <div className="col-span-full py-20 text-center">
                <div className="bg-slate-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Search size={32} className="text-slate-300" />
                </div>
                <h3 className="text-xl font-semibold text-slate-900">No encontramos productos</h3>
                <p className="text-slate-500">Intenta cambiar los filtros o agrega uno nuevo.</p>
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Modal Form */}
      <AnimatePresence>
        {isFormOpen && (
          <ProductForm 
            product={editingProduct} 
            onClose={() => setIsFormOpen(false)} 
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function ProductForm({ product, onClose }: { product: Producto | null, onClose: () => void }) {
  const [formData, setFormData] = useState<Omit<Producto, 'id'>>(
    product || {
      nombre: '',
      descripcion: '',
      precio: 0,
      categoria: 'Entradas',
      disponible: true,
      alergenos: 'Ninguno'
    }
  );
  const [submitting, setSubmitting] = useState(false);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 800000) { // Approx 800KB limit for Base64 in Firestore (due to 1MB limit)
        alert('La imagen es demasiado grande. Por favor usa una imagen menor a 800KB.');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({ ...formData, imagen_url: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (product?.id) {
        await updateDoc(doc(db, 'productos', product.id), formData);
      } else {
        await addDoc(collection(db, 'productos'), formData);
      }
      onClose();
    } catch (error) {
      console.error('Error saving product:', error);
      alert('Error al guardar el producto');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
      />
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="relative bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden"
      >
        <div className="px-8 py-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <h2 className="text-2xl font-bold text-slate-900">
            {product ? 'Editar Producto' : 'Nuevo Producto'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-white rounded-full text-slate-400 hover:text-slate-600 transition-all">
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6 max-h-[70vh] overflow-y-auto">
          <div className="space-y-4">
            <label className="text-sm font-bold text-slate-700">Imagen del Producto</label>
            <div className="flex items-center gap-6">
              <div className="relative w-32 h-32 rounded-2xl bg-slate-100 border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                {formData.imagen_url ? (
                  <>
                    <img src={formData.imagen_url} alt="Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    <button 
                      type="button"
                      onClick={() => setFormData({ ...formData, imagen_url: '' })}
                      className="absolute top-1 right-1 bg-red-500 text-white p-1 rounded-full shadow-lg hover:bg-red-600 transition-all"
                    >
                      <X size={14} />
                    </button>
                  </>
                ) : (
                  <ImageIcon size={32} className="text-slate-300" />
                )}
              </div>
              <div className="flex-1">
                <label className="block w-full text-center py-3 px-4 border border-indigo-200 rounded-xl bg-indigo-50 text-indigo-600 font-bold cursor-pointer hover:bg-indigo-100 transition-all">
                  <div className="flex items-center justify-center gap-2">
                    <Upload size={18} />
                    Subir Imagen
                  </div>
                  <input type="file" className="hidden" accept="image/*" onChange={handleImageChange} />
                </label>
                <p className="text-[10px] text-slate-400 mt-2 leading-relaxed">
                  Recomendado: JPG o PNG. Tamaño máx. 800KB para almacenamiento óptimo.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700">Nombre del Producto</label>
            <input 
              required
              type="text"
              value={formData.nombre}
              onChange={(e) => setFormData({...formData, nombre: e.target.value})}
              className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
              placeholder="Ej. Hamburguesa Gourmet"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700">Precio ($)</label>
              <input 
                required
                type="number"
                step="0.01"
                value={formData.precio}
                onChange={(e) => setFormData({...formData, precio: parseFloat(e.target.value)})}
                className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700">Categoría</label>
              <select 
                value={formData.categoria}
                onChange={(e) => setFormData({...formData, categoria: e.target.value})}
                className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all bg-white"
              >
                {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700">Descripción</label>
            <textarea 
              required
              value={formData.descripcion}
              onChange={(e) => setFormData({...formData, descripcion: e.target.value})}
              className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all min-h-[100px]"
              placeholder="Detalla los ingredientes o preparación..."
            />
          </div>

          <div className="flex items-center gap-3 py-2">
            <input 
              type="checkbox"
              id="disponible"
              checked={formData.disponible}
              onChange={(e) => setFormData({...formData, disponible: e.target.checked})}
              className="w-5 h-5 accent-indigo-600 rounded cursor-pointer"
            />
            <label htmlFor="disponible" className="text-sm font-medium text-slate-700 cursor-pointer">
              Disponible para la venta
            </label>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700">Alérgenos</label>
            <input 
              type="text"
              value={formData.alergenos || ''}
              onChange={(e) => setFormData({...formData, alergenos: e.target.value})}
              className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
              placeholder="Ej. Lactosa, Gluten, o Ninguno"
            />
          </div>

          <div className="pt-4 flex gap-3">
            <button 
              type="button"
              onClick={onClose}
              className="flex-1 py-3 px-6 border border-slate-200 rounded-xl font-bold text-slate-600 hover:bg-slate-50 transition-all"
            >
              Cancelar
            </button>
            <button 
              type="submit"
              disabled={submitting}
              className="flex-1 py-3 px-6 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg hover:shadow-indigo-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? 'Guardando...' : 'Guardar Producto'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
