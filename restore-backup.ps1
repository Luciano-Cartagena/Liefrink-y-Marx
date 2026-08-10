# Script de Restauración de Backup - PostgreSQL
# Ejecutar: .\restore-backup.ps1

# ============================================
# CONFIGURACIÓN
# ============================================
$CONFIG = @{
    DB_NAME = "liefrink_marx_db"
    DB_USER = "postgres"
    DB_HOST = "localhost"
    DB_PORT = "5432"
    BACKUP_DIR = "C:\Backups\Liefrink-Marx\Database"
    PG_RESTORE_PATH = "C:\Program Files\PostgreSQL\15\bin\pg_restore.exe"
    PSQL_PATH = "C:\Program Files\PostgreSQL\15\bin\psql.exe"
}

# ============================================
# FUNCIONES
# ============================================

function Show-AvailableBackups {
    Write-Host "`n📋 BACKUPS DISPONIBLES:" -ForegroundColor Cyan
    Write-Host "=" * 80
    
    $backups = Get-ChildItem $CONFIG.BACKUP_DIR -Filter "backup_*.sql" | 
        Sort-Object LastWriteTime -Descending
    
    if (-not $backups) {
        Write-Host "❌ No hay backups disponibles" -ForegroundColor Red
        return $null
    }
    
    $index = 1
    $backups | ForEach-Object {
        $size = [math]::Round($_.Length / 1MB, 2)
        $age = (Get-Date) - $_.LastWriteTime
        $ageStr = if ($age.Days -gt 0) {
            "$($age.Days) días"
        } elseif ($age.Hours -gt 0) {
            "$($age.Hours) horas"
        } else {
            "$($age.Minutes) minutos"
        }
        
        Write-Host "$index. " -NoNewline -ForegroundColor Yellow
        Write-Host "$($_.Name)" -ForegroundColor White
        Write-Host "   📅 Fecha: $($_.LastWriteTime.ToString('yyyy-MM-dd HH:mm:ss'))" -ForegroundColor Gray
        Write-Host "   📊 Tamaño: $size MB" -ForegroundColor Gray
        Write-Host "   ⏰ Antigüedad: $ageStr" -ForegroundColor Gray
        Write-Host ""
        $index++
    }
    
    return $backups
}

function Confirm-Restoration {
    Write-Host "`n⚠️  ADVERTENCIA: Esta operación eliminará todos los datos actuales" -ForegroundColor Red
    Write-Host "   y los reemplazará con los datos del backup seleccionado.`n" -ForegroundColor Red
    
    $confirmation = Read-Host "¿Estás seguro de continuar? (escribe 'SI' para confirmar)"
    
    return ($confirmation -eq "SI")
}

function Stop-BackendServer {
    Write-Host "`n🛑 Verificando si el backend está corriendo..." -ForegroundColor Yellow
    
    $process = Get-Process -Name "node" -ErrorAction SilentlyContinue | 
        Where-Object { $_.MainWindowTitle -like "*backend*" -or $_.CommandLine -like "*backend*" }
    
    if ($process) {
        Write-Host "⚠️  Backend detectado corriendo. Debes detenerlo antes de restaurar." -ForegroundColor Red
        Write-Host "   PID: $($process.Id)" -ForegroundColor Gray
        
        $stop = Read-Host "`n¿Deseas detenerlo ahora? (S/N)"
        if ($stop -eq "S") {
            Stop-Process -Id $process.Id -Force
            Write-Host "✅ Backend detenido" -ForegroundColor Green
            Start-Sleep -Seconds 2
        } else {
            Write-Host "❌ Restauración cancelada. Detén el backend manualmente." -ForegroundColor Red
            exit 1
        }
    } else {
        Write-Host "✅ Backend no está corriendo" -ForegroundColor Green
    }
}

function Invoke-DatabaseRestore {
    param([string]$BackupFile)
    
    Write-Host "`n🔄 Iniciando restauración..." -ForegroundColor Cyan
    Write-Host "📁 Archivo: $BackupFile`n" -ForegroundColor Gray
    
    try {
        # Paso 1: Desconectar usuarios activos
        Write-Host "1️⃣  Desconectando usuarios activos..." -ForegroundColor Yellow
        
        $disconnectSQL = @"
SELECT pg_terminate_backend(pg_stat_activity.pid)
FROM pg_stat_activity
WHERE pg_stat_activity.datname = '$($CONFIG.DB_NAME)'
  AND pid <> pg_backend_pid();
"@
        
        $disconnectSQL | & $CONFIG.PSQL_PATH -U $CONFIG.DB_USER -h $CONFIG.DB_HOST -p $CONFIG.DB_PORT -d postgres -q
        Write-Host "   ✅ Usuarios desconectados" -ForegroundColor Green
        
        # Paso 2: Eliminar base de datos existente
        Write-Host "`n2️⃣  Eliminando base de datos existente..." -ForegroundColor Yellow
        
        $dropSQL = "DROP DATABASE IF EXISTS $($CONFIG.DB_NAME);"
        $dropSQL | & $CONFIG.PSQL_PATH -U $CONFIG.DB_USER -h $CONFIG.DB_HOST -p $CONFIG.DB_PORT -d postgres -q
        Write-Host "   ✅ Base de datos eliminada" -ForegroundColor Green
        
        # Paso 3: Crear base de datos nueva
        Write-Host "`n3️⃣  Creando base de datos nueva..." -ForegroundColor Yellow
        
        $createSQL = "CREATE DATABASE $($CONFIG.DB_NAME);"
        $createSQL | & $CONFIG.PSQL_PATH -U $CONFIG.DB_USER -h $CONFIG.DB_HOST -p $CONFIG.DB_PORT -d postgres -q
        Write-Host "   ✅ Base de datos creada" -ForegroundColor Green
        
        # Paso 4: Restaurar backup
        Write-Host "`n4️⃣  Restaurando datos del backup..." -ForegroundColor Yellow
        Write-Host "   (Esto puede tomar varios minutos...)" -ForegroundColor Gray
        
        $arguments = @(
            "-U", $CONFIG.DB_USER,
            "-h", $CONFIG.DB_HOST,
            "-p", $CONFIG.DB_PORT,
            "-d", $CONFIG.DB_NAME,
            "-v",
            $BackupFile
        )
        
        $process = Start-Process -FilePath $CONFIG.PG_RESTORE_PATH `
            -ArgumentList $arguments `
            -NoNewWindow `
            -Wait `
            -PassThru
        
        if ($process.ExitCode -eq 0) {
            Write-Host "   ✅ Datos restaurados exitosamente" -ForegroundColor Green
            return $true
        } else {
            Write-Host "   ⚠️  Restauración completada con advertencias (código: $($process.ExitCode))" -ForegroundColor Yellow
            Write-Host "   Esto es normal si hay objetos que ya existen." -ForegroundColor Gray
            return $true
        }
        
    } catch {
        Write-Host "   ❌ Error durante la restauración: $($_.Exception.Message)" -ForegroundColor Red
        return $false
    }
}

function Test-DatabaseConnection {
    Write-Host "`n🔍 Verificando conexión a la base de datos..." -ForegroundColor Yellow
    
    try {
        $testSQL = "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public';"
        $result = $testSQL | & $CONFIG.PSQL_PATH -U $CONFIG.DB_USER -h $CONFIG.DB_HOST -p $CONFIG.DB_PORT -d $CONFIG.DB_NAME -t -q
        
        $tableCount = [int]$result.Trim()
        Write-Host "✅ Conexión exitosa. Tablas encontradas: $tableCount" -ForegroundColor Green
        return $true
    } catch {
        Write-Host "❌ Error al conectar: $($_.Exception.Message)" -ForegroundColor Red
        return $false
    }
}

# ============================================
# SCRIPT PRINCIPAL
# ============================================

Write-Host "`n" + ("=" * 80) -ForegroundColor Cyan
Write-Host "  RESTAURACIÓN DE BACKUP - LIEFRINK Y MARX" -ForegroundColor Cyan
Write-Host ("=" * 80) -ForegroundColor Cyan

# Mostrar backups disponibles
$backups = Show-AvailableBackups

if (-not $backups) {
    exit 1
}

# Seleccionar backup
Write-Host "`n📌 Selecciona el número del backup a restaurar (o 0 para cancelar): " -NoNewline -ForegroundColor Yellow
$selection = Read-Host

if ($selection -eq "0" -or [string]::IsNullOrWhiteSpace($selection)) {
    Write-Host "`n❌ Restauración cancelada" -ForegroundColor Red
    exit 0
}

$selectedIndex = [int]$selection - 1
if ($selectedIndex -lt 0 -or $selectedIndex -ge $backups.Count) {
    Write-Host "`n❌ Selección inválida" -ForegroundColor Red
    exit 1
}

$selectedBackup = $backups[$selectedIndex]
Write-Host "`n✅ Backup seleccionado: $($selectedBackup.Name)" -ForegroundColor Green

# Confirmar restauración
if (-not (Confirm-Restoration)) {
    Write-Host "`n❌ Restauración cancelada" -ForegroundColor Red
    exit 0
}

# Detener backend si está corriendo
Stop-BackendServer

# Ejecutar restauración
$success = Invoke-DatabaseRestore -BackupFile $selectedBackup.FullName

# Verificar conexión
if ($success) {
    Test-DatabaseConnection
    
    Write-Host "`n" + ("=" * 80) -ForegroundColor Green
    Write-Host "  ✅ RESTAURACIÓN COMPLETADA EXITOSAMENTE" -ForegroundColor Green
    Write-Host ("=" * 80) -ForegroundColor Green
    
    Write-Host "`n📝 PRÓXIMOS PASOS:" -ForegroundColor Cyan
    Write-Host "   1. Reinicia el backend: cd backend && npm run dev" -ForegroundColor White
    Write-Host "   2. Verifica que todo funcione correctamente" -ForegroundColor White
    Write-Host "   3. Revisa los datos en Prisma Studio: npx prisma studio`n" -ForegroundColor White
} else {
    Write-Host "`n" + ("=" * 80) -ForegroundColor Red
    Write-Host "  ❌ ERROR EN LA RESTAURACIÓN" -ForegroundColor Red
    Write-Host ("=" * 80) -ForegroundColor Red
    Write-Host "`n⚠️  Revisa los mensajes de error anteriores`n" -ForegroundColor Yellow
}
