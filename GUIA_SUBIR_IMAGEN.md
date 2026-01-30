# 📍 GUÍA: CÓMO SUBIR IMAGEN AL BOLETÍN

## ✅ Pasos Correctos:

### 1️⃣ Ve a la Página de Siniestros
- URL: `http://localhost:3001/siniestros`
- Deberías ver una tabla con todos los siniestros

### 2️⃣ Busca el Siniestro #60
- Busca en la tabla el siniestro con ID 60
- Tipo: "Asalto"

### 3️⃣ Abre el Detalle del Siniestro
- En la columna "Acciones", busca el ícono del **ojo** 👁️
- Haz click en el ojo
- Se abrirá una vista con todos los detalles del siniestro

### 4️⃣ Click en "Generar Boletín"
- En la parte superior o inferior de la vista de detalles
- Debería haber un botón que diga **"Generar Boletín"**
- Haz click ahí

### 5️⃣ Se Abre un Modal (Ventana Emergente)
Este modal tiene:
- ✅ Un título: "Generar Boletín" o "Editar Boletín"
- ✅ Un campo de texto para "Descripción"
- ✅ Una zona para subir foto con texto: "Haz clic para seleccionar una imagen"
- ✅ Botones al final: "Cancelar", "Guardar Información", "Generar Boletín"

### 6️⃣ Subir la Imagen
- Click en la zona de "Haz clic para seleccionar una imagen"
- Se abre el selector de archivos del sistema
- Selecciona tu imagen (222.jpg)
- Click en "Abrir"
- **Deberías ver una VISTA PREVIA de la imagen inmediatamente**

### 7️⃣ Click en "Subir Foto"
- Debería aparecer un botón azul que dice **"Subir Foto"**
- Haz click ahí
- Deberías ver:
  - Un spinner que dice "Subiendo..."
  - Luego un mensaje de éxito: "✅ Foto subida correctamente"
  - La imagen se mantiene visible

## ❓ ¿Dónde Estás Ahora?

Por la captura de pantalla, parece que estás en:
- ❌ Una página de FORMULARIO de siniestro (crear/editar)
- ❌ NO estás en el MODAL de generación de boletín

## 🎯 ¿Cómo Llegar al Lugar Correcto?

1. **Opción A: Desde la Lista de Siniestros**
   ```
   Inicio → Siniestros (sidebar) → Ver lista → Click en 👁️ del siniestro #60
   ```

2. **Opción B: Directo por URL**
   ```
   http://localhost:3001/siniestros
   ```
   Luego busca el siniestro #60 y click en el ojo 👁️

## 📸 ¿Cómo Debería Verse?

El modal de boletín debería verse así:
```
┌─────────────────────────────────────────┐
│ Generar Boletín                      [X]│
│ Siniestro #60 - Asalto                  │
├─────────────────────────────────────────┤
│                                          │
│ Descripción del Boletín *               │
│ ┌────────────────────────────────────┐  │
│ │                                    │  │
│ │  (área de texto)                   │  │
│ │                                    │  │
│ └────────────────────────────────────┘  │
│                                          │
│ Foto del Siniestro (Opcional)           │
│ ┌────────────────────────────────────┐  │
│ │      📁 Haz clic para              │  │
│ │      seleccionar una imagen        │  │
│ │      PNG, JPG - Máximo 10MB        │  │
│ └────────────────────────────────────┘  │
│                                          │
│        [Cancelar]  [Guardar]  [Generar] │
└─────────────────────────────────────────┘
```

## 🚨 Si NO Ves Ese Modal

Entonces el problema NO es la subida de imágenes, sino que **no estás llegando al modal correcto**.

Por favor:
1. Captura de pantalla de la página completa de Siniestros
2. Captura cuando haces click en el ojo 👁️ de un siniestro
3. Captura del modal que se abre (si se abre)

---

**¿Puedes confirmar en qué página estás exactamente?**
