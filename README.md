# MenteClara

Plataforma web de bienestar y salud mental (proyecto académico). Frontend en React + Vite, backend en Node.js + Express y base de datos MySQL/MariaDB.

## Requisitos

- Node.js 20 o superior (`node -v` para comprobarlo)
- MySQL 8 o MariaDB 10.4+ (XAMPP sirve)

## Cómo ejecutar el proyecto

Los comandos son para PowerShell (Windows). En Linux o macOS usa `cp` en lugar de `Copy-Item`.

### 1. Encender la base de datos

En XAMPP, pulsa **Start** en **MySQL**.

### 2. Configurar el backend

```powershell
cd backend
Copy-Item .env.example .env
npm install
```

Abre `backend\.env` y revisa que `DB_USER` y `DB_PASS` sean los de tu MySQL (en XAMPP: `root` y contraseña vacía). Luego agrega los dos secretos obligatorios del login:

```powershell
$a = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
$b = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
Add-Content .env "`nJWT_ACCESS_SECRET=$a`nJWT_REFRESH_SECRET=$b"
```

### 3. Crear la base de datos con datos de ejemplo

```powershell
npm run db:reset
```

Debe terminar con `Base cargada correctamente`.

### 4. Iniciar el backend

```powershell
npm run dev
```

Déjalo corriendo. Comprueba que responde en <http://localhost:4000/api/v1/health>.

### 5. Iniciar el frontend

En **otra** ventana de PowerShell, desde la carpeta del proyecto:

```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```

### 6. Abrir la aplicación

Entra a <http://localhost:5173> y crea una cuenta con **Regístrate aquí** (contraseña de más de 8 caracteres, con una mayúscula y un número), o usa una cuenta de prueba:

| Rol | Correo | Contraseña |
|---|---|---|
| Paciente | `estudiante@menteclara.mx` | `Password1` |
| Psicólogo | `laura.psic@menteclara.mx` | `Password2` |
| Administrador | `admin@menteclara.mx` | `Password3` |

## Alternativa con Docker

```powershell
Copy-Item .env.example .env   # cambia DB_ROOT_PASSWORD y los secretos JWT
docker compose up --build
```

Abre <http://localhost:8080>.

## Pruebas automatizadas

```powershell
cd backend
npm test
```
