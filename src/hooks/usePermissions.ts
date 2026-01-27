import { useAuth } from '../contexts/AuthContext';

export interface Permissions {
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canView: boolean;
  canManageUsers: boolean;
  canViewReports: boolean;
  canViewStatistics: boolean;
}

export const usePermissions = (): Permissions => {
  const { user } = useAuth();
  
  if (!user) {
    return {
      canCreate: false,
      canEdit: false,
      canDelete: false,
      canView: false,
      canManageUsers: false,
      canViewReports: false,
      canViewStatistics: false,
    };
  }

  const role = user.rol?.toLowerCase();

  switch (role) {
    // ID 1: Admin - Administrador DB (todos los permisos)
    case 'admin':
    case 'administrador':
    case 'administrador db':
      return {
        canCreate: true,
        canEdit: true,
        canDelete: true,
        canView: true,
        canManageUsers: true,
        canViewReports: true,
        canViewStatistics: true,
      };
    
    // ID 7: Admin CCTV (antes Coordinador SG)
    // ID 8: Supervisión CCTV (mismos permisos que Admin CCTV)
    case 'admin cctv':
    case 'supervisión cctv':
    case 'supervision cctv':
    case 'coordinador':
    case 'supervisor':
      return {
        canCreate: true,
        canEdit: true,
        canDelete: false,
        canView: true,
        canManageUsers: false,
        canViewReports: true,
        canViewStatistics: true,
      };
    
    // ID 3: Monitorista CCTV (antes Operador)
    case 'monitorista cctv':
    case 'monitorista':
    case 'operador':
      return {
        canCreate: true,
        canEdit: false,
        canDelete: false,
        canView: true,
        canManageUsers: false,
        canViewReports: true,
        canViewStatistics: false,
      };
    
    // ID 6: Gerencia (solo lectura completa)
    // ID 9: Invitado (solo lectura completa)
    case 'gerencia':
    case 'invitado':
      return {
        canCreate: false,
        canEdit: false,
        canDelete: false,
        canView: true,
        canManageUsers: false,
        canViewReports: true,
        canViewStatistics: true,
      };
    
    // ID 2: Coordinador de Zona (sin permisos aún)
    // ID 4: App (sin permisos aún)
    // ID 5: Jefe Cedis (sin permisos aún)
    case 'coordinador de zona':
    case 'app':
    case 'jefe cedis':
      return {
        canCreate: false,
        canEdit: false,
        canDelete: false,
        canView: true,
        canManageUsers: false,
        canViewReports: false,
        canViewStatistics: false,
      };
    
    default:
      // Rol desconocido, permisos mínimos
      return {
        canCreate: false,
        canEdit: false,
        canDelete: false,
        canView: true,
        canManageUsers: false,
        canViewReports: false,
        canViewStatistics: false,
      };
  }
};
