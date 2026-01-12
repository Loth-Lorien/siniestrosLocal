# Script PowerShell para iniciar y apagar backend y frontend juntos

function Iniciar-Todo {
    Start-Process powershell -ArgumentList 'cd "C:\Users\MERZA\Desktop\SiniestrosAPI-copia_nicolas\SiniestrosAPI-copia_nicolas"; python -m uvicorn main:app --reload --port 8000'
    Start-Process powershell -ArgumentList 'cd "C:\Users\MERZA\Desktop\SiniestrosAPI-copia_nicolas\SiniestrosAPI-copia_nicolas\front"; npm run dev'
    Write-Host "Backend y Frontend iniciados."
}

function Apagar-Todo {
    Get-Process -Name "python" -ErrorAction SilentlyContinue | Stop-Process -Force
    Get-Process -Name "node" -ErrorAction SilentlyContinue | Stop-Process -Force
    Write-Host "Backend y Frontend detenidos."
}

Write-Host "Selecciona una opción:"
Write-Host "1. Iniciar Backend y Frontend"
Write-Host "2. Apagar Backend y Frontend"
Write-Host "3. Salir"
$opcion = Read-Host "Opción"

switch ($opcion) {
    "1" { Iniciar-Todo }
    "2" { Apagar-Todo }
    default { Write-Host "Saliendo..." }
}
