# Script para probar el sistema de bitácora
# Ejecutar: .\test_bitacora.ps1

$baseUrl = "http://localhost:8000"

Write-Host "=== PRUEBA DE SISTEMA DE BITÁCORA ===" -ForegroundColor Cyan
Write-Host ""

# 1. Login para obtener token
Write-Host "1. Realizando login..." -ForegroundColor Yellow
$loginResponse = Invoke-RestMethod -Uri "$baseUrl/auth/login" `
    -Method Post `
    -Headers @{
        "Authorization" = "Basic " + [Convert]::ToBase::FromUtf8String("admin:1234")
    }

$token = $loginResponse.access_token
$userId = $loginResponse.user.IdUsuarios
$userName = $loginResponse.user.NombreUsuario
$userRole = $loginResponse.user.NivelUsuarioNombre

Write-Host "✅ Login exitoso" -ForegroundColor Green
Write-Host "   Usuario: $userName (ID: $userId)" -ForegroundColor Gray
Write-Host "   Rol: $userRole" -ForegroundColor Gray
Write-Host ""

# 2. Verificar acceso a bitácora
if ($userRole -eq "Administrador Db") {
    Write-Host "2. Consultando bitácora (últimos 10 registros)..." -ForegroundColor Yellow
    
    try {
        $bitacoraResponse = Invoke-RestMethod -Uri "$baseUrl/bitacora/registros?limit=10" `
            -Method Get `
            -Headers @{
                "Authorization" = "Bearer $token"
            }
        
        Write-Host "✅ Bitácora consultada exitosamente" -ForegroundColor Green
        Write-Host "   Registros encontrados: $($bitacoraResponse.Count)" -ForegroundColor Gray
        Write-Host ""
        
        if ($bitacoraResponse.Count -gt 0) {
            Write-Host "📋 Últimos registros de bitácora:" -ForegroundColor Cyan
            foreach ($registro in $bitacoraResponse) {
                Write-Host "   [$($registro.FechaHora)] $($registro.NombreUsuario) - $($registro.NombreAccion) en $($registro.NombreModulo)" -ForegroundColor White
                Write-Host "      $($registro.Descripcion)" -ForegroundColor Gray
            }
        } else {
            Write-Host "ℹ️  No hay registros de bitácora todavía" -ForegroundColor Yellow
        }
        Write-Host ""
        
        # 3. Consultar actividad reciente
        Write-Host "3. Consultando actividad reciente (24 horas)..." -ForegroundColor Yellow
        $actividadResponse = Invoke-RestMethod -Uri "$baseUrl/bitacora/actividad-reciente?horas=24" `
            -Method Get `
            -Headers @{
                "Authorization" = "Bearer $token"
            }
        
        Write-Host "✅ Actividad reciente: $($actividadResponse.Count) registros" -ForegroundColor Green
        Write-Host ""
        
        # 4. Consultar resumen por usuario
        Write-Host "4. Consultando resumen de usuarios..." -ForegroundColor Yellow
        $resumenResponse = Invoke-RestMethod -Uri "$baseUrl/bitacora/resumen-usuarios" `
            -Method Get `
            -Headers @{
                "Authorization" = "Bearer $token"
            }
        
        Write-Host "✅ Resumen de usuarios obtenido" -ForegroundColor Green
        if ($resumenResponse.Count -gt 0) {
            Write-Host "📊 Resumen de actividad:" -ForegroundColor Cyan
            foreach ($resumen in $resumenResponse) {
                if ($resumen.TotalAcciones -gt 0) {
                    Write-Host "   $($resumen.NombreUsuario):" -ForegroundColor White
                    Write-Host "      Total acciones: $($resumen.TotalAcciones)" -ForegroundColor Gray
                    Write-Host "      Logins: $($resumen.TotalLogins) | Creaciones: $($resumen.TotalCreaciones) | Modificaciones: $($resumen.TotalModificaciones)" -ForegroundColor Gray
                }
            }
        }
        Write-Host ""
        
        # 5. Listar acciones disponibles
        Write-Host "5. Listando acciones disponibles..." -ForegroundColor Yellow
        $accionesResponse = Invoke-RestMethod -Uri "$baseUrl/bitacora/acciones" `
            -Method Get `
            -Headers @{
                "Authorization" = "Bearer $token"
            }
        
        Write-Host "✅ Acciones disponibles:" -ForegroundColor Green
        foreach ($accion in $accionesResponse) {
            Write-Host "   [$($accion.CodigoAccion)] $($accion.NombreAccion) - $($accion.Descripcion)" -ForegroundColor Gray
        }
        Write-Host ""
        
        # 6. Listar módulos disponibles
        Write-Host "6. Listando módulos disponibles..." -ForegroundColor Yellow
        $modulosResponse = Invoke-RestMethod -Uri "$baseUrl/bitacora/modulos" `
            -Method Get `
            -Headers @{
                "Authorization" = "Bearer $token"
            }
        
        Write-Host "✅ Módulos disponibles:" -ForegroundColor Green
        foreach ($modulo in $modulosResponse) {
            Write-Host "   [$($modulo.CodigoModulo)] $($modulo.NombreModulo) - $($modulo.Descripcion)" -ForegroundColor Gray
        }
        Write-Host ""
        
    } catch {
        Write-Host "❌ Error al consultar bitácora: $($_.Exception.Message)" -ForegroundColor Red
        Write-Host $_.Exception -ForegroundColor Red
    }
    
} else {
    Write-Host "⚠️  Usuario no es Administrador DB, no puede acceder a bitácora" -ForegroundColor Yellow
    Write-Host "   Para probar bitácora, usa un usuario con rol 'Administrador Db'" -ForegroundColor Gray
}

Write-Host ""
Write-Host "=== PRUEBA COMPLETADA ===" -ForegroundColor Cyan
