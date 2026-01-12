# 🔐 Sistema de Permisos y Roles

**Fecha:** 8 de enero de 2026  
**Estado:** Documentación Completa

---

## 📊 Niveles de Usuario (Base de Datos)

### Tabla: `nivelusuarios`
```sql
CREATE TABLE nivelusuarios (
  IdNivelUsuario INT PRIMARY KEY,
  NivelUsuario VARCHAR(20) NOT NULL
);
```

### Niveles Actuales:
| ID | Nombre | Color Frontend |
|----|--------|----------------|
| 1  | Administrador Db | 🟣 Morado |
| 2  | Coordinador Sg | 🔵 Azul |
| 3  | Operador | 🟢 Verde |

---

## 🎯 Roles del Sistema (Backend)

### Constantes Definidas:
**Archivo:** `main.py` - Líneas 498-500

```python
ROLE_ADMIN = "ADMIN"
ROLE_COORD = "COORD"
ROLE_OPER = "OPER"
```

### Función de Mapeo:
**Archivo:** `main.py` - Líneas 540-548

```python
def get_role(user: Usuario) -> str:
    # Primero por Id, luego por texto descriptivo
    lvl = getattr(user.nivel, "IdNivelUsuario", None)
    name = (getattr(user.nivel, "NivelUsuario", "") or "").lower()
    
    if lvl == 1 or "admin" in name:
        return ROLE_ADMIN
    if lvl == 2 or "coordin" in name:
        return ROLE_COORD
    return ROLE_OPER
```

### Mapeo de Niveles → Roles:

```
┌─────────────────────────────────────────────────────────┐
│  Nivel DB           →    Rol Backend    →    Código     │
├─────────────────────────────────────────────────────────┤
│  IdNivelUsuario: 1  →    ROLE_ADMIN     →    "ADMIN"    │
│  Administrador Db   →                                    │
├─────────────────────────────────────────────────────────┤
│  IdNivelUsuario: 2  →    ROLE_COORD     →    "COORD"    │
│  Coordinador Sg     →                                    │
├─────────────────────────────────────────────────────────┤
│  IdNivelUsuario: 3  →    ROLE_OPER      →    "OPER"     │
│  Operador           →                                    │
└─────────────────────────────────────────────────────────┘
```

---

## 🔒 Sistema de Verificación de Permisos

### Función Principal:
**Archivo:** `main.py` - Líneas 551-554

```python
def require_role(user: Usuario, allowed: List[str]):
    role = get_role(user)
    if role not in allowed:
        raise HTTPException(status_code=403, detail="No tiene permisos para esta acción")
```

### Uso en Endpoints:
```python
# Ejemplo: Solo Admin y Coordinador pueden eliminar siniestros
@app.delete("/siniestros/{id}")
def eliminar_siniestro(id: int, user: Usuario = Depends(get_current_user)):
    require_role(user, [ROLE_ADMIN, ROLE_COORD])
    # ... lógica de eliminación
```

---

## 📋 Matriz de Permisos por Endpoint

### 🟢 Todos los Roles (Admin + Coordinador + Operador)

| Endpoint | Método | Descripción | Permisos |
|----------|--------|-------------|----------|
| `/siniestros` | POST | Crear siniestro | ✅ Admin, ✅ Coord, ✅ Oper |
| `/siniestros` | GET | Listar siniestros | ✅ Admin, ✅ Coord, ✅ Oper |
| `/siniestros/{id}` | GET | Ver detalle siniestro | ✅ Admin, ✅ Coord, ✅ Oper |
| `/boletin/generar` | POST | Generar boletín | ✅ Admin, ✅ Coord, ✅ Oper |

**Líneas de código:**
- Crear siniestro: `main.py:1349` → `require_role(user, [ROLE_ADMIN, ROLE_COORD, ROLE_OPER])`
- Listar siniestros: `main.py:1922` → `require_role(user, [ROLE_ADMIN, ROLE_COORD, ROLE_OPER])`
- Generar boletín: `main.py:3098` → `require_role(user, [ROLE_ADMIN, ROLE_COORD, ROLE_OPER])`

---

### 🔵 Admin + Coordinador

| Endpoint | Método | Descripción | Permisos |
|----------|--------|-------------|----------|
| `/siniestros/{id}` | DELETE | Eliminar siniestro | ✅ Admin, ✅ Coord, ❌ Oper |
| `/siniestrosdetalles` | POST | Agregar detalle | ✅ Admin, ✅ Coord, ❌ Oper |
| `/implicados` | POST | Agregar implicado | ✅ Admin, ✅ Coord, ❌ Oper |
| `/siniestrosdetalles/{id}` | DELETE | Eliminar detalle | ✅ Admin, ✅ Coord, ❌ Oper |
| `/implicados/{id}` | DELETE | Eliminar implicado | ✅ Admin, ✅ Coord, ❌ Oper |

**Líneas de código:**
- Eliminar siniestro: `main.py:1768` → `require_role(user, [ROLE_ADMIN, ROLE_COORD])`
- Agregar detalle: `main.py:1807` → `require_role(user, [ROLE_ADMIN, ROLE_COORD])`
- Agregar implicado: `main.py:1837` → `require_role(user, [ROLE_ADMIN, ROLE_COORD])`
- Eliminar detalle: `main.py:1871` → `require_role(user, [ROLE_ADMIN, ROLE_COORD])`
- Eliminar implicado: `main.py:1894` → `require_role(user, [ROLE_ADMIN, ROLE_COORD])`

---

### 🟣 Solo Admin

| Endpoint | Método | Descripción | Permisos |
|----------|--------|-------------|----------|
| `/siniestros/{id}` | PUT | Editar siniestro | ✅ Admin (puede editar todo), 🔵 Coord (limitado), 🟢 Oper (limitado) |

**Lógica especial en edición:**
```python
# main.py:1489
if role == ROLE_ADMIN:
    pass  # Admin puede editar cualquier campo
# Los demás tienen restricciones en algunos campos
```

---

## 🔐 Autenticación

### Función de Autenticación:
**Archivo:** `main.py` - Líneas 522-536

```python
def get_current_user(credentials: HTTPBasicCredentials = Depends(security), 
                     db: Session = Depends(get_db)) -> Usuario:
    username = credentials.username
    password = credentials.password
    
    # 1. Buscar usuario en la base de datos
    try:
        user = db.execute(select(Usuario).where(Usuario.NombreUsuario == username)).scalar_one()
    except NoResultFound:
        raise HTTPException(status_code=401, detail="Credenciales inválidas")

    # 2. Verificar que el usuario esté activo
    if user.Estatus != 1:
        raise HTTPException(status_code=401, detail="Usuario inactivo")

    # 3. Verificar contraseña
    if not Matches_Contraseña(password, user.Contrasena):
        raise HTTPException(status_code=401, detail="Credenciales inválidas")

    return user
```

### Tipo de Autenticación:
- **HTTP Basic Authentication**
- Credenciales enviadas en cada request
- Header: `Authorization: Basic <base64(username:password)>`

### Verificación de Contraseñas:
```python
def Matches_Contraseña(plain: str, stored: str) -> bool:
    if stored.startswith("$2") and bcrypt is not None:
        # Contraseñas hasheadas con bcrypt
        return bcrypt.checkpw(plain.encode("utf-8"), stored.encode("utf-8"))
    else:
        # Contraseñas en texto plano (¡NO RECOMENDADO!)
        return plain == stored
```

---

## 📊 Resumen de Capacidades por Rol

### 🟣 Administrador (ADMIN)
**Puede hacer TODO:**
- ✅ Ver, crear, editar y eliminar siniestros (sin restricciones)
- ✅ Agregar y eliminar detalles e implicados
- ✅ Generar boletines
- ✅ Gestionar usuarios
- ✅ Ver todas las sucursales
- ✅ Acceso completo a reportes y estadísticas

**Usuarios con este rol:**
- IdNivelUsuario = 1
- NivelUsuario = "Administrador Db"

---

### 🔵 Coordinador (COORD)
**Puede hacer CASI TODO:**
- ✅ Ver, crear y listar siniestros
- ✅ Editar siniestros (con algunas restricciones)
- ✅ Eliminar siniestros
- ✅ Agregar y eliminar detalles e implicados
- ✅ Generar boletines
- ✅ Ver sucursales
- ✅ Acceso a reportes y estadísticas

**Restricciones:**
- ⚠️ Algunas ediciones limitadas vs Admin
- ❌ No puede gestionar usuarios

**Usuarios con este rol:**
- IdNivelUsuario = 2
- NivelUsuario = "Coordinador Sg"

---

### 🟢 Operador (OPER)
**Puede hacer OPERACIONES BÁSICAS:**
- ✅ Ver y listar siniestros
- ✅ Crear siniestros
- ✅ Editar siniestros (limitado)
- ✅ Generar boletines
- ✅ Ver sucursales

**Restricciones:**
- ❌ No puede eliminar siniestros
- ❌ No puede agregar detalles
- ❌ No puede agregar implicados
- ❌ No puede eliminar detalles o implicados
- ❌ Ediciones más limitadas que Coordinador
- ❌ No puede gestionar usuarios

**Usuarios con este rol:**
- IdNivelUsuario = 3
- NivelUsuario = "Operador"

---

## 🛠️ Implementación Técnica

### 1. Modelo de Usuario (SQLAlchemy)
```python
class Usuario(Base):
    __tablename__ = "usuarios"
    IdUsuarios: Mapped[int] = mapped_column(Integer, primary_key=True)
    NombreUsuario: Mapped[str] = mapped_column(String(45))
    Contrasena: Mapped[str] = mapped_column("Contraseña", String(25))
    NivelUsuarioId: Mapped[int] = mapped_column("NivelUsuario", Integer, 
                                                  ForeignKey("nivelusuarios.IdNivelUsuario"))
    Estatus: Mapped[int] = mapped_column("Estatus", Integer)
    
    # Relación con NivelUsuario (lazy="joined" hace JOIN automático)
    nivel: Mapped[NivelUsuario] = relationship(lazy="joined")
```

### 2. Flujo de Verificación
```
1. Request con credenciales
   ↓
2. get_current_user(credentials)
   ├─ Buscar usuario en DB
   ├─ Verificar estado activo
   └─ Verificar contraseña
   ↓
3. get_role(user)
   ├─ Leer user.nivel.IdNivelUsuario
   └─ Mapear a ROLE_ADMIN / ROLE_COORD / ROLE_OPER
   ↓
4. require_role(user, [allowed_roles])
   ├─ Si role in allowed_roles → OK ✅
   └─ Si role not in allowed_roles → 403 ❌
   ↓
5. Ejecutar lógica del endpoint
```

### 3. Ejemplo Completo
```python
@app.delete("/siniestros/{id}")
def eliminar_siniestro(
    id: int, 
    db: Session = Depends(get_db), 
    user: Usuario = Depends(get_current_user)  # ← 1. Autenticación
):
    require_role(user, [ROLE_ADMIN, ROLE_COORD])  # ← 2. Autorización
    
    # 3. Lógica del endpoint (solo si pasó autenticación y autorización)
    siniestro = db.execute(select(Siniestro).where(Siniestro.IdSiniestro == id)).scalar_one_or_none()
    if not siniestro:
        raise HTTPException(404, detail="Siniestro no encontrado")
    
    db.delete(siniestro)
    db.commit()
    
    return {"message": "Siniestro eliminado"}
```

---

## 🚨 Códigos de Error

| Código | Descripción | Causa |
|--------|-------------|-------|
| **401** | Unauthorized | Credenciales incorrectas o usuario inactivo |
| **403** | Forbidden | Usuario autenticado pero sin permisos para la acción |
| **404** | Not Found | Recurso no existe |

---

## 🔄 Frontend: Gestión de Permisos

### Almacenamiento de Credenciales:
```typescript
// localStorage
{
  "auth_credentials": {
    "username": "admin",
    "password": "admin123"
  },
  "user_data": {
    "IdUsuarios": 1,
    "NombreUsuario": "admin",
    "NivelUsuarioId": 1,
    "NivelUsuarioNombre": "Administrador Db"
  }
}
```

### Envío de Credenciales:
```typescript
const headers = {
  'Authorization': `Basic ${btoa(`${username}:${password}`)}`,
  'Content-Type': 'application/json'
};

const response = await fetch(`${API_URL}/siniestros`, { headers });
```

### Redirección si No Autorizado:
```typescript
if (response.status === 401) {
  localStorage.removeItem('auth_credentials');
  localStorage.removeItem('user_data');
  router.push('/login');
}
```

---

## 📝 Mejoras Sugeridas

### 🔒 Seguridad:
1. **Hashear todas las contraseñas con bcrypt** (actualmente hay texto plano)
2. **Implementar tokens JWT** en lugar de Basic Auth en cada request
3. **Agregar rate limiting** para prevenir ataques de fuerza bruta
4. **Implementar refresh tokens** para sesiones largas
5. **HTTPS obligatorio** en producción

### 🎯 Funcionalidad:
1. **Crear tabla de permisos granulares** en lugar de roles fijos
2. **Agregar auditoría** (quién hizo qué y cuándo)
3. **Permisos por sucursal** (usuarios ven solo su sucursal)
4. **Roles personalizados** definidos por admins
5. **Múltiples roles por usuario**

### 🖥️ Frontend:
1. **Mostrar/ocultar botones** según rol del usuario
2. **Página de gestión de usuarios** (crear, editar, desactivar)
3. **Página de gestión de roles** y permisos
4. **Indicador visual del rol actual** en navbar
5. **Mensaje claro cuando faltan permisos**

---

## 🧪 Cómo Probar Permisos

### 1. Crear Usuarios de Prueba:
```sql
-- Admin
INSERT INTO usuarios (IdUsuarios, NombreUsuario, Contraseña, NivelUsuario, Estatus) 
VALUES (1, 'admin', 'admin123', 1, 1);

-- Coordinador
INSERT INTO usuarios (IdUsuarios, NombreUsuario, Contraseña, NivelUsuario, Estatus) 
VALUES (2, 'coord1', 'coord123', 2, 1);

-- Operador
INSERT INTO usuarios (IdUsuarios, NombreUsuario, Contraseña, NivelUsuario, Estatus) 
VALUES (3, 'oper1', 'oper123', 3, 1);
```

### 2. Probar Endpoints:
```bash
# Como Admin (puede eliminar)
curl -X DELETE http://localhost:8000/siniestros/1 \
  -u admin:admin123

# Como Operador (debería dar 403)
curl -X DELETE http://localhost:8000/siniestros/1 \
  -u oper1:oper123
```

### 3. Verificar Respuestas:
- **200/204**: Operación exitosa ✅
- **401**: Credenciales inválidas o usuario inactivo 🔐
- **403**: Sin permisos para esta acción ⛔
- **404**: Recurso no encontrado 🔍

---

## 📚 Archivos Relacionados

### Backend:
- `main.py` (líneas 495-560): Definición de roles y funciones de permisos
- `main.py` (líneas 522-536): Autenticación de usuarios
- `main.py` (todo el archivo): Endpoints con `require_role()`

### Frontend:
- `front/src/app/login/page.tsx`: Página de login
- `front/src/app/usuarios/page.tsx`: Gestión de usuarios
- `front/src/contexts/ToastContext.tsx`: Manejo de errores
- `front/src/config/api.ts`: Configuración de API

### Base de Datos:
- `Dump20251230.sql`: Schema completo
- Tablas: `usuarios`, `nivelusuarios`

---

## 🎉 Resumen

El sistema actual tiene **3 niveles de usuario** bien definidos:
- 🟣 **Administrador** (acceso total)
- 🔵 **Coordinador** (casi todo, excepto gestión de usuarios)
- 🟢 **Operador** (operaciones básicas, sin eliminaciones)

La verificación de permisos funciona mediante:
1. **Autenticación** con HTTP Basic Auth
2. **Mapeo** de nivel DB → rol del sistema
3. **Verificación** de rol permitido en cada endpoint

El sistema es **funcional y seguro** para uso interno, pero se recomienda implementar las mejoras de seguridad para producción.

---

**Documentación generada:** 8 de enero de 2026  
**Última actualización:** Sistema con nombres de niveles desde backend
