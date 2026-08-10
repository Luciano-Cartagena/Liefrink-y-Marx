-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_reclamos" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "numero" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "esMantenimiento" BOOLEAN NOT NULL DEFAULT false,
    "tipoCentral" TEXT,
    "submodelo" TEXT,
    "quienReclamo" TEXT NOT NULL,
    "telefonoContacto" TEXT NOT NULL,
    "medioReclamo" TEXT NOT NULL,
    "descripcionProblema" TEXT NOT NULL,
    "observaciones" TEXT,
    "tecnicoAsignado" TEXT,
    "urgencia" TEXT NOT NULL DEFAULT 'MEDIA',
    "fechaPedido" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fechaResolucion" DATETIME,
    "estado" TEXT NOT NULL DEFAULT 'PENDIENTE',
    "numeroRemito" TEXT,
    "creadoPor" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "reclamos_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "reclamos_tecnicoAsignado_fkey" FOREIGN KEY ("tecnicoAsignado") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "reclamos_creadoPor_fkey" FOREIGN KEY ("creadoPor") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_reclamos" ("clientId", "creadoPor", "createdAt", "descripcionProblema", "esMantenimiento", "estado", "fechaPedido", "fechaResolucion", "id", "medioReclamo", "numero", "numeroRemito", "observaciones", "quienReclamo", "submodelo", "tecnicoAsignado", "telefonoContacto", "tipoCentral", "updatedAt", "urgencia") SELECT "clientId", "creadoPor", "createdAt", "descripcionProblema", "esMantenimiento", "estado", "fechaPedido", "fechaResolucion", "id", "medioReclamo", "numero", "numeroRemito", "observaciones", "quienReclamo", "submodelo", "tecnicoAsignado", "telefonoContacto", "tipoCentral", "updatedAt", "urgencia" FROM "reclamos";
DROP TABLE "reclamos";
ALTER TABLE "new_reclamos" RENAME TO "reclamos";
CREATE UNIQUE INDEX "reclamos_numero_key" ON "reclamos"("numero");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
