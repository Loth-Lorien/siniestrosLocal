# Script para listar bases de datos en MySQL
# Ejecutar: .\listar_databases.ps1

Write-Host "=== BASES DE DATOS EN MYSQL ===" -ForegroundColor Cyan
Write-Host ""

# Ruta de MySQL
$mysqlPath = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"

# Verificar si existe MySQL
if (Test-Path $mysqlPath) {
    Write-Host "MySQL encontrado en: $mysqlPath" -ForegroundColor Green
    Write-Host ""
    
    # Ejecutar query para listar bases de datos
    $query = "SHOW DATABASES;"
    
    # Pedir contraseña
    Write-Host "Introduce la contraseña de MySQL root:" -ForegroundColor Yellow
    $password = Read-Host -AsSecureString
    $plainPassword = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($password))
    
    # Ejecutar MySQL
    & $mysqlPath -u root "-p$plainPassword" -e $query
    
} else {
    Write-Host "MySQL no encontrado en la ruta por defecto." -ForegroundColor Red
    Write-Host "Buscando rutas alternativas..." -ForegroundColor Yellow
    
    # Buscar en otras ubicaciones comunes
    $alternativePaths = @(
        "C:\Program Files (x86)\MySQL\MySQL Server 8.0\bin\mysql.exe",
        "C:\xampp\mysql\bin\mysql.exe",
        "C:\wamp64\bin\mysql\mysql8.0.27\bin\mysql.exe"
    )
    
    foreach ($path in $alternativePaths) {
        if (Test-Path $path) {
            Write-Host "MySQL encontrado en: $path" -ForegroundColor Green
            $mysqlPath = $path
            break
        }
    }
    
    if (Test-Path $mysqlPath) {
        Write-Host ""
        Write-Host "Introduce la contraseña de MySQL root:" -ForegroundColor Yellow
        $password = Read-Host -AsSecureString
        $plainPassword = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($password))
        
        & $mysqlPath -u root "-p$plainPassword" -e $query
    } else {
        Write-Host "No se pudo encontrar MySQL. Por favor verifica la instalación." -ForegroundColor Red
    }
}

Write-Host ""
Write-Host "=== FIN ===" -ForegroundColor Cyan
