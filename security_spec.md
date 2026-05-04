# Especificación de Seguridad de Firestore: Smart Restaurant

## 1. Invariantes de Datos
- Un producto debe tener un nombre, precio y categoría válidos.
- El precio debe ser un número positivo.
- La disponibilidad es un booleano.
- Las imágenes están limitadas en tamaño (implícitamente por el cliente, pero validadas por tamaño de cadena).

## 2. Los Payloads "Dirty Dozen" (Intentos de Ataque)
1. **Suplantación de Identidad:** Intentar crear un producto sin estar autenticado.
2. **Inyección de Atributos Prohibidos:** Intentar agregar un campo `isAdmin: true` a un documento.
3. **Precios Negativos:** Intentar establecer un precio de `-100.00`.
4. **Nombres Gigantes:** Intentar enviar un nombre de producto de 1MB para agotar recursos.
5. **IDs Maliciosos:** Usar IDs con caracteres especiales para intentar inyecciones.
6. **Escalada de Privilegios:** Intentar modificar un producto siendo un usuario normal (en este demo permitimos acceso, pero simularemos restricciones).
7. **Bypass de Validación:** Enviar un producto sin el campo `categoria`.
8. **Tipos de Datos Erróneos:** Enviar un string donde se espera un número (precio).
9. **Spam de Comandas:** Crear miles de pedidos en segundos.
10. **Lectura de PII:** Intentar leer la colección de `usuarios` (si existiera) sin permiso.
11. **Modificación de Timestamps:** Intentar establecer manualmente `createdAt` en el futuro.
12. **Borrado Masivo:** Intentar borrar la colección completa de productos.

## 3. Estrategia de Reglas
- Usaremos el patrón de "Puerta Maestra".
- Validaremos tipos y rangos en cada escritura.
- Restringiremos el tamaño de los strings.
