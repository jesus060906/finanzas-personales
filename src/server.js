'use strict';

const app = require('./app');
const { sequelize } = require('./models');
const { seed } = require('./seed');
const { prepararAdministrador } = require('./admin-inicial');
const { prepararValidacion, comprobarBaseValidacion } = require('./validacion-externa');

const PORT = process.env.PORT || 3000;
const validacionExterna = process.env.FINORA_VALIDACION_EXTERNA === 'true';

async function iniciar() {
  if (validacionExterna) comprobarBaseValidacion();
  await sequelize.authenticate();
  await sequelize.sync({ alter: false });
  if (process.env.NODE_ENV === 'production') {
    await prepararAdministrador();
    if (validacionExterna) await prepararValidacion();
  } else {
    await seed();
  }
  app.listen(PORT, () => {
    console.log(`Sistema de Finanzas Personales corriendo en http://localhost:${PORT}`);
  });
}

iniciar().catch((err) => {
  console.error('Error al iniciar el sistema:', err);
  process.exit(1);
});
