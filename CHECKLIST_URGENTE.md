# 🔍 CHECKLIST DE DIAGNÓSTICO URGENTE

Por favor, sigue estos pasos EXACTAMENTE y cópiame la información:

## 1️⃣ Abre DevTools ANTES de intentar subir

1. Presiona `F12` en tu navegador
2. Ve a la pestaña **Console**
3. Limpia la console (click en el ícono 🚫 "Clear console")

## 2️⃣ Intenta Subir la Imagen

1. Click en "Generar Boletín"
2. Selecciona una imagen
3. Click en "Subir Foto"
4. Observa el "parpadeo"

## 3️⃣ Copia EXACTAMENTE lo que dice en Console

**Pregunta A:** ¿Hay algún mensaje con emojis como estos?
```
📤 Iniciando subida de foto...
📁 Archivo: ...
🆔 ID Siniestro: ...
```

**Responde:** SÍ / NO

**Pregunta B:** ¿Hay algún error en ROJO?

**Responde:** SÍ / NO

Si SÍ, copia el mensaje COMPLETO aquí:

## 4️⃣ Ve a la Pestaña Network

1. Click en la pestaña **Network** en DevTools
2. Filtra por "foto" en la barra de búsqueda
3. Intenta subir de nuevo

**Pregunta C:** ¿Aparece alguna petición llamada "foto/subir"?

**Responde:** SÍ / NO

Si SÍ:
- Click en esa petición
- Ve a la pestaña "Response"
- Copia lo que dice ahí

## 5️⃣ Verifica el Backend

**Pregunta D:** ¿La terminal del backend muestra el mensaje con "📤 SUBIDA DE FOTO"?

**Responde:** SÍ / NO

Si NO, el problema es que la petición ni siquiera está llegando al backend.

## 6️⃣ Test Simple

Abre una nueva pestaña y ve a:
```
http://localhost:8000/docs
```

**Pregunta E:** ¿Se abre la documentación de FastAPI?

**Responde:** SÍ / NO

Si NO, el backend no está corriendo correctamente.

---

**ESPERO TUS RESPUESTAS A LAS PREGUNTAS A, B, C, D, E**
