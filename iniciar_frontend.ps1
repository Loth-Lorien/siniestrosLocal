# Script para iniciar el Frontend Next.js
Write-Host "Iniciando Frontend Next.js..." -ForegroundColor Cyan
Write-Host "Directorio: front" -ForegroundColor Yellow
Write-Host "URL: http://localhost:3000" -ForegroundColor Green
Write-Host ""

# Cambiar al directorio del frontend
Set-Location "C:\Users\MERZA\Desktop\SiniestrosAPI-copia_nicolas\SiniestrosAPI-copia_nicolas\front"

# Ejecutar servidor de desarrollo
npm run dev
