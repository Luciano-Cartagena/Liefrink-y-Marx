-- CreateTable
CREATE TABLE "settings" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'default',
    "diaGeneracionMantenimientos" INTEGER NOT NULL DEFAULT 1,
    "diasAnticipacionRecordatorio" INTEGER NOT NULL DEFAULT 7,
    "nombreEmpresa" TEXT NOT NULL DEFAULT 'Liefrink y Marx',
    "emailNotificaciones" TEXT NOT NULL DEFAULT 'admin@liefrinkmarx.com',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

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
    "urgencia" TEXT NOT NULL DEFAULT 'MEDIA',
    "fechaPedido" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fechaResolucion" DATETIME,
    "estado" TEXT NOT NULL DEFAULT 'PENDIENTE',
    "numeroRemito" TEXT,
    "creadoPor" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "reclamos_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "reclamos_tecnicoAsignado_fkey" FOREIGN KEY ("tecnicoAsignado") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "reclamos_creadoPor_fkey" FOREIGN KEY ("creadoPor") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_reclamos" ("clientId", "creadoPor", "createdAt", "descripcionProblema", "estado", "fechaPedido", "fechaResolucion", "id", "medioReclamo", "numero", "numeroRemito", "observaciones", "quienReclamo", "submodelo", "tecnicoAsignado", "telefonoContacto", "tipoCentral", "updatedAt") SELECT "clientId", "creadoPor", "createdAt", "descripcionProblema", "estado", "fechaPedido", "fechaResolucion", "id", "medioReclamo", "numero", "numeroRemito", "observaciones", "quienReclamo", "submodelo", "tecnicoAsignado", "telefonoContacto", "tipoCentral", "updatedAt" FROM "reclamos";
DROP TABLE "reclamos";
ALTER TABLE "new_reclamos" RENAME TO "reclamos";
CREATE UNIQUE INDEX "reclamos_numero_key" ON "reclamos"("numero");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
