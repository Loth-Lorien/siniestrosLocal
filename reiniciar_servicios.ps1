# Script para reiniciar Backend y Frontend automáticamente
Write-Host "🔄 Reiniciando servicios..." -ForegroundColor Cyan

# Detener procesos existentes
Write-Host "`n1️⃣ Deteniendo procesos existentes..." -ForegroundColor Yellow
Get-Process | Where-Object {$_.ProcessName -like "*python*" -or $_.ProcessName -like "*node*"} | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2

# Iniciar Backend
Write-Host "`n2️⃣ Iniciando Backend (FastAPI)..." -ForegroundColor Yellow
$backendPath = "C:\Users\MERZA\Desktop\SiniestrosAPI-copia_nicolas\SiniestrosAPI-copia_nicolas"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$backendPath'; python -m uvicorn main:app --reload --host 0.0.0.0 --port 8000"
Start-Sleep -Seconds 3

# Iniciar Frontend
Write-Host "`n3️⃣ Iniciando Frontend (Next.js)..." -ForegroundColor Yellow
$frontendPath = "C:\Users\MERZA\Desktop\SiniestrosAPI-copia_nicolas\SiniestrosAPI-copia_nicolas\front"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$frontendPath'; npm run dev"
Start-Sleep -Seconds 3

Write-Host "`n✅ Servicios iniciados!" -ForegroundColor Green
Write-Host "   Backend: http://localhost:8000" -ForegroundColor White
Write-Host "   Frontend: http://localhost:3000" -ForegroundColor White
Write-Host "`n⚠️  Espera 10-15 segundos para que los servicios estén completamente listos" -ForegroundColor Yellow
Write-Host "`n💡 Luego recarga la página con Ctrl+F5 para limpiar caché" -ForegroundColor Cyan
