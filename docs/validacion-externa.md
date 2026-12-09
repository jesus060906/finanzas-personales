# Validación externa de FINORA

Entorno temporal para DEF-03 y CP-US-01 del Cuaderno 3 de Proyecto de Software I, UNAPEC.

## Alojamiento y persistencia

| Opción | HTTPS y disponibilidad | Persistencia y costo |
| --- | --- | --- |
| Railway Free | Dominio HTTPS incluido. Se activa con la primera solicitud después del reposo. | US$0, con US$1 de crédito de uso al mes y un volumen de hasta 0.5 GB. Al agotar el crédito, el servicio se pausa y Railway conserva el volumen. |
| Render Starter | Dominio HTTPS incluido y servicio activo sin suspensión por inactividad. Despliega Node.js desde la rama de GitHub. | SQLite en disco de 1 GB. Aproximadamente US$7.25 al mes por instancia y disco. El reinicio o despliegue interrumpe brevemente el servicio. |
| Render Free | Dominio HTTPS incluido. El servicio entra en reposo tras 15 minutos sin tráfico. | El sistema de archivos es efímero y el plan no admite disco persistente para la aplicación. |

Se eligió Railway Free para realizar las tres sesiones sin contratar un plan de pago. El volumen monta `/data` y guarda `finora-validacion.sqlite`, incluidas las sesiones. Una instancia basta para tres participantes. La base se crea vacía en el servicio y se inicializa con datos ficticios. Comprueba el saldo de uso antes de cada sesión.

[Precios de Render](https://render.com/pricing) · [Discos de Render](https://render.com/docs/disks) · [Render Free](https://render.com/docs/free) · [Railway Free](https://docs.railway.com/pricing/free-plan) · [Volúmenes de Railway](https://docs.railway.com/volumes) · [HTTPS de Railway](https://docs.railway.com/networking/public-networking)

## Crear y administrar el servicio

1. En un proyecto Railway Free, crea un servicio Node.js desde la rama `deploy/finora-validacion-externa` o sube una copia de esa rama con `railway up`. Adjunta un volumen de 0.5 GB en `/data` antes del primer despliegue.
2. Configura las variables del servicio de la tabla de abajo. Genera un valor distinto por cada secreto con `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Comparte una sola contraseña con cada participante por privado. Reserva la de administrador para el operador.
3. En **Settings → Networking → Public Networking**, genera el dominio HTTPS. Antes de enviarlo, verifica en una computadora y un teléfono el acceso de cada cuenta, el alta de un movimiento, su consulta y el resumen. Comprueba con otra cuenta que el movimiento quede aislado. Anula el gasto de verificación desde la cuenta que lo creó antes de iniciar el protocolo.
4. Para verificar persistencia, registra un movimiento de prueba, usa `railway restart` o **Restart** en el despliegue activo, vuelve a abrir la aplicación y comprueba el movimiento. Conserva el mismo volumen y el mismo `SESSION_SECRET`.

[Configuración de Railway](https://docs.railway.com/config-as-code) · [Despliegue por CLI](https://docs.railway.com/cli/deploying) · [Reinicio](https://docs.railway.com/cli/restart)

| Variable | Valor |
| --- | --- |
| `NODE_ENV` | `production` |
| `RAILPACK_NODE_VERSION` | `22` |
| `RAILPACK_NODE_NPM_INSTALL` | `npm install --omit=dev` |
| `FINORA_VALIDACION_EXTERNA` | `true` |
| `DB_DIALECT` | `sqlite` |
| `DB_STORAGE` | `/data/finora-validacion.sqlite` |
| `TZ` | `America/Santo_Domingo` |
| `ADMIN_INICIAL_IDENTIFICADOR` | `000-0000000-0` |
| `SESSION_SECRET`, `ADMIN_INICIAL_PASSWORD`, `FINORA_PASSWORD_P01`, `FINORA_PASSWORD_P02`, `FINORA_PASSWORD_P03` | Valores aleatorios distintos, guardados en el servicio |

| Cuenta | Identificador ficticio para el acceso |
| --- | --- |
| P01 | `000-0000001-0` |
| P02 | `000-0000002-0` |
| P03 | `000-0000003-0` |

## Mensaje para cada participante

Abre el enlace HTTPS que te enviamos e inicia sesión con tu identificador y contraseña. Usa solo datos ficticios.

> Imagine que hoy realizó un gasto de RD$350.00 en alimentación y que pagó en efectivo. Utilizando FINORA, registre ese movimiento con la fecha de hoy, la categoría correspondiente y el tipo de pago indicado. Una vez registrado, consulte sus movimientos y compruebe que el gasto aparece correctamente. Después, consulte el resumen de sus finanzas.

Al terminar, cierra la sesión. Envía el enlace y las credenciales de forma individual.

## Cerrar el entorno

1. Exporta los resultados del protocolo. Si se necesita conservar SQLite, crea una copia consistente con `VACUUM INTO` desde `railway ssh` y descárgala antes de detener el servicio. Conserva el respaldo según el plazo acordado.
2. Retira el dominio público y detén el despliegue con `railway down`. Cuando se confirme que la copia se puede leer y se autorice el borrado, elimina el servicio y el volumen.
3. Retira las credenciales compartidas y cualquier copia temporal que ya no se requiera.

[Acceso a archivos del volumen](https://docs.railway.com/volumes/reference)

## Comprobaciones locales

- Las diez suites de Jest pasaron antes y después de la preparación (161 pruebas).
- En una instancia local en modo producción se verificaron las tres cuentas, cookie segura detrás de proxy, rechazo del registro público, alta y consulta de un gasto de RD$350, aislamiento, totales, cierre de sesión y persistencia de las sesiones y movimientos tras reiniciar. La prueba usó un archivo SQLite temporal.
- La verificación en un dominio HTTPS público, con reinicio del proveedor y acceso desde teléfono, se realiza sobre el servicio desplegado.

## Archivos modificados

| Archivo | Motivo |
| --- | --- |
| `railway.toml` | Define el constructor, el arranque y la comprobación de disponibilidad. |
| `src/server.js` | Comprueba la configuración y prepara datos ficticios antes de aceptar tráfico. |
| `src/validacion-externa.js` | Inicializa cuentas independientes, catálogos y saldos ficticios en una transacción. Conserva los movimientos al reiniciar. |
| `src/routes/auth.routes.js` | Deshabilita el registro público durante el protocolo. |
| `public/login.html` | Retira la lista de cuentas de demostración local de la pantalla de acceso de esta rama. |
| `.env.example` | Documenta las variables de validación con valores de contraseña vacíos. |
| `docs/validacion-externa.md` | Describe el alojamiento, la entrega de acceso y el cierre. |
