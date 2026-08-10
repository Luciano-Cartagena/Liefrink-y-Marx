-- AlterTable
ALTER TABLE "reclamos" ADD COLUMN "numeroRemito" TEXT;

-- AlterTable
ALTER TABLE "users" ADD COLUMN "numeroTecnico" TEXT;

-- CreateTable
CREATE TABLE "mantenimientos" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clientId" TEXT NOT NULL,
    "mes" TEXT NOT NULL,
    "fechaProgramada" DATETIME NOT NULL,
    "fechaRealizada" DATETIME,
    "estado" TEXT NOT NULL DEFAULT 'PENDIENTE',
    "tecnicoAsignado" TEXT,
    "descripcionTrabajo" TEXT,
    "observaciones" TEXT,
    "numeroRemito" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "mantenimientos_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "mantenimientos_tecnicoAsignado_fkey" FOREIGN KEY ("tecnicoAsignado") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_clients" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "mobile" TEXT,
    "company" TEXT,
    "address" TEXT,
    "city" TEXT,
    "state" TEXT,
    "zipCode" TEXT,
    "country" TEXT DEFAULT 'Argentina',
    "contactPerson" TEXT,
    "notes" TEXT,
    "tipoCentral" TEXT,
    "submodelo" TEXT,
    "tieneMantenimiento" BOOLEAN NOT NULL DEFAULT false,
    "diaPreferidoMantenimiento" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'active',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_clients" ("address", "city", "company", "contactPerson", "country", "createdAt", "email", "id", "mobile", "name", "notes", "phone", "state", "status", "submodelo", "tipoCentral", "updatedAt", "zipCode") SELECT "address", "city", "company", "contactPerson", "country", "createdAt", "email", "id", "mobile", "name", "notes", "phone", "state", "status", "submodelo", "tipoCentral", "updatedAt", "zipCode" FROM "clients";
DROP TABLE "clients";
ALTER TABLE "new_clients" RENAME TO "clients";
CREATE UNIQUE INDEX "clients_email_key" ON "clients"("email");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
