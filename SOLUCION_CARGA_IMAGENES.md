# 🔧 SOLUCIÓN AL PROBLEMA DE CARGA DE IMÁGENES

## ✅ Cambios Realizados

### 1. **Corrección de Headers en FormData**
- ❌ ANTES: Se enviaban headers con `Content-Type: application/json`
- ✅ AHORA: Solo se envía `Authorization`, el navegador establece automáticamente el `Content-Type` correcto

### 2. **Logging Detallado**
- Frontend: Log completo en console con emojis
- Backend: Log detallado en terminal con información de cada paso

### 3. **Vista Previa Mejorada**
- Preview local ANTES de subir (usando FileReader)
- Cambio automático a imagen del servidor DESPUÉS de subir
- Cache-busting con `?t=${Date.now()}` para evitar caché

### 4. **Sin Timeout Automático**
- Ya NO se limpia el estado automáticamente
- El usuario puede ver la imagen subida claramente
- Mejor experiencia de usuario

## 🧪 Herramienta de Diagnóstico

He creado un archivo HTML de prueba: **`test_upload_simple.html`**

### Cómo Usarlo:

1. **Abre el archivo** en tu navegador:
   ```
   C:\Users\MERZA\Desktop\SiniestrosAPI-copia_nicolas\SiniestrosAPI-copia_nicolas\test_upload_simple.html
   ```

2. **Obtén tu token JWT**:
   - Abre tu aplicación en el navegador
   - Presiona `F12` (DevTools)
   - Ve a: **Application** > **Local Storage** > `http://localhost:3000`
   - Busca la key `token`
   - Copia el valor completo (sin comillas)

3. **Completa el formulario**:
   - ID Siniestro: (ej: 60)
   - Token: (pegar el token copiado)
   - Selecciona una imagen

4. **Haz clic en "Subir Imagen"**

5. **Observa el log**:
   - Verás TODO el proceso paso a paso
   - Si hay error, lo mostrará claramente

## 📋 Pasos para Probar en la Aplicación Real

### Paso 1: Reiniciar Backend
```powershell
# En la terminal donde corre el backend:
# Presiona Ctrl+C para detener
# Luego:
cd C:\Users\MERZA\Desktop\SiniestrosAPI-copia_nicolas\SiniestrosAPI-copia_nicolas
python main.py
```

Deberías ver:
```
🚀 Iniciando servidor FastAPI en http://localhost:8000
INFO:     Uvicorn running on http://0.0.0.0:8000
```

### Paso 2: Limpiar Caché del Frontend
```powershell
# En la terminal del frontend:
# Presiona Ctrl+C para detener
# Luego:
cd front
npm run dev
```

### Paso 3: Abrir DevTools ANTES de Probar
1. Abre tu navegador
2. Ve a `http://localhost:3000`
3. Presiona `F12` para abrir DevTools
4. Ve a la pestaña **Console**
5. Ve también a la pestaña **Network**

### Paso 4: Intentar Subir
1. Navega a Siniestros
2. Abre cualquier siniestro (clic en el ícono del ojo)
3. Clic en "Generar Boletín"
4. Selecciona una imagen → **Deberías ver la vista previa INMEDIATAMENTE**
5. Clic en "Subir Foto"

### Paso 5: Observar Console
Deberías ver algo como:

```
📤 Iniciando subida de foto...
📁 Archivo: imagen.png Tamaño: 1234567
🆔 ID Siniestro: 60
🔑 Token presente: Sí
🌐 URL: http://localhost:8000/siniestros/60/foto/subir
📡 Status: 200
📋 Response headers: {...}
✅ Respuesta completa: {estatus: true, rutaFoto: "Boletin/imagenesSiniestros/60/60.png", ...}
📂 Ruta de foto actualizada: Boletin/imagenesSiniestros/60/60.png
✅ Subida completada exitosamente
✅ Imagen cargada correctamente: Boletin/imagenesSiniestros/60/60.png
```

### Paso 6: Observar Terminal del Backend
En la terminal donde corre `python main.py` deberías ver:

```
============================================================
📤 SUBIDA DE FOTO - Siniestro #60
============================================================
📁 Archivo: imagen.png
📏 Content-Type: image/png
👤 Usuario: Nicolas Merza (ID: 821)
✅ Siniestro encontrado: Asalto
📊 Bytes leídos: 1234567
📂 Directorio creado/verificado: C:\...\Boletin\imagenesSiniestros\60
💾 Guardando en: C:\...\Boletin\imagenesSiniestros\60\60.png
✅ Archivo guardado exitosamente
🗄️ Ruta relativa para BD: Boletin/imagenesSiniestros/60/60.png
📝 Actualizando boletín existente (ID: 123)
✅ Cambios guardados en base de datos
✅ Bitácora registrada
📤 Respuesta: {'estatus': True, 'mensaje': 'Foto subida exitosamente', ...}
============================================================
```

## 🐛 Diagnóstico de Errores

### Error: "No hay credenciales de autenticación"
**Causa:** Token no encontrado o inválido
**Solución:**
1. Cierra sesión
2. Vuelve a iniciar sesión
3. Intenta de nuevo

### Error: 401 Unauthorized
**Causa:** Token expirado
**Solución:**
1. Refresca la página
2. Si persiste, cierra sesión e inicia nuevamente

### Error: 403 Forbidden
**Causa:** Tu rol no tiene permisos
**Solución:** Verifica que seas Admin, Coordinador o Monitorista

### Error: 500 Internal Server Error
**Causa:** Error en el servidor
**Solución:** 
1. Revisa la terminal del backend
2. Busca el stack trace completo
3. Copia el error y repórtalo

### No se ve la imagen después de subir
**Causa:** Ruta incorrecta o archivo no guardado
**Verificar:**
1. Revisa el log del backend - debe decir "✅ Archivo guardado exitosamente"
2. Verifica que el archivo existe:
   ```powershell
   Test-Path "C:\Users\MERZA\Desktop\SiniestrosAPI-copia_nicolas\SiniestrosAPI-copia_nicolas\Boletin\imagenesSiniestros\60\60.png"
   ```
3. Intenta acceder directamente: `http://localhost:8000/Boletin/imagenesSiniestros/60/60.png`

### "Parpadeo" sin mensaje
**Causa:** Error silencioso en JavaScript
**Solución:**
1. Abre Console en DevTools
2. Busca errores en rojo
3. Si hay un error de CORS, verifica que ambos servidores estén corriendo
4. Si hay error de red, verifica que el backend responda

## 📞 Información para Reportar

Si el problema persiste, necesito:

1. **Screenshot de Console** (DevTools)
2. **Screenshot de Network** tab (mostrando la petición `foto/subir`)
3. **Logs completos de la terminal** del backend
4. **Resultado de**:
   ```powershell
   Test-Path "C:\Users\MERZA\Desktop\SiniestrosAPI-copia_nicolas\SiniestrosAPI-copia_nicolas\Boletin\imagenesSiniestros\60\60.png"
   ```
5. **Respuesta de**: Abre en el navegador `http://localhost:8000/Boletin/imagenesSiniestros/60/60.png`

## ✅ Checklist

- [ ] Backend corriendo (puerto 8000)
- [ ] Frontend corriendo (puerto 3000)
- [ ] DevTools Console abierto
- [ ] DevTools Network abierto
- [ ] Usuario con sesión activa
- [ ] Usuario con rol permitido (Admin/Coord/Monitorista)
- [ ] Imagen seleccionada (menos de 10MB)
- [ ] Vista previa visible ANTES de subir
- [ ] Click en "Subir Foto"
- [ ] Logs revisados en Console
- [ ] Logs revisados en Terminal backend
- [ ] Archivo verificado en disco
- [ ] Imagen accesible vía HTTP

---

**Fecha:** 29 de enero de 2026
**Versión:** 2.0
