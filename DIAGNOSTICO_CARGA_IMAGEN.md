# 🔍 Diagnóstico de Carga de Imágenes en Boletines

## Paso 1: Verificar que el backend esté corriendo

Abre una terminal y ejecuta:
```powershell
python main.py
```

Deberías ver:
```
🚀 Iniciando servidor FastAPI en http://localhost:8000
INFO:     Uvicorn running on http://0.0.0.0:8000
```

## Paso 2: Abrir Herramientas de Desarrollo en el Navegador

1. Abre Chrome/Edge
2. Presiona `F12` para abrir DevTools
3. Ve a la pestaña **Console**
4. Ve a la pestaña **Network**

## Paso 3: Intentar Subir una Imagen

1. Abre un siniestro
2. Haz clic en "Generar Boletín"
3. Selecciona una imagen
4. Haz clic en "Subir Foto"

## Paso 4: Revisar Console (Navegador)

En la consola del navegador deberías ver:

```
📤 Iniciando subida de foto...
📁 Archivo: [nombre].png Tamaño: [tamaño]
🆔 ID Siniestro: [id]
🔑 Token presente: Sí
🌐 URL: http://localhost:8000/siniestros/[id]/foto/subir
📡 Status: 200
📋 Response headers: {...}
✅ Respuesta completa: {estatus: true, rutaFoto: "...", ...}
📂 Ruta de foto actualizada: Boletin/imagenesSiniestros/[id]/[archivo]
⏱️ Programando limpieza de estado en 2 segundos...
🧹 Limpiando estado de selección...
```

### ❌ Si ves algún error:

**Error 401 Unauthorized:**
- Token expirado o inválido
- Necesitas volver a hacer login

**Error 403 Forbidden:**
- Tu rol no tiene permisos
- Verifica que seas Admin, Coordinador o Monitorista

**Error 500:**
- Error del servidor
- Revisa la terminal del backend

**Error de CORS:**
- Problema de configuración del servidor
- Revisa el mensaje exacto

## Paso 5: Revisar Network (Navegador)

En la pestaña Network:

1. Busca la petición `foto/subir`
2. Haz clic en ella
3. Ve a **Headers**:
   - Method: `POST`
   - Status: `200 OK`
   - Request Headers debe incluir:
     - `Authorization: Bearer [token]`
     - `Content-Type: multipart/form-data; boundary=...`
4. Ve a **Response**:
   ```json
   {
     "estatus": true,
     "mensaje": "Foto subida exitosamente",
     "rutaFoto": "Boletin/imagenesSiniestros/60/60.png",
     "nombreArchivo": "60.png"
   }
   ```

## Paso 6: Revisar Terminal del Backend

En la terminal donde corre `python main.py` deberías ver:

```
============================================================
📤 SUBIDA DE FOTO - Siniestro #60
============================================================
📁 Archivo: imagen.png
📏 Content-Type: image/png
👤 Usuario: [nombre] (ID: [id])
✅ Siniestro encontrado: Asalto
📊 Bytes leídos: [número]
📂 Directorio creado/verificado: C:\...\Boletin\imagenesSiniestros\60
💾 Guardando en: C:\...\Boletin\imagenesSiniestros\60\60.png
✅ Archivo guardado exitosamente
🗄️ Ruta relativa para BD: Boletin/imagenesSiniestros/60/60.png
📝 Actualizando boletín existente (ID: [id])
✅ Cambios guardados en base de datos
✅ Bitácora registrada
📤 Respuesta: {'estatus': True, ...}
============================================================
```

## Paso 7: Verificar que el Archivo se Guardó

Abre el explorador de archivos y navega a:
```
C:\Users\MERZA\Desktop\SiniestrosAPI-copia_nicolas\SiniestrosAPI-copia_nicolas\Boletin\imagenesSiniestros\[ID_SINIESTRO]\
```

Deberías ver un archivo: `[ID_SINIESTRO].png` o `[ID_SINIESTRO].jpg`

## Paso 8: Verificar que la Imagen se Puede Acceder vía HTTP

Abre el navegador y ve a:
```
http://localhost:8000/Boletin/imagenesSiniestros/60/60.png
```

Deberías ver la imagen. Si no se ve:
- ❌ El archivo no se guardó correctamente
- ❌ El path no coincide
- ❌ El servidor estático no está montado correctamente

## 🐛 Problemas Comunes y Soluciones

### Problema: "Parpadeo" pero no se sube

**Síntomas:**
- Ves el spinner por un momento
- Luego desaparece sin mensaje
- No aparece la imagen

**Posibles causas:**
1. **Error silencioso en el fetch:**
   - Abre DevTools Console
   - Busca errores en rojo
   - Copia el mensaje exacto

2. **Token expirado:**
   - Cierra sesión
   - Vuelve a iniciar sesión
   - Intenta de nuevo

3. **CORS bloqueado:**
   - Verifica que el frontend esté en `http://localhost:3000`
   - Verifica que el backend esté en `http://localhost:8000`

4. **Error de red:**
   - Verifica que el backend esté corriendo
   - Verifica que no haya firewall bloqueando

### Problema: Se sube pero no se ve

**Si la subida es exitosa pero no ves la imagen:**

1. **Verifica la ruta en la respuesta:**
   ```json
   "rutaFoto": "Boletin/imagenesSiniestros/60/60.png"
   ```

2. **Verifica que la URL de la imagen sea correcta:**
   En el componente, debería ser:
   ```
   http://localhost:8000/Boletin/imagenesSiniestros/60/60.png
   ```

3. **Verifica que el archivo exista:**
   ```powershell
   Test-Path "C:\Users\MERZA\Desktop\SiniestrosAPI-copia_nicolas\SiniestrosAPI-copia_nicolas\Boletin\imagenesSiniestros\60\60.png"
   ```
   Debería devolver `True`

4. **Intenta acceder directamente:**
   Copia la URL y pégala en el navegador

### Problema: Error 422 Unprocessable Entity

**Causa:** El servidor no puede procesar el FormData

**Solución:**
1. Verifica que estás enviando el archivo correctamente
2. Verifica que NO estés enviando `Content-Type` en los headers
3. El navegador debe establecer automáticamente `multipart/form-data`

## 📝 Información para Reportar

Si el problema persiste, por favor proporciona:

1. ✅ Logs de la **Console** del navegador (completos)
2. ✅ Captura de la pestaña **Network** del DevTools
3. ✅ Logs de la **Terminal** del backend (completos)
4. ✅ Resultado de: `Test-Path` al archivo guardado
5. ✅ Captura de pantalla del modal cuando intentas subir
6. ✅ ¿Qué navegador usas? (Chrome, Edge, Firefox)
7. ✅ ¿Qué rol de usuario tienes? (Admin, Coordinador, Monitorista)

## 🎯 Checklist de Verificación

- [ ] Backend corriendo en puerto 8000
- [ ] Frontend corriendo en puerto 3000
- [ ] Usuario con sesión activa (no expirada)
- [ ] Usuario con rol permitido (Admin/Coord/Monitorista)
- [ ] DevTools Console abierto
- [ ] DevTools Network abierto
- [ ] Imagen seleccionada (menos de 10MB)
- [ ] Click en "Subir Foto"
- [ ] Revisado logs en Console
- [ ] Revisado logs en Terminal
- [ ] Verificado que el archivo se guardó
- [ ] Intentado acceder a la imagen vía URL directa

---

**Última actualización:** 29 de enero de 2026
