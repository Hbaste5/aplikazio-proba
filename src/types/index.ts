export interface Producto {
  id?: string;
  nombre: string;
  descripcion: string;
  precio: number;
  categoria: string;
  imagen_url?: string;
  disponible: boolean;
  alergenos?: string;
}

export interface ArticuloComanda {
  nombre_producto: string;
  cantidad: number;
  precio: number;
  alergenos?: string;
  notas_para_cocina?: string;
  listo?: boolean;
}

export interface Pedido {
  id?: string;
  numero_mesa: number;
  articulos: ArticuloComanda[];
  requiere_prioridad: boolean;
  estado: 'pendiente' | 'preparando' | 'listo' | 'entregado';
  createdAt: any;
}
