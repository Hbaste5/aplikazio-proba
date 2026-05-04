import { collection, addDoc, getDocs, query, limit, updateDoc, writeBatch, doc } from 'firebase/firestore';
import { db } from './firebase';
import { Producto } from '../types';

const CATEGORY_IMAGES: Record<string, string> = {
  'Entradas': 'https://images.unsplash.com/photo-1541529086526-db283c563270?q=80&w=500&auto=format',
  'Sopas': 'https://images.unsplash.com/photo-1547592166-23ac45744acd?q=80&w=500&auto=format',
  'Ensaladas': 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?q=80&w=500&auto=format',
  'Pizzas': 'https://images.unsplash.com/photo-1513104890138-7c749659a591?q=80&w=500&auto=format',
  'Hamburguesas': 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?q=80&w=500&auto=format',
  'Sándwiches': 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?q=80&w=500&auto=format',
  'Carnes': 'https://images.unsplash.com/photo-1544025162-d76694265947?q=80&w=500&auto=format',
  'Mariscos': 'https://images.unsplash.com/photo-1514516369414-78140c79de3b?q=80&w=500&auto=format',
  'Pastas': 'https://images.unsplash.com/photo-1473093226795-af9932fe5856?q=80&w=500&auto=format',
  'Tacos': 'https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?q=80&w=500&auto=format',
  'Postres': 'https://images.unsplash.com/photo-1551024506-0bccd828d307?q=80&w=500&auto=format',
  'Refrescos': 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?q=80&w=500&auto=format',
  'Aguas': 'https://images.unsplash.com/photo-1559839914-17aae19cea9e?q=80&w=500&auto=format',
  'Jugos': 'https://images.unsplash.com/photo-1622597467827-418047970891?q=80&w=500&auto=format',
  'Tés': 'https://images.unsplash.com/photo-1594631252845-29fc458695d1?q=80&w=500&auto=format',
  'Cafés': 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?q=80&w=500&auto=format',
  'Cafés Fríos': 'https://images.unsplash.com/photo-1461023058943-07fc21c874ec?q=80&w=500&auto=format',
  'Batidos': 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?q=80&w=500&auto=format',
  'Cervezas': 'https://images.unsplash.com/photo-1535958636474-b021ee887b13?q=80&w=500&auto=format',
  'Vinos': 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?q=80&w=500&auto=format',
  'Cócteles': 'https://images.unsplash.com/photo-1536935338218-8412f37bc479?q=80&w=500&auto=format'
};

const OFFICIAL_MENU_RAW: any[] = [
  {"nombre": "Guacamole Tradicional", "descripcion": "Aguacate machacado con pico de gallo y totopos.", "categoria": "Entradas", "precio": 7.50, "alergenos": "Ninguno", "imagen_url": "/assets/img/platos/p001_guacamole.jpg"},
  {"nombre": "Dedos de Queso", "descripcion": "6 bastones de mozzarella empanizados con salsa marinara.", "categoria": "Entradas", "precio": 6.00, "alergenos": "Lactosa, Gluten, Huevo", "imagen_url": "/assets/img/platos/p002_dedos_queso.jpg"},
  {"nombre": "Nachos Supremos", "descripcion": "Totopos con queso fundido frijoles jalapeños y crema.", "categoria": "Entradas", "precio": 9.00, "alergenos": "Lactosa", "imagen_url": "/assets/img/platos/p003_nachos.jpg"},
  {"nombre": "Alitas BBQ", "descripcion": "8 alitas bañadas en salsa BBQ con aderezo ranch.", "categoria": "Entradas", "precio": 10.50, "alergenos": "Lactosa, Huevo, Mostaza", "imagen_url": "/assets/img/platos/p004_alitas_bbq.jpg"},
  {"nombre": "Alitas Búfalo", "descripcion": "8 alitas picantes con bastones de apio y zanahoria.", "categoria": "Entradas", "precio": 10.50, "alergenos": "Lactosa", "imagen_url": "/assets/img/platos/p005_alitas_bufalo.jpg"},
  {"nombre": "Aros de Cebolla", "descripcion": "Aros empanizados y fritos crujientes.", "categoria": "Entradas", "precio": 5.50, "alergenos": "Gluten, Huevo", "imagen_url": "/assets/img/platos/p006_aros_cebolla.jpg"},
  {"nombre": "Papas Fritas Clásicas", "descripcion": "Porción grande de papas a la francesa.", "categoria": "Entradas", "precio": 4.00, "alergenos": "Ninguno", "imagen_url": "/assets/img/platos/p007_papas_fritas.jpg"},
  {"nombre": "Papas con Queso y Tocino", "descripcion": "Papas fritas bañadas en cheddar y trozos de tocino.", "categoria": "Entradas", "precio": 6.50, "alergenos": "Lactosa", "imagen_url": "/assets/img/platos/p008_papas_queso.jpg"},
  {"nombre": "Empanadas de Carne", "descripcion": "3 empanadas fritas rellenas de carne molida sazonada.", "categoria": "Entradas", "precio": 7.00, "alergenos": "Gluten, Huevo", "imagen_url": "/assets/img/platos/p009_empanadas.jpg"},
  {"nombre": "Calamares Fritos", "descripcion": "Anillos de calamar rebozados con salsa tártara.", "categoria": "Entradas", "precio": 11.00, "alergenos": "Moluscos, Gluten, Huevo", "imagen_url": "/assets/img/platos/p010_calamares.jpg"},
  {"nombre": "Sopa de Tortilla", "descripcion": "Caldo de tomate con tiras de tortilla aguacate y queso.", "categoria": "Sopas", "precio": 6.00, "alergenos": "Lactosa", "imagen_url": "/assets/img/platos/p011_sopa_tortilla.jpg"},
  {"nombre": "Crema de Champiñones", "descripcion": "Crema suave con champiñones frescos y crutones.", "categoria": "Sopas", "precio": 6.50, "alergenos": "Lactosa, Gluten", "imagen_url": "/assets/img/platos/p012_crema_champinones.jpg"},
  {"nombre": "Sopa de Cebolla", "descripcion": "Sopa clásica francesa con queso gratinado.", "categoria": "Sopas", "precio": 7.50, "alergenos": "Lactosa, Gluten", "imagen_url": "/assets/img/platos/p013_sopa_cebolla.jpg"},
  {"nombre": "Consomé de Pollo", "descripcion": "Caldo claro de pollo con arroz y verduras.", "categoria": "Sopas", "precio": 5.50, "alergenos": "Ninguno", "imagen_url": "/assets/img/platos/p014_consome.jpg"},
  {"nombre": "Ensalada César", "descripcion": "Lechuga romana parmesano crutones y aderezo César.", "categoria": "Ensaladas", "precio": 8.00, "alergenos": "Lactosa, Gluten, Huevo, Pescado, Mostaza", "imagen_url": "/assets/img/platos/p021_cesar.jpg"},
  {"nombre": "Ensalada César con Pollo", "descripcion": "La clásica César agregando pechuga de pollo a la plancha.", "categoria": "Ensaladas", "precio": 11.00, "alergenos": "Lactosa, Gluten, Huevo, Pescado, Mostaza", "imagen_url": "/assets/img/platos/p022_cesar_pollo.jpg"},
  {"nombre": "Ensalada Griega", "descripcion": "Pepino tomate aceitunas kalamata queso feta y cebolla.", "categoria": "Ensaladas", "precio": 9.50, "alergenos": "Lactosa", "imagen_url": "/assets/img/platos/p023_griega.jpg"},
  {"nombre": "Ensalada Caprese", "descripcion": "Rodajas de tomate mozzarella fresca albahaca y balsámico.", "categoria": "Ensaladas", "precio": 9.00, "alergenos": "Lactosa", "imagen_url": "/assets/img/platos/p024_caprese.jpg"},
  {"nombre": "Ensalada Mixta", "descripcion": "Mezcla de lechugas tomate zanahoria y aderezo vinagreta.", "categoria": "Ensaladas", "precio": 7.00, "alergenos": "Ninguno", "imagen_url": "/assets/img/platos/p025_mixta.jpg"},
  {"nombre": "Bowl de Quinoa", "descripcion": "Quinoa aguacate garbanzos espinaca y aderezo de limón.", "categoria": "Ensaladas", "precio": 10.50, "alergenos": "Ninguno", "imagen_url": "/assets/img/platos/p026_bowl_quinoa.jpg"},
  {"nombre": "Pizza Margherita", "descripcion": "Salsa de tomate mozzarella fresca y albahaca.", "categoria": "Pizzas", "precio": 12.00, "alergenos": "Gluten, Lactosa", "imagen_url": "/assets/img/platos/p031_pizza_margherita.jpg"},
  {"nombre": "Pizza Pepperoni", "descripcion": "Queso mozzarella y abundantes rodajas de pepperoni.", "categoria": "Pizzas", "precio": 14.00, "alergenos": "Gluten, Lactosa", "imagen_url": "/assets/img/platos/p032_pizza_pepperoni.jpg"},
  {"nombre": "Pizza Hawaiana", "descripcion": "Mozzarella jamón y trozos de piña dulce.", "categoria": "Pizzas", "precio": 13.50, "alergenos": "Gluten, Lactosa", "imagen_url": "/assets/img/platos/p033_pizza_hawaiana.jpg"},
  {"nombre": "Pizza Cuatro Quesos", "descripcion": "Mozzarella gorgonzola parmesano y provolone.", "categoria": "Pizzas", "precio": 15.00, "alergenos": "Gluten, Lactosa", "imagen_url": "/assets/img/platos/p034_pizza_4quesos.jpg"},
  {"nombre": "Pizza Vegetariana", "descripcion": "Pimientos cebolla champiñones aceitunas y tomate.", "categoria": "Pizzas", "precio": 13.00, "alergenos": "Gluten, Lactosa", "imagen_url": "/assets/img/platos/p035_pizza_vegetariana.jpg"},
  {"nombre": "Pizza Carnívora", "descripcion": "Pepperoni salchicha tocino y carne molida.", "categoria": "Pizzas", "precio": 16.00, "alergenos": "Gluten, Lactosa", "imagen_url": "/assets/img/platos/p036_pizza_carnivora.jpg"},
  {"nombre": "Pizza BBQ Pollo", "descripcion": "Salsa BBQ pollo desmenuzado cebolla morada y queso.", "categoria": "Pizzas", "precio": 15.50, "alergenos": "Gluten, Lactosa", "imagen_url": "/assets/img/platos/p037_pizza_bbq.jpg"},
  {"nombre": "Pizza Champiñones", "descripcion": "Queso mozzarella y finas láminas de champiñón fresco.", "categoria": "Pizzas", "precio": 13.00, "alergenos": "Gluten, Lactosa", "imagen_url": "/assets/img/platos/p038_pizza_champinon.jpg"},
  {"nombre": "Pizza Prosciutto", "descripcion": "Queso jamón serrano y rúcula fresca añadida al final.", "categoria": "Pizzas", "precio": 16.50, "alergenos": "Gluten, Lactosa", "imagen_url": "/assets/img/platos/p039_pizza_prosciutto.jpg"},
  {"nombre": "Pizza Mexicana", "descripcion": "Frijoles chorizo jalapeños cebolla y aguacate.", "categoria": "Pizzas", "precio": 15.00, "alergenos": "Gluten, Lactosa", "imagen_url": "/assets/img/platos/p040_pizza_mexicana.jpg"},
  {"nombre": "Hamburguesa Clásica", "descripcion": "Carne de res (200g) lechuga tomate cebolla y pepinillos.", "categoria": "Hamburguesas", "precio": 10.00, "alergenos": "Gluten, Sésamo", "imagen_url": "/assets/img/platos/p041_hamburguesa_clasica.jpg"},
  {"nombre": "Hamburguesa con Queso", "descripcion": "La clásica agregando doble rebanada de queso cheddar.", "categoria": "Hamburguesas", "precio": 11.00, "alergenos": "Gluten, Lactosa, Sésamo", "imagen_url": "/assets/img/platos/p042_hamburguesa_queso.jpg"},
  {"nombre": "Hamburguesa BBQ Tocino", "descripcion": "Queso cheddar tocino crujiente aros de cebolla y BBQ.", "categoria": "Hamburguesas", "precio": 13.50, "alergenos": "Gluten, Lactosa, Sésamo, Huevo", "imagen_url": "/assets/img/platos/p043_hamburguesa_bbq.jpg"},
  {"nombre": "Hamburguesa de Pollo", "descripcion": "Pechuga de pollo crujiente mayonesa y lechuga.", "categoria": "Hamburguesas", "precio": 10.50, "alergenos": "Gluten, Huevo, Sésamo", "imagen_url": "/assets/img/platos/p044_hamburguesa_pollo.jpg"},
  {"nombre": "Hamburguesa Portobello", "descripcion": "Hongo portobello asado en lugar de carne queso suizo.", "categoria": "Hamburguesas", "precio": 12.00, "alergenos": "Gluten, Lactosa, Sésamo", "imagen_url": "/assets/img/platos/p045_hamburguesa_portobello.jpg"},
  {"nombre": "Sándwich Club", "descripcion": "Tres panes pavo jamón tocino queso lechuga y tomate.", "categoria": "Sándwiches", "precio": 9.50, "alergenos": "Gluten, Lactosa", "imagen_url": "/assets/img/platos/p051_sandwich_club.jpg"},
  {"nombre": "Sándwich BLT", "descripcion": "Tocino lechuga tomate y mayonesa en pan tostado.", "categoria": "Sándwiches", "precio": 8.00, "alergenos": "Gluten, Huevo", "imagen_url": "/assets/img/platos/p052_sandwich_blt.jpg"},
  {"nombre": "Sándwich de Pollo Asado", "descripcion": "Pechuga asada aguacate tomate y aderezo chipotle.", "categoria": "Sándwiches", "precio": 9.00, "alergenos": "Gluten, Huevo", "imagen_url": "/assets/img/platos/p053_sandwich_pollo.jpg"},
  {"nombre": "Panini de Pavo y Queso", "descripcion": "Pan chapata prensado con pechuga de pavo y queso suizo.", "categoria": "Sándwiches", "precio": 8.50, "alergenos": "Gluten, Lactosa", "imagen_url": "/assets/img/platos/p054_panini_pavo.jpg"},
  {"nombre": "Sándwich de Atún", "descripcion": "Ensalada de atún con mayonesa y apio en pan integral.", "categoria": "Sándwiches", "precio": 7.50, "alergenos": "Gluten, Pescado, Huevo, Apio", "imagen_url": "/assets/img/platos/p055_sandwich_atun.jpg"},
  {"nombre": "Filete Mignon", "descripcion": "Corte de res tierno (250g) envuelto en tocino.", "categoria": "Carnes", "precio": 24.00, "alergenos": "Ninguno", "imagen_url": "/assets/img/platos/p061_filete_mignon.jpg"},
  {"nombre": "Rib Eye Asado", "descripcion": "Corte Rib Eye (300g) a la parrilla con mantequilla de ajo.", "categoria": "Carnes", "precio": 26.00, "alergenos": "Lactosa", "imagen_url": "/assets/img/platos/p062_rib_eye.jpg"},
  {"nombre": "Arrachera", "descripcion": "Tira de carne marinada (250g) con guacamole y frijoles.", "categoria": "Carnes", "precio": 18.00, "alergenos": "Ninguno", "imagen_url": "/assets/img/platos/p063_arrachera.jpg"},
  {"nombre": "Costillas BBQ", "descripcion": "Medio costillar de cerdo horneado a fuego lento con BBQ.", "categoria": "Carnes", "precio": 20.00, "alergenos": "Ninguno", "imagen_url": "/assets/img/platos/p064_costillas.jpg"},
  {"nombre": "Pechuga a la Plancha", "descripcion": "Pollo marinado a la parrilla con guarnición de verduras.", "categoria": "Carnes", "precio": 12.00, "alergenos": "Ninguno", "imagen_url": "/assets/img/platos/p065_pechuga_plancha.jpg"},
  {"nombre": "Pollo Parmesano", "descripcion": "Pechuga empanizada salsa marinara y queso gratinado.", "categoria": "Carnes", "precio": 14.00, "alergenos": "Gluten, Huevo, Lactosa", "imagen_url": "/assets/img/platos/p066_pollo_parmesano.jpg"},
  {"nombre": "Milanesa de Res", "descripcion": "Carne de res empanizada y frita con puré de papa.", "categoria": "Carnes", "precio": 13.50, "alergenos": "Gluten, Huevo, Lactosa", "imagen_url": "/assets/img/platos/p067_milanesa.jpg"},
  {"nombre": "Chuleta de Cerdo", "descripcion": "Dos chuletas ahumadas a la parrilla con puré de manzana.", "categoria": "Carnes", "precio": 15.00, "alergenos": "Ninguno", "imagen_url": "/assets/img/platos/p068_chuleta.jpg"},
  {"nombre": "Fajitas de Pollo", "descripcion": "Tiras de pollo salteadas con pimientos y cebolla.", "categoria": "Carnes", "precio": 14.50, "alergenos": "Ninguno", "imagen_url": "/assets/img/platos/p069_fajitas_pollo.jpg"},
  {"nombre": "Fajitas de Res", "descripcion": "Tiras de res salteadas con pimientos y cebolla.", "categoria": "Carnes", "precio": 16.50, "alergenos": "Ninguno", "imagen_url": "/assets/img/platos/p070_fajitas_res.jpg"},
  {"nombre": "Salmón a la Plancha", "descripcion": "Filete de salmón fresco con espárragos y limón.", "categoria": "Mariscos", "precio": 22.00, "alergenos": "Pescado", "imagen_url": "/assets/img/platos/p071_salmon.jpg"},
  {"nombre": "Tacos de Pescado", "descripcion": "3 tacos de pescado capeado con col y mayonesa chipotle.", "categoria": "Mariscos", "precio": 11.00, "alergenos": "Pescado, Gluten, Huevo", "imagen_url": "/assets/img/platos/p072_tacos_pescado.jpg"},
  {"nombre": "Ceviche de Pescado", "descripcion": "Pescado curtido en limón con tomate cebolla y cilantro.", "categoria": "Mariscos", "precio": 13.00, "alergenos": "Pescado", "imagen_url": "/assets/img/platos/p073_ceviche_pescado.jpg"},
  {"nombre": "Ceviche Mixto", "descripcion": "Mezcla de pescado y camarón curtido en limón.", "categoria": "Mariscos", "precio": 15.00, "alergenos": "Pescado, Crustáceos", "imagen_url": "/assets/img/platos/p074_ceviche_mixto.jpg"},
  {"nombre": "Camarones al Ajillo", "descripcion": "Camarones salteados en mantequilla ajo y guindilla.", "categoria": "Mariscos", "precio": 18.00, "alergenos": "Crustáceos, Lactosa", "imagen_url": "/assets/img/platos/p075_camarones_ajillo.jpg"},
  {"nombre": "Camarones Empanizados", "descripcion": "Camarones crujientes con salsa agridulce.", "categoria": "Mariscos", "precio": 17.50, "alergenos": "Crustáceos, Gluten, Huevo", "imagen_url": "/assets/img/platos/p076_camarones_empanizados.jpg"},
  {"nombre": "Pulpo a la Gallega", "descripcion": "Pulpo cocido con aceite de oliva sal gruesa y pimentón.", "categoria": "Mariscos", "precio": 21.00, "alergenos": "Moluscos", "imagen_url": "/assets/img/platos/p077_pulpo.jpg"},
  {"nombre": "Filete de Pescado Empanizado", "descripcion": "Pescado blanco frito con arroz y ensalada.", "categoria": "Mariscos", "precio": 14.00, "alergenos": "Pescado, Gluten, Huevo", "imagen_url": "/assets/img/platos/p078_filete_pescado.jpg"},
  {"nombre": "Aguachile Verde", "descripcion": "Camarones crudos en salsa de limón chile serrano y pepino.", "categoria": "Mariscos", "precio": 16.00, "alergenos": "Crustáceos", "imagen_url": "/assets/img/platos/p079_aguachile.jpg"},
  {"nombre": "Cóctel de Camarón", "descripcion": "Camarones en salsa de tomate especial aguacate y cebolla.", "categoria": "Mariscos", "precio": 14.50, "alergenos": "Crustáceos", "imagen_url": "/assets/img/platos/p080_coctel_camaron.jpg"},
  {"nombre": "Espagueti a la Boloñesa", "descripcion": "Pasta con salsa de carne de res tomate y especias.", "categoria": "Pastas", "precio": 12.00, "alergenos": "Gluten", "imagen_url": "/assets/img/platos/p081_bolonesa.jpg"},
  {"nombre": "Espagueti Carbonara", "descripcion": "Pasta con panceta huevo queso pecorino y pimienta.", "categoria": "Pastas", "precio": 13.50, "alergenos": "Gluten, Huevo, Lactosa", "imagen_url": "/assets/img/platos/p082_carbonara.jpg"},
  {"nombre": "Fettuccine Alfredo", "descripcion": "Pasta larga en salsa cremosa de mantequilla y parmesano.", "categoria": "Pastas", "precio": 11.50, "alergenos": "Gluten, Lactosa", "imagen_url": "/assets/img/platos/p083_alfredo.jpg"},
  {"nombre": "Fettuccine Alfredo con Pollo", "descripcion": "Pasta Alfredo añadiendo tiras de pechuga de pollo.", "categoria": "Pastas", "precio": 14.50, "alergenos": "Gluten, Lactosa", "imagen_url": "/assets/img/platos/p084_alfredo_pollo.jpg"},
  {"nombre": "Lasaña de Carne", "descripcion": "Capas de pasta salsa boloñesa bechamel y queso.", "categoria": "Pastas", "precio": 15.00, "alergenos": "Gluten, Lactosa, Huevo", "imagen_url": "/assets/img/platos/p085_lasana.jpg"},
  {"nombre": "Ravioles de Queso", "descripcion": "Pasta rellena de ricotta bañada en salsa de tomate.", "categoria": "Pastas", "precio": 13.00, "alergenos": "Gluten, Lactosa, Huevo", "imagen_url": "/assets/img/platos/p086_ravioles.jpg"},
  {"nombre": "Macarrones con Queso", "descripcion": "Pasta corta cubierta de una mezcla de quesos fundidos.", "categoria": "Pastas", "precio": 9.00, "alergenos": "Gluten, Lactosa", "imagen_url": "/assets/img/platos/p087_macarrones.jpg"},
  {"nombre": "Penne al Pesto", "descripcion": "Pasta corta en salsa de albahaca ajo piñones y aceite.", "categoria": "Pastas", "precio": 12.50, "alergenos": "Gluten, Lactosa, Frutos de cáscara", "imagen_url": "/assets/img/platos/p088_pesto.jpg"},
  {"nombre": "Espagueti al Ajillo", "descripcion": "Pasta salteada con ajo aceite de oliva y chile seco.", "categoria": "Pastas", "precio": 10.00, "alergenos": "Gluten", "imagen_url": "/assets/img/platos/p069_espagueti_ajillo.jpg"},
  {"nombre": "Risotto de Champiñones", "descripcion": "Arroz cremoso italiano con mezcla de setas y parmesano.", "categoria": "Pastas", "precio": 16.00, "alergenos": "Lactosa", "imagen_url": "/assets/img/platos/p090_risotto.jpg"},
  {"nombre": "Tacos al Pastor", "descripcion": "3 tacos de cerdo adobado con piña cilantro y cebolla.", "categoria": "Tacos", "precio": 9.00, "alergenos": "Ninguno", "imagen_url": "/assets/img/platos/p091_tacos_pastor.jpg"},
  {"nombre": "Tacos de Asada", "descripcion": "3 tacos de carne asada picada con salsa roja.", "categoria": "Tacos", "precio": 10.00, "alergenos": "Ninguno", "imagen_url": "/assets/img/platos/p092_tacos_asada.jpg"},
  {"nombre": "Burrito de Carne", "descripcion": "Tortilla de harina gigante con arroz frijol res y queso.", "categoria": "Tacos", "precio": 11.00, "alergenos": "Gluten, Lactosa", "imagen_url": "/assets/img/platos/p093_burrito.jpg"},
  {"nombre": "Quesadilla de Pollo", "descripcion": "Tortilla grande de harina con queso fundido y pollo.", "categoria": "Tacos", "precio": 8.50, "alergenos": "Gluten, Lactosa", "imagen_url": "/assets/img/platos/p094_quesadilla.jpg"},
  {"nombre": "Flan Napolitano", "descripcion": "Flan de vainilla y huevo bañado en caramelo líquido.", "categoria": "Postres", "precio": 5.00, "alergenos": "Lactosa, Huevo", "imagen_url": "/assets/img/platos/p095_flan.jpg"},
  {"nombre": "Pastel de Chocolate", "descripcion": "Rebanada de pastel húmedo con cubierta de fudge.", "categoria": "Postres", "precio": 6.50, "alergenos": "Gluten, Lactosa, Huevo", "imagen_url": "/assets/img/platos/p096_pastel_chocolate.jpg"},
  {"nombre": "Cheesecake de Fresa", "descripcion": "Tarta de queso horneada con mermelada de fresa encima.", "categoria": "Postres", "precio": 7.00, "alergenos": "Gluten, Lactosa, Huevo", "imagen_url": "/assets/img/platos/p097_cheesecake.jpg"},
  {"nombre": "Helado de Vainilla", "descripcion": "Dos bolas de helado artesanal de vainilla.", "categoria": "Postres", "precio": 4.00, "alergenos": "Lactosa", "imagen_url": "/assets/img/platos/p078_helado_vainilla.jpg"},
  {"nombre": "Helado de Chocolate", "descripcion": "Dos bolas de helado artesanal de chocolate oscuro.", "categoria": "Postres", "precio": 4.00, "alergenos": "Lactosa", "imagen_url": "/assets/img/platos/p079_helado_chocolate.jpg"},
  {"nombre": "Brownie Caliente", "descripcion": "Cuadro de chocolate con nuez servido caliente.", "categoria": "Postres", "precio": 5.50, "alergenos": "Gluten, Lactosa, Huevo, Frutos de cáscara", "imagen_url": "/assets/img/platos/p098_brownie.jpg"},
  {"nombre": "Tiramisú", "descripcion": "Postre italiano con café queso mascarpone y cacao.", "categoria": "Postres", "precio": 7.50, "alergenos": "Gluten, Lactosa, Huevo", "imagen_url": "/assets/img/platos/p099_tiramisu.jpg"},
  {"nombre": "Churros con Chocolate", "descripcion": "4 churros espolvoreados con azúcar y salsa de chocolate.", "categoria": "Postres", "precio": 6.00, "alergenos": "Gluten, Lactosa", "imagen_url": "/assets/img/platos/p100_churros.jpg"},
  {"nombre": "Pizza de Nutella", "descripcion": "Pizza dulce con base de avellana y fresas.", "categoria": "Postres", "precio": 12.00, "alergenos": "Gluten, Lactosa, Frutos de cáscara", "imagen_url": "/assets/img/platos/p083_pizza_nutella.jpg"},
  {"nombre": "Banana Split", "descripcion": "Plátano con tres bolas de helado y chocolate.", "categoria": "Postres", "precio": 7.50, "alergenos": "Lactosa", "imagen_url": "/assets/img/platos/p084_banana_split.jpg"},
  {"nombre": "Sorbete de Limón", "descripcion": "Postre refrescante sin lácteos.", "categoria": "Postres", "precio": 4.50, "alergenos": "Ninguno", "imagen_url": "/assets/img/platos/p085_sorbete_limon.jpg"},
  {"nombre": "Tarta de Manzana", "descripcion": "Tarta clásica horneada servida tibia.", "categoria": "Postres", "precio": 6.00, "alergenos": "Gluten, Huevo", "imagen_url": "/assets/img/platos/p086_tarta_manzana.jpg"},
  {"nombre": "Mousse de Maracuyá", "descripcion": "Cremoso de fruta de la pasión.", "categoria": "Postres", "precio": 5.50, "alergenos": "Lactosa", "imagen_url": "/assets/img/platos/p087_mousse_maracuya.jpg"},
  {"nombre": "Profiteroles", "descripcion": "Masas rellenas de crema y bañadas en chocolate.", "categoria": "Postres", "precio": 7.00, "alergenos": "Gluten, Lactosa, Huevo", "imagen_url": "/assets/img/platos/p088_profiteroles.jpg"},
  {"nombre": "Crepas de Cajeta", "descripcion": "Dos crepas bañadas en dulce de leche.", "categoria": "Postres", "precio": 6.50, "alergenos": "Gluten, Lactosa, Huevo", "imagen_url": "/assets/img/platos/p089_crepas.jpg"},
  {"nombre": "Arroz con Leche", "descripcion": "Postre tradicional con canela.", "categoria": "Postres", "precio": 4.50, "alergenos": "Lactosa", "imagen_url": "/assets/img/platos/p090_arroz_con_leche.jpg"},
  {"nombre": "Hamburguesa Monster", "descripcion": "Doble carne queso azul tocino y cebolla caramelizada.", "categoria": "Hamburguesas", "precio": 18.00, "alergenos": "Gluten, Lactosa, Sésamo", "imagen_url": "/assets/img/platos/p050_hamburguesa_monster.jpg"},
  {"nombre": "Poke Bowl Atún", "descripcion": "Arroz vinagreta atún fresco y edamames.", "categoria": "Ensaladas", "precio": 14.50, "alergenos": "Pescado", "imagen_url": "/assets/img/platos/p030_poke_salmon.jpg"},
  {"nombre": "Ribs BBQ Full Rack", "descripcion": "Costillar completo de cerdo con salsa secreta.", "categoria": "Carnes", "precio": 32.00, "alergenos": "Ninguno", "imagen_url": "/assets/img/platos/p064_costillas.jpg"},
  {"nombre": "Paella Mixta", "descripcion": "Arroz con pollo mariscos y azafrán.", "categoria": "Mariscos", "precio": 24.00, "alergenos": "Pescado, Crustáceos, Moluscos", "imagen_url": "/assets/img/platos/p094_paella.jpg"},
  {"nombre": "Pasta Pesto Pollo", "descripcion": "Penne con salsa pesto y pechuga asada.", "categoria": "Pastas", "precio": 15.50, "alergenos": "Gluten, Lactosa, Frutos de cáscara", "imagen_url": "/assets/img/platos/p088_pesto.jpg"},
  {"nombre": "Sándwich Cubano", "descripcion": "Cerdo asado jamón queso suizo y mostaza.", "categoria": "Sándwiches", "precio": 10.50, "alergenos": "Gluten, Lactosa", "imagen_url": "/assets/img/platos/p060_cubano.jpg"},
  {"nombre": "Ensalada Cobb", "descripcion": "Pollo huevo aguacate tocino y queso azul.", "categoria": "Ensaladas", "precio": 11.50, "alergenos": "Lactosa, Huevo", "imagen_url": "/assets/img/platos/p028_cobb.jpg"},
  {"nombre": "Ceviche de Mango", "descripcion": "Pescado blanco marinado con mango fresco.", "categoria": "Mariscos", "precio": 14.00, "alergenos": "Pescado", "imagen_url": "/assets/img/platos/p073_ceviche_pescado.jpg"},
  {"nombre": "Lasagna Vegetariana", "descripcion": "Capas de pasta con espinacas y ricota.", "categoria": "Pastas", "precio": 14.00, "alergenos": "Gluten, Lactosa, Huevo", "imagen_url": "/assets/img/platos/p085_lasana.jpg"},
  {"nombre": "Tostadas de Tinga", "descripcion": "3 tostadas de pollo deshebrado con crema.", "categoria": "Entradas", "precio": 8.50, "alergenos": "Lactosa", "imagen_url": "/assets/img/platos/p100_tostadas.jpg"},
  {"nombre": "Coca-Cola Regular", "descripcion": "Refresco de cola 355ml.", "categoria": "Refrescos", "precio": 2.50, "alergenos": "Ninguno", "imagen_url": "/assets/img/bebidas/b001_cocacola.jpg"},
  {"nombre": "Coca-Cola Light", "descripcion": "Refresco de cola sin azúcar 355ml.", "categoria": "Refrescos", "precio": 2.50, "alergenos": "Ninguno", "imagen_url": "/assets/img/bebidas/b002_cocacola_light.jpg"},
  {"nombre": "Coca-Cola Zero", "descripcion": "Refresco de cola sin calorías 355ml.", "categoria": "Refrescos", "precio": 2.50, "alergenos": "Ninguno", "imagen_url": "/assets/img/bebidas/b003_cocacola_zero.jpg"},
  {"nombre": "Sprite", "descripcion": "Refresco de lima-limón 355ml.", "categoria": "Refrescos", "precio": 2.50, "alergenos": "Ninguno", "imagen_url": "/assets/img/bebidas/b004_sprite.jpg"},
  {"nombre": "Fanta de Naranja", "descripcion": "Refresco sabor naranja 355ml.", "categoria": "Refrescos", "precio": 2.50, "alergenos": "Ninguno", "imagen_url": "/assets/img/bebidas/b005_fanta.jpg"},
  {"nombre": "7Up", "descripcion": "Refresco lima-limón burbujeante.", "categoria": "Refrescos", "precio": 2.50, "alergenos": "Ninguno", "imagen_url": "/assets/img/bebidas/b006_7up.jpg"},
  {"nombre": "Ginger Ale", "descripcion": "Refresco de jengibre natural.", "categoria": "Refrescos", "precio": 3.00, "alergenos": "Ninguno", "imagen_url": "/assets/img/bebidas/b007_ginger_ale.jpg"},
  {"nombre": "Agua Mineral (500ml)", "descripcion": "Agua carbonatada refrescante.", "categoria": "Aguas", "precio": 2.00, "alergenos": "Ninguno", "imagen_url": "/assets/img/bebidas/b008_agua_mineral.jpg"},
  {"nombre": "Agua Natural (500ml)", "descripcion": "Agua purificada embotellada.", "categoria": "Aguas", "precio": 1.50, "alergenos": "Ninguno", "imagen_url": "/assets/img/bebidas/b009_agua_natural.jpg"},
  {"nombre": "Agua Perrier", "descripcion": "Agua mineral premium importada.", "categoria": "Aguas", "precio": 3.50, "alergenos": "Ninguno", "imagen_url": "/assets/img/bebidas/b010_perrier.jpg"},
  {"nombre": "Limonada Natural", "descripcion": "Zumo de limón recién exprimido.", "categoria": "Jugos", "precio": 3.00, "alergenos": "Ninguno", "imagen_url": "/assets/img/bebidas/b011_limonada.jpg"},
  {"nombre": "Naranjada", "descripcion": "Mezcla de naranja con agua mineral.", "categoria": "Jugos", "precio": 3.50, "alergenos": "Ninguno", "imagen_url": "/assets/img/bebidas/b012_naranjada.jpg"},
  {"nombre": "Jugo de Manzana", "descripcion": "Jugo dulce 100% fruta.", "categoria": "Jugos", "precio": 2.50, "alergenos": "Ninguno", "imagen_url": "/assets/img/bebidas/b013_jugo_manzana.jpg"},
  {"nombre": "Jugo de Naranja Natural", "descripcion": "Zumo fresco de naranjas de temporada.", "categoria": "Jugos", "precio": 4.00, "alergenos": "Ninguno", "imagen_url": "/assets/img/bebidas/b014_jugo_naranja.jpg"},
  {"nombre": "Té Helado de Limón", "descripcion": "Té negro frío con esencia cítrica.", "categoria": "Tés", "precio": 3.00, "alergenos": "Ninguno", "imagen_url": "/assets/img/bebidas/b015_te_helado.jpg"},
  {"nombre": "Té Helado de Durazno", "descripcion": "Té negro frío con toque frutal.", "categoria": "Tés", "precio": 3.00, "alergenos": "Ninguno", "imagen_url": "/assets/img/bebidas/b016_te_durazno.jpg"},
  {"nombre": "Café Americano", "descripcion": "Café negro tradicional.", "categoria": "Cafés", "precio": 2.50, "alergenos": "Ninguno", "imagen_url": "/assets/img/bebidas/b017_americano.jpg"},
  {"nombre": "Café Espresso", "descripcion": "Extracto concentrado de café.", "categoria": "Cafés", "precio": 2.00, "alergenos": "Ninguno", "imagen_url": "/assets/img/bebidas/b018_espresso.jpg"},
  {"nombre": "Espresso Doble", "descripcion": "Doble carga de café concentrado.", "categoria": "Cafés", "precio": 3.00, "alergenos": "Ninguno", "imagen_url": "/assets/img/bebidas/b019_espresso_doble.jpg"},
  {"nombre": "Cappuccino", "descripcion": "Espresso con leche vaporizada y espuma.", "categoria": "Cafés", "precio": 3.50, "alergenos": "Lactosa", "imagen_url": "/assets/img/bebidas/b020_cappuccino.jpg"},
  {"nombre": "Latte Macchiato", "descripcion": "Leche manchada con espresso suave.", "categoria": "Cafés", "precio": 3.50, "alergenos": "Lactosa", "imagen_url": "/assets/img/bebidas/b021_latte.jpg"},
  {"nombre": "Café Mocha", "descripcion": "Mezcla de espresso chocolate y leche.", "categoria": "Cafés", "precio": 4.00, "alergenos": "Lactosa", "imagen_url": "/assets/img/bebidas/b022_mocha.jpg"},
  {"nombre": "Frappé de Caramelo", "descripcion": "Café granizado con jarabe de caramelo.", "categoria": "Cafés Fríos", "precio": 5.00, "alergenos": "Lactosa", "imagen_url": "/assets/img/bebidas/b023_frappe_caramelo.jpg"},
  {"nombre": "Frappé de Mocha", "descripcion": "Café granizado con chocolate.", "categoria": "Cafés Fríos", "precio": 5.00, "alergenos": "Lactosa", "imagen_url": "/assets/img/bebidas/b024_frappe_mocha.jpg"},
  {"nombre": "Batido de Fresa", "descripcion": "Fresa fresca con helado de vainilla.", "categoria": "Batidos", "precio": 4.50, "alergenos": "Lactosa", "imagen_url": "/assets/img/bebidas/b025_batido_fresa.jpg"},
  {"nombre": "Batido de Vainilla", "descripcion": "Clásico batido de vainilla cremosa.", "categoria": "Batidos", "precio": 4.50, "alergenos": "Lactosa", "imagen_url": "/assets/img/bebidas/b026_batido_vainilla.jpg"},
  {"nombre": "Batido de Chocolate", "descripcion": "Cacao puro batido con leche fría.", "categoria": "Batidos", "precio": 4.50, "alergenos": "Lactosa", "imagen_url": "/assets/img/bebidas/b027_batido_chocolate.jpg"},
  {"nombre": "Smoothie de Frutos Rojos", "descripcion": "Mezcla de moras fresas y frambuesas.", "categoria": "Batidos", "precio": 5.50, "alergenos": "Ninguno", "imagen_url": "/assets/img/bebidas/b028_smoothie_rojos.jpg"},
  {"nombre": "Smoothie Verde", "descripcion": "Espinaca piña y manzana verde.", "categoria": "Batidos", "precio": 6.00, "alergenos": "Ninguno", "imagen_url": "/assets/img/bebidas/b029_smoothie_verde.jpg"},
  {"nombre": "Cerveza Clara", "descripcion": "Cerveza lager ligera y refrescante.", "categoria": "Cervezas", "precio": 4.50, "alergenos": "Gluten", "imagen_url": "/assets/img/bebidas/b030_cerveza_clara.jpg"},
  {"nombre": "Cerveza Oscura", "descripcion": "Cerveza con notas de café y malta.", "categoria": "Cervezas", "precio": 5.00, "alergenos": "Gluten", "imagen_url": "/assets/img/bebidas/b031_cerveza_oscura.jpg"},
  {"nombre": "Cerveza IPA", "descripcion": "Cerveza artesanal con lúpulo intenso.", "categoria": "Cervezas", "precio": 6.50, "alergenos": "Gluten", "imagen_url": "/assets/img/bebidas/b032_cerveza_ipa.jpg"},
  {"nombre": "Cerveza Sin Alcohol", "descripcion": "Sabor a cerveza tradicional 0.0.", "categoria": "Cervezas", "precio": 4.00, "alergenos": "Gluten", "imagen_url": "/assets/img/bebidas/b033_cerveza_sin_alcohol.jpg"},
  {"nombre": "Michelada Clásica", "descripcion": "Cerveza con limón sal y salsas.", "categoria": "Cervezas", "precio": 6.00, "alergenos": "Gluten", "imagen_url": "/assets/img/bebidas/b034_michelada.jpg"},
  {"nombre": "Copa de Vino Tinto", "descripcion": "Vino joven selección de la casa.", "categoria": "Vinos", "precio": 6.00, "alergenos": "Sulfitos", "imagen_url": "/assets/img/bebidas/b035_copa_tinto.jpg"},
  {"nombre": "Copa de Vino Blanco", "descripcion": "Vino fresco y equilibrado.", "categoria": "Vinos", "precio": 6.00, "alergenos": "Sulfitos", "imagen_url": "/assets/img/bebidas/b036_copa_blanco.jpg"},
  {"nombre": "Copa de Vino Rosado", "descripcion": "Vino con notas frutales.", "categoria": "Vinos", "precio": 6.50, "alergenos": "Sulfitos", "imagen_url": "/assets/img/bebidas/b037_copa_rosado.jpg"},
  {"nombre": "Botella Cabernet", "descripcion": "Vino tinto reserva botella 750ml.", "categoria": "Vinos", "precio": 28.00, "alergenos": "Sulfitos", "imagen_url": "/assets/img/bebidas/b038_botella_cabernet.jpg"},
  {"nombre": "Botella Chardonnay", "descripcion": "Vino blanco reserva botella 750ml.", "categoria": "Vinos", "precio": 26.00, "alergenos": "Sulfitos", "imagen_url": "/assets/img/bebidas/b039_botella_chardonnay.jpg"},
  {"nombre": "Margarita Clásica", "descripcion": "Tequila limón y licor de naranja.", "categoria": "Cócteles", "precio": 8.00, "alergenos": "Ninguno", "imagen_url": "/assets/img/bebidas/b040_margarita.jpg"},
  {"nombre": "Margarita de Fresa", "descripcion": "Variante dulce con fresas naturales.", "categoria": "Cócteles", "precio": 8.50, "alergenos": "Ninguno", "imagen_url": "/assets/img/bebidas/b041_margarita_fresa.jpg"},
  {"nombre": "Piña Colada", "descripcion": "Ron coco y piña batidos con hielo.", "categoria": "Cócteles", "precio": 8.50, "alergenos": "Ninguno", "imagen_url": "/assets/img/bebidas/b042_pina_colada.jpg"},
  {"nombre": "Mojito Clásico", "descripcion": "Ron menta fresca azúcar y soda.", "categoria": "Cócteles", "precio": 8.00, "alergenos": "Ninguno", "imagen_url": "/assets/img/bebidas/b043_mojito.jpg"},
  {"nombre": "Mojito de Frutos Rojos", "descripcion": "Mojito con toques de arándano y frambuesa.", "categoria": "Cócteles", "precio": 9.00, "alergenos": "Ninguno", "imagen_url": "/assets/img/bebidas/b044_mojito_rojos.jpg"},
  {"nombre": "Daiquiri de Limón", "descripcion": "Ron blanco batido con cítricos.", "categoria": "Cócteles", "precio": 8.00, "alergenos": "Ninguno", "imagen_url": "/assets/img/bebidas/b045_daiquiri.jpg"},
  {"nombre": "Tequila Sunrise", "descripcion": "Tequila naranja y granadina.", "categoria": "Cócteles", "precio": 8.50, "alergenos": "Ninguno", "imagen_url": "/assets/img/bebidas/b046_tequila_sunrise.jpg"},
  {"nombre": "Long Island Iced Tea", "descripcion": "Mezcla de 5 licores blancos con cola.", "categoria": "Cócteles", "precio": 10.00, "alergenos": "Ninguno", "imagen_url": "/assets/img/bebidas/b047_long_island.jpg"},
  {"nombre": "Gin Tonic", "descripcion": "Ginebra premium con agua tónica.", "categoria": "Cócteles", "precio": 9.00, "alergenos": "Ninguno", "imagen_url": "/assets/img/bebidas/b048_gintonic.jpg"},
  {"nombre": "Aperol Spritz", "descripcion": "Vino espumoso Aperol y soda.", "categoria": "Cócteles", "precio": 9.50, "alergenos": "Sulfitos", "imagen_url": "/assets/img/bebidas/b049_aperol.jpg"},
  {"nombre": "Carajillo", "descripcion": "Espresso con Licor 43 batido.", "categoria": "Cócteles", "precio": 7.50, "alergenos": "Ninguno", "imagen_url": "/assets/img/bebidas/b050_carajillo.jpg"}
];

const PRODUCT_SPECIFIC_IMAGES: Record<string, string> = {
  "Guacamole Tradicional": "https://images.unsplash.com/photo-1541529086526-db283c563270?q=80&w=500&auto=format",
  "Dedos de Queso": "https://images.unsplash.com/photo-1531390554801-7bad5585edee?q=80&w=500&auto=format",
  "Hamburguesa Clásica": "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?q=80&w=500&auto=format",
  "Hamburguesa con Queso": "https://images.unsplash.com/photo-1550547660-d9450f859349?q=80&w=500&auto=format",
  "Pizza Margherita": "https://images.unsplash.com/photo-1513104890138-7c749659a591?q=80&w=500&auto=format",
  "Pizza Pepperoni": "https://images.unsplash.com/photo-1628840042765-356cda07504e?q=80&w=500&auto=format",
  "Coca-Cola Regular": "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?q=80&w=500&auto=format",
  "Café Americano": "https://images.unsplash.com/photo-1509042239860-f550ce710b93?q=80&w=500&auto=format",
  "Cerveza Clara": "https://images.unsplash.com/photo-1535958636474-b021ee887b13?q=80&w=500&auto=format",
  "Salmón a la Plancha": "https://images.unsplash.com/photo-1467003909585-2f8a72700288?q=80&w=500&auto=format",
  "Pastel de Chocolate": "https://images.unsplash.com/photo-1578985545062-69928b1d9587?q=80&w=500&auto=format",
  "Tacos al Pastor": "https://images.unsplash.com/photo-1551504734-5ee1c4a1479b?q=80&w=500&auto=format"
};

const OFFICIAL_MENU: Omit<Producto, 'id'>[] = OFFICIAL_MENU_RAW.map(p => ({
  ...p,
  disponible: true,
  // Preferimos imágenes específicas, si no la de categoría. Ignoramos las rutas /assets locales.
  imagen_url: PRODUCT_SPECIFIC_IMAGES[p.nombre] || CATEGORY_IMAGES[p.categoria] || 'https://images.unsplash.com/photo-1495195129352-aec325a55b65?q=80&w=500&auto=format'
}));

export async function seedDatabase(force = false) {
  // Versión 6 para forzar actualización con imágenes reales
  const lastCheck = localStorage.getItem('menu_last_sync_v6');
  if (!force && lastCheck) {
    console.log('Skipping sync check: already synced in v6.');
    return false;
  }

  const productosRef = collection(db, 'productos');
  const snapshot = await getDocs(query(productosRef, limit(400)));
  
  // Si no forzamos y ya tenemos los 150 productos, no hacemos nada
  if (!force && snapshot.size >= 150) {
    console.log('La base de datos ya tiene el menú completo v6.');
    localStorage.setItem('menu_last_sync_v6', Date.now().toString());
    return false;
  }

  console.log(`Sincronizando menú oficial v6 (${OFFICIAL_MENU.length} artículos)...`);
  
  // Procedemos a limpiar y re-poblar
  const batch = writeBatch(db);
  
  // Borramos los anteriores para una base limpia como pidió el usuario
  snapshot.docs.forEach(d => {
    batch.delete(d.ref);
  });

  // Dividimos en batches de 50 (límite de Firestore es 500, pero 150 caben bien en uno solo)
  // Sin embargo, para seguridad y futuras expansiones, lo hacemos simple
  for (const product of OFFICIAL_MENU) {
    const newDocRef = doc(productosRef);
    batch.set(newDocRef, product);
  }

  await batch.commit();
  localStorage.setItem('menu_last_sync_v6', Date.now().toString());
  console.log(`Menú actualizado v6: ${OFFICIAL_MENU.length} productos procesados.`);
  return true;
}
