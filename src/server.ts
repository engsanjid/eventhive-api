import app from './app';
import { initDatabaseSchema, pool } from './config/db';
import { env } from './config/env';

const startServer = async (): Promise<void> => {
  try {
    await initDatabaseSchema();
    const server = app.listen(env.port, () => {
      console.log(`EventHive API server running on port ${env.port}`);
    });

    const shutdown = async (signal: string): Promise<void> => {
      console.log(`Received ${signal}. Shutting down gracefully...`);
      server.close(async () => {
        await pool.end();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => void shutdown('SIGINT'));
    process.on('SIGTERM', () => void shutdown('SIGTERM'));
  } catch (err) {
    console.error('Failed to start EventHive API server:', err);
    process.exit(1);
  }
};

void startServer();
