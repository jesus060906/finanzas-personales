'use strict';

const path = require('node:path');
const bcrypt = require('bcryptjs');
const {
  sequelize, Usuario, TipoEgreso, TipoIngreso, Renglon, TipoPago, Egreso, Ingreso, Transaccion,
} = require('./models');

const participantes = [
  { nombre: 'P01', cedula: '000-0000001-0', saldo: 1500 },
  { nombre: 'P02', cedula: '000-0000002-0', saldo: 1800 },
  { nombre: 'P03', cedula: '000-0000003-0', saldo: 2100 },
];

function comprobarBaseValidacion() {
  const archivo = process.env.DB_STORAGE || '';
  if (process.env.NODE_ENV !== 'production' || sequelize.getDialect() !== 'sqlite' ||
      !path.isAbsolute(archivo) || path.basename(archivo) !== 'finora-validacion.sqlite') {
    throw new Error('La validación requiere NODE_ENV=production y un SQLite separado con ruta absoluta a finora-validacion.sqlite.');
  }
  if (process.env.RAILWAY_ENVIRONMENT_ID && process.env.RAILWAY_VOLUME_MOUNT_PATH !== path.dirname(archivo)) {
    throw new Error('Monta el volumen persistente de Railway en el directorio de DB_STORAGE.');
  }
}

async function prepararValidacion() {
  await sequelize.transaction(async (transaction) => {
    const cuentas = await Usuario.findAll({ transaction });
    if (cuentas.some((cuenta) => cuenta.rol !== 'ADMIN' &&
        !participantes.some(({ nombre, cedula }) => cuenta.nombre === nombre && cuenta.cedula === cedula))) {
      throw new Error('La base de validación contiene usuarios ajenos a la prueba.');
    }

    const pendientes = participantes.filter(({ cedula }) => !cuentas.some((cuenta) => cuenta.cedula === cedula));
    if (!pendientes.length) return;

    const claves = pendientes.map(({ nombre }) => process.env[`FINORA_PASSWORD_${nombre}`] || '');
    if (claves.some((clave) => Buffer.byteLength(clave) < 16 || Buffer.byteLength(clave) > 72) ||
        new Set(claves).size !== claves.length || claves.includes(process.env.ADMIN_INICIAL_PASSWORD)) {
      throw new Error('Define contraseñas distintas de 16 a 72 bytes para las cuentas de validación pendientes.');
    }

    const [tipoEgreso] = await TipoEgreso.findOrCreate({ where: { descripcion: 'Gasto' }, transaction });
    const [renglon] = await Renglon.findOrCreate({ where: { descripcion: 'Alimentación' }, transaction });
    const [pago] = await TipoPago.findOrCreate({ where: { descripcion: 'Efectivo' }, transaction });
    await Egreso.findOrCreate({
      where: { descripcion: 'Alimentación', tipoEgresoId: tipoEgreso.id, renglonId: renglon.id },
      defaults: { tipoPagoDefectoId: pago.id },
      transaction,
    });
    const [tipoIngreso] = await TipoIngreso.findOrCreate({ where: { descripcion: 'Ingreso de prueba' }, transaction });
    const [ingreso] = await Ingreso.findOrCreate({
      where: { descripcion: 'Ingreso ficticio inicial', tipoIngresoId: tipoIngreso.id },
      transaction,
    });
    const fechaTransaccion = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Santo_Domingo' }).format(new Date());

    for (const [indice, { nombre, cedula, saldo }] of pendientes.entries()) {
      const usuario = await Usuario.create({
        nombre, cedula, password: await bcrypt.hash(claves[indice], 12), tipoPersona: 'FISICA', rol: 'USUARIO',
      }, { transaction });
      await Transaccion.create({
        numero: `VALIDACION-${nombre}`, tipo: 'INGRESO', usuarioId: usuario.id, ingresoId: ingreso.id,
        tipoPagoId: pago.id, fechaTransaccion, monto: saldo,
      }, { transaction });
    }
  });
}

module.exports = { comprobarBaseValidacion, prepararValidacion };
