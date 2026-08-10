/*
  Warnings:

  - Added the required column `quienReclamo` to the `reclamos` table without a default value. This is not possible if the table is not empty.
  - Added the required column `telefonoContacto` to the `reclamos` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_reclamos" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "numero" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "tipoCentral" TEXT,
    "submodelo" TEXT,
    "quienReclamo" TEXT NOT NULL,
    "telefonoContacto" TEXT NOT NULL,
    "medioReclamo" TEXT NOT NULL,
    "descripcionProblema" TEXT NOT NULL,
    "observaciones" TEXT,
    "tecnicoAsignado" TEXT,
    "fechaPedido" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fechaResolucion" DATETIME,
    "estado" TEXT NOT NULL DEFAULT 'PENDIENTE',
    "creadoPor" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "reclamos_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "reclamos_tecnicoAsignado_fkey" FOREIGN KEY ("tecnicoAsignado") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "reclamos_creadoPor_fkey" FOREIGN KEY ("creadoPor") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- Insert existing data with default values for new required fields
INSERT INTO "new_reclamos" (
    "id", "numero", "clientId", "tipoCentral", "submodelo", "quienReclamo", "telefonoContacto", 
    "medioReclamo", "descripcionProblema", "observaciones", "tecnicoAsignado", "fechaPedido", 
    "fechaResolucion", "estado", "creadoPor", "createdAt", "updatedAt"
) 
SELECT 
    "id", "numero", "clientId", "tipoCentral", "submodelo", 
    'Cliente (migración)' as "quienReclamo", 
    '+54 11 0000-0000' as "telefonoContacto",
    CASE 
        WHEN "medioReclamo" = 'telefónico' THEN 'TELEFONICO'
        WHEN "medioReclamo" = 'correo electrónico' THEN 'CORREO_ELECTRONICO'
        ELSE 'TELEFONICO'
    END as "medioReclamo",
    "descripcionProblema", "observaciones", "tecnicoAsignado", "fechaPedido", 
    "fechaResolucion", 
    CASE 
        WHEN "estado" = 'pendiente' THEN 'PENDIENTE'
        WHEN "estado" = 'en_proceso' THEN 'EN_PROCESO'
        WHEN "estado" = 'resuelto' THEN 'RESUELTO'
        WHEN "estado" = 'cerrado' THEN 'CANCELADO'
        ELSE 'PENDIENTE'
    END as "estado",
    "creadoPor", "createdAt", "updatedAt" 
FROM "reclamos";

DROP TABLE "reclamos";
ALTER TABLE "new_reclamos" RENAME TO "reclamos";
CREATE UNIQUE INDEX "reclamos_numero_key" ON "reclamos"("numero");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
