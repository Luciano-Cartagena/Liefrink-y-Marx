# Guía de Instalación y Despliegue en Linux

## Requisitos Previos

- Node.js v22.22.2 o superior
- npm v9.6.5 o superior
- Git

## 1. Instalación de Node.js con NVM (Node Version Manager)

### Instalar NVM
```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
```

### Recargar configuración de la terminal
```bash
# Cerrar y abrir la terminal, o ejecutar:
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
[ -s "$NVM_DIR/bash_completion" ] && \. "$NVM_DIR/bash_completion"
```

### Instalar Node.js
```bash
nvm install 22.22.2
nvm use 22.22.2
```

### Verificar instalación
```bash
node --version  # Debería mostrar v22.22.2
npm --version   # Debería mostrar 9.6.5 o superior
```

## 2. Clonar el Repositorio

```bash
git clone https://github.com/Luciano-Cartagena/Liefrink-y-Marx.git
cd Liefrink-y-Marx
```

### Cambiar a la rama develop
```bash
git checkout develop
```

## 3. Instalación de Dependencias

### Frontend (Astro)
```bash
npm install
```

### Backend (Fastify)
```bash
cd backend
npm install
```

## 4. Configuración de Variables de Entorno

```bash
# Desde el directorio backend
cp .env.example .env
```

Edita el archivo `.env` con tus configuraciones:
```bash
nano .env  # o usa tu editor preferido
```

## 5. Configuración de la Base de Datos

### Generar Prisma Client
```bash
cd backend
npx prisma generate
```

### Aplicar migraciones
```bash
npx prisma migrate dev
```

### Poblar la base de datos con datos de ejemplo
```bash
npm run db:seed
```

## 6. Levantar los Servidores

### Opción A: Dos terminales separadas

**Terminal 1 - Frontend:**
```bash
cd ~/Liefrink-y-Marx
npm run dev
```
El frontend estará disponible en: `http://localhost:4321`

**Terminal 2 - Backend:**
```bash
cd ~/Liefrink-y-Marx/backend
npm run dev
```
El backend estará disponible en: `http://localhost:3000`

### Opción B: Usando tmux (recomendado para servidores)

```bash
# Instalar tmux si no lo tienes
sudo apt install tmux

# Crear sesión tmux
tmux new -s liefrink

# En la primera ventana, levantar el frontend
cd ~/Liefrink-y-Marx
npm run dev

# Crear nueva ventana (Ctrl+B, luego C)
# En la segunda ventana, levantar el backend
cd ~/Liefrink-y-Marx/backend
npm run dev

# Navegar entre ventanas: Ctrl+B, luego número de ventana (0, 1, 2...)
# Salir de tmux sin cerrar: Ctrl+B, luego D
# Volver a tmux: tmux attach -t liefrink
```

## 7. Actualizar el Proyecto desde el Repositorio

Cuando haya cambios en el repositorio:

```bash
cd ~/Liefrink-y-Marx
git pull origin develop

# Si hay cambios en dependencias del frontend
npm install

# Si hay cambios en el backend
cd backend
npm install

# Si hay cambios en el schema de Prisma
npx prisma generate
npx prisma migrate dev

# Reiniciar los servidores
```

## 8. Comandos Útiles

### Ver logs del servidor
```bash
# Si usás tmux
tmux attach -t liefrink
```

### Resetear la base de datos
```bash
cd ~/Liefrink-y-Marx/backend
rm prisma/dev.db
npx prisma migrate dev
npm run db:seed
```

### Verificar estado de Git
```bash
git status
git log --oneline -5
```

### Ver ramas disponibles
```bash
git branch -a
```

## 9. Credenciales por Defecto

- **Email:** admin@liefrinkmarx.com
- **Password:** admin123

## 10. Endpoints Importantes

- **Frontend:** http://localhost:4321
- **Backend API:** http://localhost:3000
- **Health Check:** http://localhost:3000/health
- **Login:** http://localhost:3000/auth/login

## Troubleshooting

### Error: "Cannot read properties of undefined"
```bash
cd ~/Liefrink-y-Marx/backend
npx prisma generate
npm run dev
```

### Error: "Unique constraint failed"
```bash
cd ~/Liefrink-y-Marx/backend
rm prisma/dev.db
npx prisma migrate dev
npm run db:seed
```

### Error: "EBADENGINE Unsupported engine"
```bash
# Actualizar Node.js a la versión correcta
nvm install 22.22.2
nvm use 22.22.2
```

### Error de autenticación con Git
```bash
# Configurar token personal
git remote set-url origin https://TU_TOKEN@github.com/Luciano-Cartagena/Liefrink-y-Marx.git
```

## Scripts Disponibles

### Frontend
- `npm run dev` - Servidor de desarrollo (puerto 4321)
- `npm run build` - Construir para producción
- `npm run preview` - Previsualizar build de producción

### Backend
- `npm run dev` - Servidor de desarrollo con hot-reload
- `npm run build` - Compilar TypeScript
- `npm run start` - Ejecutar versión compilada
- `npm run db:seed` - Poblar base de datos
- `npm run db:reset` - Resetear y poblar base de datos

## Arquitectura del Proyecto

```
Liefrink-y-Marx/
├── backend/              # API Backend (Fastify + Prisma)
│   ├── prisma/          # Schema y migraciones
│   ├── src/             # Código fuente
│   └── package.json
├── src/                 # Frontend (Astro)
├── public/              # Archivos estáticos
└── package.json         # Dependencias del frontend
```

## Notas Adicionales

- El backend usa SQLite como base de datos (archivo `backend/prisma/dev.db`)
- El sistema de mantenimientos automáticos se ejecuta diariamente a las 6:00 AM (hora Argentina)
- Los archivos `.env` NO deben subirse al repositorio (están en `.gitignore`)
