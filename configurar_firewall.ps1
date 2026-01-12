# Script de Configuración de Firewall
# Ejecuta este script como ADMINISTRADOR

Write-Host "🔥 Configurando Firewall de Windows para SiniestrosAPI..." -ForegroundColor Cyan
Write-Host ""

# Eliminar reglas existentes si las hay
Write-Host "🗑️  Limpiando reglas antiguas..." -ForegroundColor Yellow
Remove-NetFirewallRule -DisplayName "*SiniestrosAPI*" -ErrorAction SilentlyContinue

# Crear regla para el Backend (Puerto 8000)
Write-Host "✅ Creando regla para Backend (Puerto 8000)..." -ForegroundColor Green
New-NetFirewallRule `
    -DisplayName "FastAPI Backend - SiniestrosAPI" `
    -Description "Permite conexiones entrantes al backend de FastAPI" `
    -Direction Inbound `
    -LocalPort 8000 `
    -Protocol TCP `
    -Action Allow `
    -Profile Any `
    -Enabled True

# Crear regla para el Frontend (Puertos 3000-3002)
Write-Host "✅ Creando regla para Frontend (Puertos 3000-3002)..." -ForegroundColor Green
New-NetFirewallRule `
    -DisplayName "Next.js Frontend - SiniestrosAPI" `
    -Description "Permite conexiones entrantes al frontend de Next.js" `
    -Direction Inbound `
    -LocalPort 3000,3001,3002 `
    -Protocol TCP `
    -Action Allow `
    -Profile Any `
    -Enabled True

Write-Host ""
Write-Host "✅ ¡Firewall configurado correctamente!" -ForegroundColor Green
Write-Host ""
Write-Host "📋 Reglas creadas:" -ForegroundColor Cyan
Get-NetFirewallRule -DisplayName "*SiniestrosAPI*" | 
    Select-Object DisplayName, Enabled, Direction, Action | 
    Format-Table -AutoSize

Write-Host ""
Write-Host "🔍 Verifica que las reglas estén habilitadas" -ForegroundColor Yellow
Write-Host "💡 Si sigues teniendo problemas, verifica el firewall en:" -ForegroundColor Yellow
Write-Host "   Panel de Control - Sistema y Seguridad - Firewall de Windows" -ForegroundColor White
