import { env } from './config/env.js';
import { runMigrations } from './database/migrate.js';
import { seedDatabase } from './database/seed.js';
import app from './app.js';

async function boot() {
  await runMigrations();
  await seedDatabase();
  app.listen(env.PORT, () => {
    console.log(`Climantra CMS API listening on http://localhost:${env.PORT}`);
  });
}

boot().catch((err) => {
  console.error('Failed to start Climantra CMS server:', err);
  process.exit(1);
});
