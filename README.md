# 🔒 Sistema de Gestión de Siniestros

Sistema web para la gestión integral de siniestros de seguridad, desarrollado con FastAPI y Next.js.

## 📋 Características Principales

- ✅ Gestión completa de siniestros (CRUD)
- ✅ Sistema de autenticación JWT
- ✅ Generación automática de boletines
- ✅ Filtros avanzados (tipo, fecha, zona, sucursal)
- ✅ Gestión de pérdidas e implicados
- ✅ Integración con Google Drive
- ✅ Bitácora de cambios
- ✅ Exportación de datos

## 🚀 Inicio Rápido

### Requisitos Previos

- Python 3.11+
- Node.js 18+
- SQL Server
- Git

### Instalación

1. **Clonar el repositorio**
   ```bash
   git clone https://github.com/Loth-Lorien/siniestrosLocal.git
   cd siniestrosLocal
   ```

2. **Configurar Backend (FastAPI)**
   ```bash
   # Crear entorno virtual
   python -m venv .venv
   .venv\Scripts\Activate.ps1

   # Instalar dependencias
   pip install -r requirements.txt

   # Configurar .env
   # Copiar .env.example y configurar las variables
   ```

3. **Configurar Frontend (Next.js)**
   ```bash
   cd front
   npm install
   ```

4. **Iniciar Servicios**
   ```powershell
   # Opción 1: Script automático
   .\reiniciar_servicios.ps1

   # Opción 2: Manual
   # Terminal 1 - Backend
   uvicorn main:app --reload --port 8000

   # Terminal 2 - Frontend
   cd front
   npm run dev
   ```

5. **Acceder a la aplicación**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:8000
   - Documentación API: http://localhost:8000/docs

## 📁 Estructura del Proyecto

```
SiniestrosAPI/
├── app/                    # Backend FastAPI
│   ├── routers/           # Endpoints API
│   ├── schemas/           # Modelos Pydantic
│   ├── services/          # Lógica de negocio
│   └── models*.py         # Modelos SQLAlchemy
├── front/                 # Frontend Next.js
│   └── src/
│       ├── app/          # Páginas
│       ├── components/   # Componentes React
│       └── contexts/     # Contextos globales
├── documentacion/         # 📚 Documentación del proyecto
├── Boletin/              # Plantillas de boletines
└── main.py               # Punto de entrada FastAPI
```

## 📚 Documentación

Toda la documentación del proyecto está organizada en la carpeta `documentacion/`:

- **[📖 Índice de Documentación](./documentacion/INDEX.md)** - Guía completa de la documentación
- **[📘 Documentación Principal](./documentacion/README.md)** - Guía detallada del proyecto
- **[📅 Filtro de Fechas](./documentacion/FILTRO_FECHAS_README.md)** - Feature de filtros
- **[🏭 Producción](./documentacion/LIMPIEZA_PRODUCCION.md)** - Preparación para producción

## 🔧 Tecnologías

### Backend
- FastAPI 0.110+
- SQLAlchemy 2.0+
- PyJWT
- Pillow (procesamiento de imágenes)

### Frontend
- Next.js 14+
- React 18+
- TypeScript
- Tailwind CSS
- React Icons

### Base de Datos
- SQL Server

## 🔐 Autenticación

El sistema utiliza JWT (JSON Web Tokens) para la autenticación:

1. Login con usuario y contraseña
2. Recepción de access_token y refresh_token
3. Tokens en localStorage con caducidad automática
4. Refresh automático de tokens

## 📊 Funcionalidades Principales

### Gestión de Siniestros
- Crear, editar, eliminar siniestros
- Filtros avanzados (fecha, tipo, zona, estado)
- Adjuntar pérdidas e implicados
- Marcar como frustrado/consumado
- Enlaces a Google Drive

### Boletines
- Generación automática de boletines en formato PNG
- Plantillas por tipo de siniestro
- Carga de fotos
- Descripción personalizada

### Bitácora
- Registro automático de cambios
- Historial completo de modificaciones
- Información de usuario y timestamp

## 🛠️ Scripts Útiles

```powershell
# Reiniciar servicios
.\reiniciar_servicios.ps1

# Configurar firewall
.\configurar_firewall.ps1

# Analizar bases de datos
.\analizar_bds.ps1

# Tests
python -m pytest
```

## 📝 Variables de Entorno

Crear un archivo `.env` en la raíz con:

```env
DATABASE_URL=mssql+pyodbc://usuario:password@servidor/SCISP?driver=ODBC+Driver+17+for+SQL+Server
SECRET_KEY=tu_clave_secreta_jwt
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
```

## 🤝 Contribución

1. Fork el proyecto
2. Crea una rama (`git checkout -b feature/nueva-caracteristica`)
3. Commit tus cambios (`git commit -m 'Agregar nueva característica'`)
4. Push a la rama (`git push origin feature/nueva-caracteristica`)
5. Abre un Pull Request

## 📄 Licencia

Este proyecto es privado y confidencial.

## 👥 Equipo

Desarrollado para la gestión de siniestros de seguridad.

---

**Última actualización**: 27 de enero de 2026

Para más información, consulta la [documentación completa](./documentacion/INDEX.md).
