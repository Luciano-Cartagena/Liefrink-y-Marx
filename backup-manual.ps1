# Script de Backup Manual - PostgreSQL
# Ejecutar: .\backup-manual.ps1

# Configuración
$BACKUP_DIR = "C:\Backups\Liefrink-Marx"
$DB_NAME = "liefrink_marx_db"
$DB_USER = "postgres"
$TIMESTAMP = Get-Date -Format "yyyyMMdd_HHmmss"
$BACKUP_FILE = "$BACKUP_DIR\backup_$TIMESTAMP.sql"

# Crear directorio si no existe
if (-not (Test-Path $BACKUP_DIR)) {
    New-Item -ItemType Directory -Path $BACKUP_DIR
    Write-Host "✅ Directorio de backups creado: $BACKUP_DIR"
}

Write-Host "🔄 Iniciando backup de base de datos..."
Write-Host "📁 Archivo: $BACKUP_FILE"

# Ejecutar pg_dump
# NOTA: Debes tener PostgreSQL en el PATH o usar la ruta completa
# Ejemplo: C:\Program Files\PostgreSQL\15\bin\pg_dump.exe
pg_dump -U $DB_USER -d $DB_NAME -F c -b -v -f $BACKUP_FILE

if ($LASTEXITCODE -eq 0) {
    $fileSize = (Get-Item $BACKUP_FILE).Length / 1MB
    Write-Host "✅ Backup completado exitosamente!"
    Write-Host "📊 Tamaño: $([math]::Round($fileSize, 2)) MB"
    Write-Host "📍 Ubicación: $BACKUP_FILE"
    
    # Listar backups existentes
    Write-Host "`n📋 Backups disponibles:"
    Get-ChildItem $BACKUP_DIR -Filter "backup_*.sql" | 
        Sort-Object LastWriteTime -Descending | 
        Select-Object -First 10 | 
        ForEach-Object {
            $size = [math]::Round($_.Length / 1MB, 2)
            Write-Host "  - $($_.Name) ($size MB) - $($_.LastWriteTime)"
        }
} else {
    Write-Host "❌ Error al crear backup"
    exit 1
}

# Limpiar backups antiguos (mantener últimos 30 días)
Write-Host "`n🧹 Limpiando backups antiguos..."
$oldBackups = Get-ChildItem $BACKUP_DIR -Filter "backup_*.sql" | 
    Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-30) }

if ($oldBackups) {
    $oldBackups | ForEach-Object {
        Remove-Item $_.FullName
        Write-Host "  🗑️  Eliminado: $($_.Name)"
    }
    Write-Host "✅ Limpieza completada"
} else {
    Write-Host "✅ No hay backups antiguos para eliminar"
}

Write-Host "`n✨ Proceso completado!"
