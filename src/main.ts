import { config } from 'dotenv';
config();

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { RedisIoAdapter } from './socket';
import { Logger } from '@nestjs/common';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);

  logger.log('🚀 Iniciando aplicação NestJS');

  const redisAdapter = new RedisIoAdapter(app);
  logger.log('🔌 Conectando Redis Adapter...');
  await redisAdapter.connectToRedis();

  logger.log('⚙️  Aplicando WebSocket Adapter (Redis)');
  app.useWebSocketAdapter(redisAdapter);

  // opcional: habilitar cors para testes
  app.enableCors();

  const port = +(process.env.PORT || 3000);
  await app.listen(port);
  logger.log(`🟢 Servidor ouvindo na porta ${port} - PID: ${process.pid}`);
}
bootstrap().catch(err => {
  // se falhar aqui, loga tudo e sai
  // eslint-disable-next-line no-console
  console.error('❌ Erro no bootstrap:', err);
  process.exit(1);
});
