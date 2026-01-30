# Protección de Rutas - Documentación

## 📋 Resumen

Se ha implementado protección de autenticación en todas las páginas principales del sistema para garantizar que solo usuarios autenticados puedan acceder al contenido.

## 🔒 Páginas Protegidas

### ✅ Páginas con Protección Implementada

| Ruta | Método de Protección | Estado |
|------|---------------------|--------|
| `/inicio` | `useAuth` hook | ✅ Protegida |
| `/siniestros` | `useAuth` hook | ✅ Protegida |
| `/dashboard` | `useAuth` hook | ✅ Protegida |
| `/sucursales` | `ProtectedRoute` component | ✅ Protegida |
| `/usuarios` | `ProtectedRoute` component | ✅ Protegida |
| `/powerbi` | `useAuth` hook | ✅ Protegida |

### 🌐 Páginas Públicas

| Ruta | Descripción | Acceso |
|------|-------------|--------|
| `/` | Página de bienvenida | 🌍 Público |
| `/login` | Página de inicio de sesión | 🌍 Público |

## 🛡️ Implementación

### Método 1: Hook `useAuth`

Este es el método principal usado en la mayoría de las páginas.

```typescript
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../contexts/AuthContext';

export default function ProtectedPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  // Protección de ruta: verificar autenticación
  useEffect(() => {
    if (!authLoading && !user) {
      console.log('⚠️ Usuario no autenticado, redirigiendo al login...');
      router.push('/login');
    }
  }, [user, authLoading, router]);

  // Mostrar pantalla de carga mientras se verifica la autenticación
  if (authLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center min-h-96">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Verificando autenticación...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  // Si no hay usuario, no mostrar nada (se está redirigiendo)
  if (!user) {
    return null;
  }

  return (
    // ... contenido de la página
  );
}
```

### Método 2: Componente `ProtectedRoute`

Usado en algunas páginas como `sucursales` y `usuarios`.

```typescript
'use client';

import ProtectedRoute from '../../components/ProtectedRoute';
import DashboardLayout from '../../components/DashboardLayout';

export default function ProtectedPage() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        {/* Contenido de la página */}
      </DashboardLayout>
    </ProtectedRoute>
  );
}
```

## 🔄 Flujo de Autenticación

```
Usuario accede a página protegida
        ↓
¿Cargando autenticación?
        ├─ SÍ → Mostrar spinner "Verificando autenticación..."
        └─ NO → Continuar
                ↓
        ¿Usuario autenticado?
                ├─ SÍ → Mostrar contenido de la página
                └─ NO → Redirigir a /login
```

## 📱 Experiencia de Usuario

1. **Usuario no autenticado intenta acceder a página protegida:**
   - Ve brevemente un spinner de carga
   - Es redirigido automáticamente a `/login`
   - Mensaje en consola: "⚠️ Usuario no autenticado, redirigiendo al login..."

2. **Usuario autenticado accede a página protegida:**
   - Ve un spinner breve mientras se verifica el token
   - La página se carga normalmente
   - Puede navegar sin interrupciones

3. **Usuario en página protegida cuya sesión expira:**
   - El próximo request API fallará con 401
   - Será redirigido al login automáticamente

## 🎯 Ventajas de la Implementación

### ✅ Seguridad
- Todas las páginas sensibles están protegidas
- Verificación de token en cada carga de página
- Redirección automática si no hay autenticación

### ✅ Experiencia de Usuario
- Feedback visual durante verificación (spinner)
- No se muestra contenido no autorizado
- Redirección transparente y rápida

### ✅ Consistencia
- Mismo patrón en todas las páginas protegidas
- Reutilización del hook `useAuth`
- Código mantenible y predecible

### ✅ Performance
- Verificación rápida usando contexto de React
- No hace requests innecesarios al backend
- Cache del estado de autenticación

## 🔧 Mantenimiento

### Agregar protección a una nueva página:

1. Importar el hook `useAuth`:
   ```typescript
   import { useAuth } from '../../contexts/AuthContext';
   ```

2. Implementar la lógica de protección (copiar el patrón de `/inicio`)

3. Agregar la página a esta documentación

### Verificar protección:

1. Cerrar sesión o limpiar localStorage
2. Intentar acceder directamente a la URL protegida
3. Verificar que redirige a `/login`

## 📝 Notas Técnicas

- El contexto `AuthContext` mantiene el estado global de autenticación
- El hook `useAuth` proporciona: `{ user, loading, logout, checkAuth }`
- La verificación se hace en `useEffect` para evitar renders innecesarios
- El estado `loading` previene flickering visual

## 🚀 Próximos Pasos

- ✅ Todas las páginas principales protegidas
- ⏳ Implementar refresh token automático
- ⏳ Agregar manejo de roles y permisos por página
- ⏳ Implementar timeout de sesión por inactividad

---

**Fecha de implementación:** 27 de enero de 2026  
**Última actualización:** 27 de enero de 2026
