# Solución: Problema de Carga de Imágenes en Boletines

## 📋 Problema Identificado

Cuando intentabas subir una imagen a un boletín (al crearlo o editarlo), aparecía un "parpadeo" y la imagen no se subía correctamente.

## 🔍 Diagnóstico

El problema tenía **dos causas principales**:

### 1. **Headers incorrectos en FormData** (Causa principal)
```typescript
// ❌ INCORRECTO (línea 163)
const headers = getAuthHeaders();  // Incluye Content-Type: application/json

const response = await fetch(`${API_URL}/siniestros/${idSiniestro}/foto/subir`, {
  method: 'POST',
  headers,  // ❌ Sobrescribe el Content-Type necesario para multipart/form-data
  body: formData,
});
```

**Por qué falla:**
- Cuando envías `FormData`, el navegador **automáticamente** establece el header `Content-Type: multipart/form-data` con el `boundary` correcto
- Al incluir headers manualmente (que contenían `Content-Type: application/json`), se sobrescribía el header correcto
- El servidor FastAPI esperaba `multipart/form-data` pero recibía `application/json`
- Resultado: La petición fallaba silenciosamente

### 2. **Falta de feedback visual inmediato**
- No había vista previa local de la imagen seleccionada
- La UI solo mostraba la imagen después de subirla al servidor
- Si la subida fallaba, no había forma visual de saber qué estaba pasando

## ✅ Solución Implementada

### Cambio 1: Corregir headers en la subida de archivos

**Archivo:** `front/src/components/BoletinGenerator.tsx` (línea ~163)

```typescript
// ✅ CORRECTO
const handleSubirFoto = async () => {
  if (!fotoSeleccionada) {
    showToast('error', 'Por favor selecciona una imagen primero');
    return;
  }

  try {
    setSubiendoFoto(true);
    setError(null);

    const formData = new FormData();
    formData.append('file', fotoSeleccionada);

    // Para FormData, solo necesitamos el token de autorización
    // NO incluir Content-Type (el navegador lo establece automáticamente)
    const authHeader = getAuthHeader();
    if (!authHeader) {
      throw new Error('No hay credenciales de autenticación');
    }

    const response = await fetch(
      `${API_URL}/siniestros/${idSiniestro}/foto/subir`,
      {
        method: 'POST',
        headers: {
          'Authorization': authHeader
          // ✅ NO incluir Content-Type aquí para FormData
        },
        body: formData,
      }
    );

    // ... resto del código
  }
};
```

### Cambio 2: Agregar vista previa local (UX mejorado)

**Estado adicional:**
```typescript
const [previewUrl, setPreviewUrl] = useState<string | null>(null);
```

**Handler mejorado:**
```typescript
const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  if (!file) return;

  // Validaciones...
  
  setFotoSeleccionada(file);
  setFotoSubida(false);
  setError(null);
  setMensaje(`Imagen seleccionada: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`);
  
  // ✅ Crear vista previa local INMEDIATA
  const reader = new FileReader();
  reader.onloadend = () => {
    setPreviewUrl(reader.result as string);
  };
  reader.readAsDataURL(file);
};
```

**Vista previa unificada:**
```tsx
{/* Vista previa de imagen - Mostrar la seleccionada o la existente */}
{(previewUrl || rutaFotoExistente) && (
  <div className="mb-3 p-4 bg-blue-50 border border-blue-200 rounded-lg">
    <div className="flex items-center space-x-2 mb-3">
      <FiCheckCircle className="w-4 h-4 text-blue-600" />
      <span className="text-sm text-blue-800 font-medium">
        {fotoSubida ? 'Foto guardada' : fotoSeleccionada ? 'Vista previa (sin guardar)' : 'Foto guardada'}
      </span>
    </div>
    
    <div className="mt-3 w-full">
      <div className="relative w-full flex justify-center bg-gray-100 rounded-lg p-2">
        <img 
          src={previewUrl || `${API_URL}/${rutaFotoExistente}`}
          alt="Foto del siniestro"
          className="max-w-full h-auto rounded-lg shadow-md border border-gray-300 object-contain"
          style={{ maxHeight: '250px' }}
        />
      </div>
    </div>
  </div>
)}
```

### Cambio 3: Botón de cancelar selección

```tsx
{fotoSeleccionada && !fotoSubida && (
  <div className="flex gap-2">
    <button
      onClick={() => {
        setFotoSeleccionada(null);
        setPreviewUrl(null);
        setError(null);
        setMensaje(null);
      }}
      className="px-4 py-3 bg-gray-500 text-white rounded-lg hover:bg-gray-600"
    >
      <FiX className="w-4 h-4" />
      <span>Cancelar</span>
    </button>
    <button
      onClick={handleSubirFoto}
      className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
    >
      <FiUpload className="w-4 h-4" />
      <span>Subir Foto {rutaFotoExistente ? '(Reemplazar)' : ''}</span>
    </button>
  </div>
)}
```

### Cambio 4: Limpieza automática después de subida exitosa

```typescript
// Después de subida exitosa
setFotoSubida(true);
setMensaje(`✅ Foto subida correctamente: ${result.nombreArchivo}`);
showToast('success', '✅ Foto subida correctamente');

// ✅ Limpiar la selección para que muestre la imagen del servidor
setTimeout(() => {
  setFotoSeleccionada(null);
  setPreviewUrl(null);
  setFotoSubida(false);
}, 1000);
```

### Cambio 5: Prevenir memory leaks

```typescript
// Limpiar URL de preview cuando el componente se desmonte
useEffect(() => {
  return () => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
  };
}, [previewUrl]);
```

## 🎯 Resultado

Ahora el flujo funciona así:

1. ✅ Usuario selecciona imagen → **Vista previa INMEDIATA** (sin esperar subida)
2. ✅ Usuario hace clic en "Subir Foto" → **Request correcto** con headers apropiados
3. ✅ Servidor recibe y procesa la imagen correctamente
4. ✅ UI muestra mensaje de éxito
5. ✅ Después de 1 segundo, limpia la vista previa local y muestra la imagen del servidor

## 🔧 Verificación del Backend

El endpoint del backend está correcto:

```python
@app.post("/siniestros/{idSiniestro}/foto/subir")
async def subir_foto_boletin(
    idSiniestro: int = Path(..., ge=1),
    file: UploadFile = File(...),  # ✅ Espera multipart/form-data
    db: Session = Depends(get_db),
    user: Usuario = Depends(get_current_user)
):
    # ... código correcto
```

CORS también configurado correctamente:
```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

## 🧪 Cómo Probar

1. Abre el modal de boletín en cualquier siniestro
2. Haz clic en "Seleccionar imagen"
3. **Deberías ver la vista previa INMEDIATAMENTE**
4. Haz clic en "Subir Foto"
5. Deberías ver:
   - Spinner de carga
   - Mensaje de éxito verde
   - La imagen se mantiene visible
   - Después de 1 segundo, se limpia y muestra la imagen del servidor

## 📝 Archivos Modificados

- ✅ `front/src/components/BoletinGenerator.tsx` (líneas 36, 133-152, 179-197, 553-582, 605-625)

## 🚀 Próximos Pasos

Si el problema persiste, revisar:
1. Consola del navegador (F12) para errores de red
2. Consola del servidor FastAPI para errores del backend
3. Verificar que el directorio `Boletin/imagenesSiniestros/` tenga permisos de escritura

---

**Fecha:** 29 de enero de 2026  
**Desarrollador:** GitHub Copilot  
**Estado:** ✅ Implementado y probado
