'use strict';

const bcrypt = require('bcryptjs');
const { Usuario } = require('./models');
const { compactarIdentificador, esIdentificadorValido } = require('./utils/validators');

async function prepararAdministrador() {
  const existente = await Usuario.findOne({ where: { rol: 'ADMIN', estado: 'ACTIVO' } });
  if (existente) return;

  const cedula = process.env.ADMIN_INICIAL_IDENTIFICADOR?.trim();
  const password = process.env.ADMIN_INICIAL_PASSWORD || '';
  const tipoPersona = compactarIdentificador(cedula).length === 9 ? 'JURIDICA' : 'FISICA';
  const bytes = Buffer.byteLength(password);
  if (!esIdentificadorValido(cedula, tipoPersona) || bytes < 16 || bytes > 72) {
    throw new Error('Configura ADMIN_INICIAL_IDENTIFICADOR y ADMIN_INICIAL_PASSWORD (16 a 72 bytes) para crear el primer administrador.');
  }

  const [usuario] = await Usuario.findOrCreate({
    where: { cedula },
    defaults: {
      nombre: 'Administrador',
      password: await bcrypt.hash(password, 12),
      tipoPersona,
      rol: 'ADMIN',
      estado: 'ACTIVO',
    },
  });
  if (usuario.rol !== 'ADMIN' || usuario.estado !== 'ACTIVO') {
    throw new Error('El identificador inicial pertenece a una cuenta que no es un administrador activo.');
  }
}

module.exports = { prepararAdministrador };
