# 🧪 TEST PASO A PASO - Subida de Imagen

## Sigue estos pasos EXACTAMENTE:

### 1️⃣ Preparación
- [ ] Abre DevTools (F12)
- [ ] Ve a Console
- [ ] Limpia la console (🚫 Clear console)
- [ ] Ve también a la pestaña Network

### 2️⃣ Selecciona la Imagen
- [ ] En el modal, haz scroll hacia abajo
- [ ] Click en "Haz clic para seleccionar una imagen"
- [ ] Selecciona tu imagen (222.jpg)

**¿Qué debería pasar?**
```
En Console deberías ver:
- Ningún mensaje todavía (la selección no genera logs)

En el modal deberías ver:
- Vista previa de la imagen INMEDIATAMENTE
- El texto cambia a mostrar el nombre del archivo
- Aparece un botón "Subir Foto" (azul)
```

### 3️⃣ Verifica que Todo Esté Listo
**Responde estas preguntas:**

A. ¿Ves la vista previa de la imagen? ___________
B. ¿Cambió el texto para mostrar el nombre del archivo? ___________
C. ¿Apareció un botón azul "Subir Foto"? ___________

**Si respondiste NO a alguna, DETENTE y avísame.**

### 4️⃣ Click en "Subir Foto"
- [ ] Click en el botón azul "Subir Foto"
- [ ] NO cierres el modal
- [ ] Observa la Console

**¿Qué debería pasar?**
```
En Console deberías ver INMEDIATAMENTE:
═══════════════════════════════════════
📤 INICIANDO SUBIDA DE FOTO
═══════════════════════════════════════
📁 Archivo: 222.jpg
📊 Tamaño: [número] bytes
🆔 ID Siniestro: 60
🌐 API_URL: http://localhost:8000
✅ FormData creado
🔑 Token obtenido: Bearer eyJ...
🌐 URL completa: http://localhost:8000/siniestros/60/foto/subir
📤 Enviando petición...
```

### 5️⃣ Espera la Respuesta
**Después de unos segundos, deberías ver:**

**CASO A - ÉXITO:**
```
📡 Respuesta recibida
📊 Status: 200 OK
✅ Respuesta JSON parseada: {estatus: true, ...}
📂 Actualizando ruta de foto: Boletin/imagenesSiniestros/60/60.jpg
═══════════════════════════════════════
✅ SUBIDA COMPLETADA EXITOSAMENTE
═══════════════════════════════════════
```

**CASO B - ERROR:**
```
❌ ERROR EN SUBIDA DE FOTO
Error completo: [mensaje de error]
```

### 6️⃣ Verifica la Terminal del Backend

**En la terminal donde corre python main.py deberías ver:**
```
============================================================
📤 SUBIDA DE FOTO - Siniestro #60
============================================================
📁 Archivo: 222.jpg
📏 Content-Type: image/jpeg
👤 Usuario: [tu nombre] (ID: [tu id])
✅ Siniestro encontrado: Asalto
📊 Bytes leídos: [número]
📂 Directorio creado/verificado: ...
💾 Guardando en: ...
✅ Archivo guardado exitosamente
...
```

---

## 📋 REPORTE

**Por favor, copia y responde:**

### Console del Navegador (TODO lo que apareció):
```
[PEGA AQUÍ]
```

### Terminal del Backend (TODO lo que apareció):
```
[PEGA AQUÍ]
```

### Pestaña Network:
- ¿Aparece una petición "foto/subir"? __________
- Si SÍ, ¿qué Status Code tiene? __________
- Click en ella y ve a Response, ¿qué dice? __________

### Estado del Modal:
- ¿Apareció algún mensaje toast (notificación)? __________
- Si SÍ, ¿qué decía? __________
- ¿La imagen sigue visible en el modal? __________

---

## 🚨 CASOS DE ERROR COMUNES

### ERROR 1: No aparece nada en Console
**Causa:** El evento click no se está disparando
**Solución:** Verifica que el botón "Subir Foto" sea realmente azul y clickeable

### ERROR 2: "NO HAY TOKEN DE AUTENTICACIÓN"
**Causa:** Token expirado o no encontrado
**Solución:** Cierra sesión y vuelve a iniciar sesión

### ERROR 3: "Failed to fetch"
**Causa:** Backend no está corriendo
**Solución:** Verifica que python main.py esté ejecutándose

### ERROR 4: Status 500
**Causa:** Error en el servidor
**Solución:** Revisa la terminal del backend para ver el error completo

### ERROR 5: Status 401/403
**Causa:** Problemas de autenticación/permisos
**Solución:** Verifica tu rol y vuelve a iniciar sesión

---

**COMPLETA ESTE REPORTE Y PÉGAMELO** 📝
