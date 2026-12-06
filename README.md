# Sistema de Gestión de Finanzas Personales

[![Pruebas](https://github.com/jesus060906/finanzas-personales/actions/workflows/tests.yml/badge.svg)](https://github.com/jesus060906/finanzas-personales/actions/workflows/tests.yml)
[![Licencia](https://img.shields.io/badge/Licencia-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-20%20%7C%2022-5FA04E)](package.json)
[![Express](https://img.shields.io/badge/Express-4-000000.svg)](https://expressjs.com)

Aplicación web multiusuario para registrar ingresos y egresos, llevar el corte
mensual de cada usuario y —para personas jurídicas— llevar un módulo de
contabilidad básica con plan de cuentas, asientos y libros contables.

Construida con **Node.js + Express** en el backend y **JavaScript puro** en el
frontend, sin framework ni paso de build.

---

## Características

- **Roles y permisos.** Administrador, persona física y persona jurídica, con
  control de acceso en el servidor (ocultar un botón no es la protección).
- **Autenticación por cédula o RNC** con sesiones en servidor y *rate limiting*
  en los endpoints de registro y login.
- **Límite de egresos por usuario.** Al superarlo la app lo permite pero avisa y
  deja constancia del estado del límite.
- **Corte mensual** por usuario, con balance de ingresos y egresos y bloqueo de
  los períodos en curso.
- **Contabilidad** para personas jurídicas: plan de cuentas, asientos
  balanceados, libro diario, libro mayor y balance de comprobación.
- **Reportes** con exportación a **CSV**, **Excel** y **PDF**.
- **Validación de cédulas y RNC dominicanos** con dígito verificador propio
  (módulo ponderado mod 10 para cédulas, mod 11/9 para RNC), más una lista
  blanca de identificadores reservados para las pruebas.
- **Documentación OpenAPI** interactiva en `/api-docs`.
- **Suite de pruebas automatizadas** (Jest + Supertest), 161 casos.

---

## Requisitos

- **Node.js 20.17 o superior** (probado en v22). El mínimo lo impone `sqlite3`
  6.x, que deja de dar soporte a Node 18.
- **npm 9 o superior**
- SQLite (incluido) o MySQL (opcional). No hace falta instalar una base de datos
  para usar el proyecto.

---

## Instalación

```powershell
npm install
Copy-Item .env.example .env
npm start
```

En macOS o Linux, usa `cp .env.example .env` para copiar la configuración.

Abre **http://localhost:3000**

La base de datos se crea y se siembra **automáticamente** al arrancar por
primera vez: 4 usuarios de demostración, 15 transacciones y 2 cortes. No hay
nada que configurar.

> **No es obligatorio definir `SESSION_SECRET` para desarrollo**, la app usa un
> valor local por defecto. En producción define un secreto aleatorio de al menos
> 32 caracteres en el entorno del servidor.

### Scripts disponibles

| Comando | Qué hace |
|---|---|
| `npm start` | Arranca el servidor |
| `npm run dev` | Arranca con recarga automática (`node --watch`) |
| `npm test` | Corre las pruebas |
| `npm run test:watch` | Pruebas en modo interactivo |
| `npm run test:coverage` | Pruebas con reporte de cobertura |
| `npm run migrate:sqlite-mysql` | Migra los datos de SQLite a MySQL |

---

## Credenciales de demostración

La base se siembra sola con estos usuarios:

| Usuario | Cédula / RNC | Contraseña | Tipo | Límite egresos | Día de corte |
|---|---|---|---|---|---|
| Administrador | `000-0000000-0` | `admin123` | Jurídica · Admin | — | 1 |
| Juan Pérez | `001-1234567-3` | `usuario123` | Física | RD$15,000 | 28 |
| Carlos Rivera | `402-1234567-8` | `usuario123` | Física | RD$30,000 | 10 |
| Comercial Norte, S.R.L. | `130-12345-4` | `empresa123` | Jurídica | RD$200,000 | 28 |

> En el login el campo dice **"Cédula o RNC"**: las personas físicas entran con su
> cédula y las empresas con su RNC (solo cifras, sin guiones ni letra inicial).

Cada usuario tiene un menú distinto según su rol. La guía con una ruta de
demostración paso a paso está en **[GUIA_DEMO.md](GUIA_DEMO.md)**.

---

## Configuración

Todas las variables son opcionales en desarrollo. Copia `.env.example` a `.env`
y ajústalas si necesitas.

| Variable | Por defecto | Descripción |
|---|---|---|
| `DB_DIALECT` | `sqlite` | `sqlite` o `mysql` |
| `DB_STORAGE` | `data/finanzas.db` | Ruta del archivo SQLite |
| `SESSION_SECRET` | *(valor local de desarrollo)* | **Obligatoria en producción**, mínimo 32 caracteres |
| `PORT` | `3000` | Puerto del servidor |

Para MySQL:

```env
DB_DIALECT=mysql
DB_HOST=localhost
DB_PORT=3306
DB_NAME=finanzas_personales
DB_USER=root
DB_PASSWORD=
DB_TIMEZONE=-04:00
```

Para pasar de SQLite a MySQL, respalda la base de origen, configura el destino
MySQL y usa una base de destino vacía. Ejecuta
`npm run migrate:sqlite-mysql -- --desde data/finanzas.db`. El comando copia las
tablas de finanzas y contabilidad y verifica los conteos. Si el archivo es
anterior al módulo contable, copia las tablas de esa versión.

## Despliegue

Despliega el frontend y la API juntos en un servicio web con Node.js 22.
Configura `npm install --omit=dev` para instalar, `npm start` para arrancar y
`NODE_ENV=production`. GitHub Pages aloja archivos estáticos y la API requiere
un servidor Node.js.

- Habilita HTTPS. El proxy que termina TLS debe pasar
  `X-Forwarded-Proto: https`. Express confía en un salto de proxy. Restringe
  el acceso directo al puerto de Node.
- Define `SESSION_SECRET` en los secretos del servicio. Puedes generar uno con
  `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
  Conserva el mismo secreto entre reinicios para mantener las sesiones activas.
- Si la base todavía no tiene administrador activo, define
  `ADMIN_INICIAL_IDENTIFICADOR` con su cédula o RNC y
  `ADMIN_INICIAL_PASSWORD` con una contraseña de 16 a 72 bytes. Retira ambas
  variables después del primer arranque. Si importas una base de desarrollo,
  desactiva las cuentas de demostración antes de publicar la app.
- Para SQLite, usa una sola instancia y apunta `DB_STORAGE` a una ruta absoluta
  en un volumen persistente y escribible. Para MySQL, configura la conexión en
  el entorno. Las sesiones se guardan en la misma base de datos.
- Programa respaldos periódicos y prueba una restauración en una base separada.
  Si usas SQLite, toma una copia consistente con la herramienta de respaldo
  de SQLite o detén la aplicación antes de copiar el archivo.
- Comprueba el login en la URL HTTPS y crea los catálogos que necesites. Las
  variables de producción se leen del entorno del servicio.

---

## Estructura del proyecto

```
src/
├── server.js              Arranque: sincroniza el esquema y siembra datos
├── app.js                 Configuración de Express, sesiones, rutas
├── seed.js                Datos de demostración
├── config/
│   ├── db.js              Conexión Sequelize
│   └── swagger.js         Especificación OpenAPI
├── models/index.js        Los 13 modelos de datos
├── controllers/           Lógica de cada endpoint
├── routes/                Rutas y middlewares de autorización
├── middlewares/auth.js    requireAuth, requireAdmin, requireEmpresa
└── utils/                 Validadores, helpers de HTTP, listas blancas

public/                    Frontend (JS puro, sin build)
├── login.html
├── index.html
├── js/
│   ├── app.js             Router por hash
│   ├── api.js             Cliente HTTP
│   └── views/             Una vista por pantalla
└── css/style.css

tests/
├── unit/                  Pruebas de lógica pura
└── integration/           Pruebas de endpoint con Supertest

docs/arquitectura.md       Detalle técnico del diseño
```

---

## API

Todas las rutas cuelgan de `/api` y salvo registro y login exigen sesión activa.

| Módulo | Rutas |
|---|---|
| **Auth** | `POST /auth/registro` · `POST /auth/login` · `POST /auth/logout` · `GET /auth/me` |
| **Usuarios** | `GET /usuarios` · `GET /usuarios/:id` · `GET /usuarios/resumen` · `POST /usuarios` · `PUT /usuarios/:id` · `PATCH /usuarios/:id/anular` |
| **Transacciones** | `GET /transacciones` · `POST /transacciones` · `PATCH /transacciones/:id/anular` |
| **Cortes** | `GET /cortes` · `POST /cortes/proceso` |
| **Reportes** | `GET /reportes/dashboard` · `GET /reportes/transacciones` · `GET /reportes/corte` |
| **Catálogos** | `GET/POST/PUT/DELETE /catalogos/{egresos,ingresos,tipos,renglones,metodos}` |
| **Contabilidad** | `/contabilidad/cuentas` · `/contabilidad/asientos` · `/contabilidad/periodos` · `GET /contabilidad/libro-diario` · `GET /contabilidad/libro-mayor` · `GET /contabilidad/balance-comprobacion` |

Documentación interactiva con ejemplos de request y response:

**http://localhost:3000/api-docs**

---

## Modelo de datos

Trece modelos. Los tres que sostienen el negocio:

- **Usuario** — cédula o RNC, contraseña (bcrypt), rol, tipo de persona, límite
  de egresos y día de corte.
- **Transaccion** — une un usuario con un ingreso o egreso, guarda monto, tipo
  de pago, fecha y estado (activa/inactiva).
- **Corte** — snapshot mensual por usuario con balance inicial, totales y
  balance final.

El resto: catálogos (`TipoIngreso`, `TipoEgreso`, `Renglon`, `TipoPago`,
`Ingreso`, `Egreso`) y contabilidad (`CuentaContable`, `PeriodoContable`,
`AsientoContable`, `AsientoLinea`).

El detalle completo está en **[docs/arquitectura.md](docs/arquitectura.md)**.

---

## Seguridad

- Contraseñas con **bcrypt**, nunca en texto plano.
- Sesiones en servidor con cookie `httpOnly` y `sameSite`.
- **Helmet** para cabeceras de seguridad. No hay CORS porque el frontend y la
  API se sirven desde el mismo origen.
- **Rate limiting** en registro y login.
- Autorización por rol validada **en el servidor** en cada endpoint.
- Variables sensibles fuera del código; `.env` está en `.gitignore`.

### Estado de `npm audit`

Quedan **2 avisos moderados** y ambos están en `uuid`, que Sequelize fija en
`^8.3.2` mientras el aviso pide `>=11.1.1`. Se trata de un fallo de límites de
buffer en las variantes v3/v5/v6 de `uuid` cuando se les pasa un buffer; el
proyecto no importa `uuid` en ningún punto y Sequelize solo usa v4 para generar
identificadores, que no es la ruta afectada.

La única "solución" que propone npm es bajar Sequelize a la 3.30.0, lo que
rompería el proyecto. No se aplica.

Como referencia, este repositorio bajó de **9 avisos (1 crítico) a 2** al
actualizar `sqlite3` de la 5.x a la 6.x, lo que además eliminó toda la cadena
`node-gyp → tar → make-fetch-happen → cacache` que sí se ejecutaba durante la
compilación del módulo nativo.

```bash
npm audit          # ver el detalle
npm outdated       # revisar versiones disponibles
```

---

## Pruebas

```bash
npm test
```

161 casos cubriendo validación de cédulas, límites de corte, permisos por rol,
anulación de transacciones, asientos contables y reglas de consistencia.

### Cobertura

Cobertura medida sobre `controllers`, `middlewares` y `utils`:

| Métrica | Total |
|---|---|
| Sentencias | 75.1 % |
| Ramas | 67.6 % |
| Funciones | 89.3 % |
| Líneas | 81.2 % |

Los módulos de validación están al 100 % (`validators.js` y
`listasBlancas.js`). Cuatro de los siete controladores cubren el 100 % de sus
funciones (cortes, reportes, transacciones y usuarios); lo que baja el promedio
son las rutas de error y los tramos de actualización de los controladores de
catálogos y contabilidad.

Para regenerarla:

```bash
npm run test:coverage     # abre coverage/lcov-report/index.html
```

El CI publica el mismo reporte como artifact en cada run, en la pestaña
**Actions** del repo.

---

## Licencia

MIT
