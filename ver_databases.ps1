# Script rápido para listar bases de datos
$mysqlPath = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"

Write-Host "=== BASES DE DATOS EN MYSQL ===" -ForegroundColor Cyan
Write-Host ""

& $mysqlPath -u root -p1234 -e "SHOW DATABASES;"

Write-Host ""
Write-Host "=== FIN ===" -ForegroundColor Cyan
