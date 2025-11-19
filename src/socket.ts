import { IoAdapter } from '@nestjs/platform-socket.io';
import { INestApplication, Logger } from '@nestjs/common';
import { createAdapter } from '@socket.io/redis-adapter';
import { createClient, RedisClientType } from 'redis';
import { ServerOptions, Server } from 'socket.io';

const redisHost = process.env.REDIS_HOST || 'redis';
const redisPort = +(process.env.REDIS_PORT || '6379');

export class RedisIoAdapter extends IoAdapter {
  private readonly logger = new Logger(RedisIoAdapter.name);
  private adapter: ReturnType<typeof createAdapter>;
  private pubClient: RedisClientType;
  private subClient: RedisClientType;

  constructor(app: INestApplication) {
    super(app);
    this.logger.log('RedisIoAdapter instanciado');
  }

  async connectToRedis(): Promise<void> {
    this.logger.log(`🔌 Conectando ao Redis em redis://${redisHost}:${redisPort}`);

    this.pubClient = createClient({ url: `redis://${redisHost}:${redisPort}` });
    this.subClient = this.pubClient.duplicate();

    this.pubClient.on('error', (err) => this.logger.error('Redis PUB error', err));
    this.subClient.on('error', (err) => this.logger.error('Redis SUB error', err));

    this.pubClient.on('connect', () => this.logger.log('🟢 Redis PUB conectado'));
    this.subClient.on('connect', () => this.logger.log('🟢 Redis SUB conectado'));

    try {
      this.logger.log('⏳ Conectando PUB client...');
      await this.pubClient.connect();
      this.logger.log('✅ PUB client conectado');

      this.logger.log('⏳ Conectando SUB client...');
      await this.subClient.connect();
      this.logger.log('✅ SUB client conectado');

      this.adapter = createAdapter(this.pubClient, this.subClient);
      this.logger.log('🔁 Redis adapter criado com sucesso');
    } catch (err) {
      this.logger.error('❌ Falha ao conectar Redis', err as any);
      throw err;
    }
  }

  createIOServer(port: number, options?: ServerOptions): Server {
    this.logger.log(`🚀 Criando Socket.IO server (port=${port})`);

    const server = super.createIOServer(port, {
      path: '/socket.io/', // <<-- garantir path explícito
      cors: {
        origin: '*', // ajustar conforme necessário
      },
      ...options,
    }) as Server;

    if (!this.adapter) {
      this.logger.warn('⚠️ Adapter Redis não inicializado ainda — criando servidor sem adapter');
    } else {
      server.adapter(this.adapter);
      this.logger.log('🔌 Redis adapter anexado ao Socket.IO server');
    }

    // logs de conexões para debugar
    server.on('connection', (socket) => {
      this.logger.log(`🟢 Cliente conectado: id=${socket.id}, addr=${socket.handshake.address}`);
      this.logger.debug('Handshake headers:', socket.handshake.headers);

      socket.on('disconnect', (reason) => {
        this.logger.warn(`🔴 Cliente desconectado: id=${socket.id}, reason=${reason}`);
      });

      socket.on('error', (err) => {
        this.logger.error(`Socket error (${socket.id}):`, err as any);
      });

      socket.on('ping', () => {
        this.logger.debug(`📩 Ping recebido de ${socket.id}`);
        socket.emit('pong', { from: process.env.HOSTNAME || 'local', ts: new Date().toISOString() });
      });
    });

    server.on('error', (err) => this.logger.error('Socket.IO server error', err as any));

    return server;
  }
}
