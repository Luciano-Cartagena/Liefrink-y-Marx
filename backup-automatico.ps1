# Script de Backup Automático - PostgreSQL
# Para usar con Tarea Programada de Windows

# ============================================
# CONFIGURACIÓN
# ============================================
$CONFIG = @{
    # Base de datos
    DB_NAME = "liefrink_marx_db"
    DB_USER = "postgres"
    DB_HOST = "localhost"
    DB_PORT = "5432"
    
    # Directorios
    BACKUP_DIR = "C:\Backups\Liefrink-Marx\Database"
    LOG_DIR = "C:\Backups\Liefrink-Marx\Logs"
    
    # Retención (días)
    RETENTION_DAYS = 30
    RETENTION_WEEKLY = 90   # Mantener 1 backup semanal por 90 días
    RETENTION_MONTHLY = 365 # Mantener 1 backup mensual por 1 año
    
    # PostgreSQL
    PG_DUMP_PATH = "C:\Program Files\PostgreSQL\15\bin\pg_dump.exe"
    
    # Email (opcional - configurar después)
    SEND_EMAIL = $false
    EMAIL_TO = "admin@liefrinkmarx.com"
    EMAIL_FROM = "backup@liefrinkmarx.com"
    SMTP_SERVER = "smtp.gmail.com"
    SMTP_PORT = 587
}

# ============================================
# FUNCIONES
# ============================================

function Write-Log {
    param([string]$Message, [string]$Level = "INFO")
    
    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    $logMessage = "[$timestamp] [$Level] $Message"
    
    # Escribir en consola
    switch ($Level) {
        "ERROR" { Write-Host $logMessage -ForegroundColor Red }
        "WARNING" { Write-Host $logMessage -ForegroundColor Yellow }
        "SUCCESS" { Write-Host $logMessage -ForegroundColor Green }
        default { Write-Host $logMessage }
    }
    
    # Escribir en archivo de log
    $logFile = Join-Path $CONFIG.LOG_DIR "backup_$(Get-Date -Format 'yyyyMM').log"
    Add-Content -Path $logFile -Value $logMessage
}

function Initialize-Directories {
    @($CONFIG.BACKUP_DIR, $CONFIG.LOG_DIR) | ForEach-Object {
        if (-not (Test-Path $_)) {
            New-Item -ItemType Directory -Path $_ -Force | Out-Null
            Write-Log "Directorio creado: $_" "SUCCESS"
        }
    }
}

function Get-BackupFileName {
    param([string]$Type = "daily")
    
    $timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
    $dayOfWeek = (Get-Date).DayOfWeek
    $dayOfMonth = (Get-Date).Day
    
    $prefix = switch ($Type) {
        "weekly" { "weekly_$dayOfWeek" }
        "monthly" { "monthly_$dayOfMonth" }
        default { "daily" }
    }
    
    return "backup_${prefix}_${timestamp}.sql"
}

function Invoke-DatabaseBackup {
    param([string]$BackupFile)
    
    Write-Log "Iniciando backup de base de datos..."
    Write-Log "Archivo: $BackupFile"
    
    # Configurar variable de entorno para password (si es necesario)
    # $env:PGPASSWORD = "tu_password_aqui"
    
    try {
        # Ejecutar pg_dump
        $arguments = @(
            "-U", $CONFIG.DB_USER,
            "-h", $CONFIG.DB_HOST,
            "-p", $CONFIG.DB_PORT,
            "-d", $CONFIG.DB_NAME,
            "-F", "c",  # Formato custom (comprimido)
            "-b",       # Include blobs
            "-v",       # Verbose
            "-f", $BackupFile
        )
        
        $process = Start-Process -FilePath $CONFIG.PG_DUMP_PATH `
            -ArgumentList $arguments `
            -NoNewWindow `
            -Wait `
            -PassThru `
            -RedirectStandardError (Join-Path $CONFIG.LOG_DIR "pg_dump_error.log")
        
        if ($process.ExitCode -eq 0) {
            $fileSize = (Get-Item $BackupFile).Length / 1MB
            Write-Log "Backup completado exitosamente! Tamaño: $([math]::Round($fileSize, 2)) MB" "SUCCESS"
            return $true
        } else {
            Write-Log "Error al crear backup. Código de salida: $($process.ExitCode)" "ERROR"
            return $false
        }
    } catch {
        Write-Log "Excepción al crear backup: $($_.Exception.Message)" "ERROR"
        return $false
    }
}

function Remove-OldBackups {
    Write-Log "Limpiando backups antiguos..."
    
    $now = Get-Date
    $removed = 0
    
    # Limpiar backups diarios antiguos
    Get-ChildItem $CONFIG.BACKUP_DIR -Filter "backup_daily_*.sql" | 
        Where-Object { $_.LastWriteTime -lt $now.AddDays(-$CONFIG.RETENTION_DAYS) } |
        ForEach-Object {
            Remove-Item $_.FullName -Force
            Write-Log "Eliminado backup diario: $($_.Name)"
            $removed++
        }
    
    # Limpiar backups semanales antiguos
    Get-ChildItem $CONFIG.BACKUP_DIR -Filter "backup_weekly_*.sql" | 
        Where-Object { $_.LastWriteTime -lt $now.AddDays(-$CONFIG.RETENTION_WEEKLY) } |
        ForEach-Object {
            Remove-Item $_.FullName -Force
            Write-Log "Eliminado backup semanal: $($_.Name)"
            $removed++
        }
    
    # Limpiar backups mensuales antiguos
    Get-ChildItem $CONFIG.BACKUP_DIR -Filter "backup_monthly_*.sql" | 
        Where-Object { $_.LastWriteTime -lt $now.AddDays(-$CONFIG.RETENTION_MONTHLY) } |
        ForEach-Object {
            Remove-Item $_.FullName -Force
            Write-Log "Eliminado backup mensual: $($_.Name)"
            $removed++
        }
    
    Write-Log "Limpieza completada. Archivos eliminados: $removed" "SUCCESS"
}

function Get-BackupStatistics {
    $backups = Get-ChildItem $CONFIG.BACKUP_DIR -Filter "backup_*.sql"
    
    if ($backups) {
        $totalSize = ($backups | Measure-Object -Property Length -Sum).Sum / 1GB
        $oldestBackup = ($backups | Sort-Object LastWriteTime | Select-Object -First 1).LastWriteTime
        $newestBackup = ($backups | Sort-Object LastWriteTime -Descending | Select-Object -First 1).LastWriteTime
        
        Write-Log "=== ESTADÍSTICAS DE BACKUPS ===" "INFO"
        Write-Log "Total de backups: $($backups.Count)"
        Write-Log "Espacio total: $([math]::Round($totalSize, 2)) GB"
        Write-Log "Backup más antiguo: $oldestBackup"
        Write-Log "Backup más reciente: $newestBackup"
        Write-Log "================================" "INFO"
    } else {
        Write-Log "No hay backups disponibles" "WARNING"
    }
}

function Send-EmailNotification {
    param(
        [bool]$Success,
        [string]$BackupFile,
        [string]$ErrorMessage = ""
    )
    
    if (-not $CONFIG.SEND_EMAIL) { return }
    
    $subject = if ($Success) {
        "✅ Backup Exitoso - Liefrink y Marx"
    } else {
        "❌ Error en Backup - Liefrink y Marx"
    }
    
    $body = if ($Success) {
        @"
Backup completado exitosamente

Archivo: $BackupFile
Fecha: $(Get-Date -Format "yyyy-MM-dd HH:mm:ss")
Tamaño: $([math]::Round((Get-Item $BackupFile).Length / 1MB, 2)) MB

El backup se encuentra disponible en:
$($CONFIG.BACKUP_DIR)
"@
    } else {
        @"
Error al crear backup

Fecha: $(Get-Date -Format "yyyy-MM-dd HH:mm:ss")
Error: $ErrorMessage

Por favor, revisa los logs en:
$($CONFIG.LOG_DIR)
"@
    }
    
    try {
        Send-MailMessage `
            -To $CONFIG.EMAIL_TO `
            -From $CONFIG.EMAIL_FROM `
            -Subject $subject `
            -Body $body `
            -SmtpServer $CONFIG.SMTP_SERVER `
            -Port $CONFIG.SMTP_PORT `
            -UseSsl `
            -Credential (Get-Credential)
        
        Write-Log "Email de notificación enviado" "SUCCESS"
    } catch {
        Write-Log "Error al enviar email: $($_.Exception.Message)" "ERROR"
    }
}

# ============================================
# SCRIPT PRINCIPAL
# ============================================

Write-Log "========================================" "INFO"
Write-Log "INICIO DE BACKUP AUTOMÁTICO" "INFO"
Write-Log "========================================" "INFO"

# Inicializar directorios
Initialize-Directories

# Determinar tipo de backup
$dayOfWeek = (Get-Date).DayOfWeek
$dayOfMonth = (Get-Date).Day

$backupType = if ($dayOfMonth -eq 1) {
    "monthly"
} elseif ($dayOfWeek -eq "Sunday") {
    "weekly"
} else {
    "daily"
}

Write-Log "Tipo de backup: $backupType"

# Crear nombre de archivo
$backupFileName = Get-BackupFileName -Type $backupType
$backupFilePath = Join-Path $CONFIG.BACKUP_DIR $backupFileName

# Ejecutar backup
$success = Invoke-DatabaseBackup -BackupFile $backupFilePath

# Limpiar backups antiguos
if ($success) {
    Remove-OldBackups
    Get-BackupStatistics
    
    # Enviar notificación (si está configurado)
    Send-EmailNotification -Success $true -BackupFile $backupFilePath
} else {
    Send-EmailNotification -Success $false -ErrorMessage "Ver logs para detalles"
}

Write-Log "========================================" "INFO"
Write-Log "FIN DE BACKUP AUTOMÁTICO" "INFO"
Write-Log "========================================" "INFO"

# Retornar código de salida
exit $(if ($success) { 0 } else { 1 })
