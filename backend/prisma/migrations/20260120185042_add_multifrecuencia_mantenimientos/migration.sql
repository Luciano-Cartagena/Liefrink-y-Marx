-- AlterTable
ALTER TABLE "clients" ADD COLUMN "fechaCambioFrecuencia" DATETIME;
ALTER TABLE "clients" ADD COLUMN "frecuenciaMantenimiento" TEXT;
ALTER TABLE "clients" ADD COLUMN "mesInicioMantenimiento" INTEGER DEFAULT 1;
ALTER TABLE "clients" ADD COLUMN "ultimoMantenimientoGenerado" DATETIME;

-- AlterTable
ALTER TABLE "settings" ADD COLUMN "ultimaEjecucionMantenimientos" DATETIME;

-- CreateTable
CREATE TABLE "mantenimiento_logs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "fecha" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "tipo" TEXT NOT NULL,
    "clientesAfectados" INTEGER NOT NULL DEFAULT 0,
    "mantenimientosGenerados" INTEGER NOT NULL DEFAULT 0,
    "errores" TEXT,
    "detalles" TEXT,
    "ejecutadoPor" TEXT,
    "duracionMs" INTEGER
);
