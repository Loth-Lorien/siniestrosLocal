# Script simple para obtener tu IP
$ip = (Get-NetIPAddress -AddressFamily IPv4 | Where-Object {$_.IPAddress -match '^(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[01])\.)'} | Select-Object -First 1).IPAddress

if ($ip) {
    Write-Host "Tu IP es: $ip" -ForegroundColor Green
    Write-Host ""
    Write-Host "Actualiza el archivo front\.env.local con:" -ForegroundColor Yellow
    Write-Host "NEXT_PUBLIC_API_URL=http://$ip:8000" -ForegroundColor Cyan
    $ip | Out-File -FilePath "IP_SERVIDOR.txt" -Force
} else {
    Write-Host "No se pudo detectar IP automáticamente" -ForegroundColor Red
    Write-Host "Ejecuta manualmente: ipconfig" -ForegroundColor Yellow
}
