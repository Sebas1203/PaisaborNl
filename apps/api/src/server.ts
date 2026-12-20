// Punto de entrada: lee la configuración, arranca el servidor y lo cierra con orden.
import { crearApp } from './app.js';
import { leerConfig } from './config.js';

const config = leerConfig();
const app = await crearApp(config);

// Coolify/Docker envían SIGTERM al redesplegar: se terminan las peticiones en curso y se cierra la base
for (const senal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(senal, async () => {
    app.log.info(`${senal} recibido, cerrando la API`);
    await app.close();
    process.exit(0);
  });
}

await app.listen({ port: config.PORT, host: config.HOST });
