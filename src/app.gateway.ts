import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayInit,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';

@WebSocketGateway({
  path: '/socket.io/', // reafirma o path
  cors: true,
})
export class AppGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(AppGateway.name);
  private pod = process.env.HOSTNAME || 'unknown';

  afterInit() {
    this.logger.log(`Gateway inicializado no pod ${this.pod}`);
  }

  handleConnection(client: Socket) {
    this.logger.log(`Conexão: id=${client.id} | addr=${client.handshake.address} | pod=${this.pod}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Desconexão: id=${client.id} | pod=${this.pod}`);
  }

  @SubscribeMessage('ping')
  handlePing(@ConnectedSocket() client: Socket) {
    this.logger.debug(`PING recebido de ${client.id} no pod ${this.pod}`);
    client.emit('pong', { pod: this.pod, ts: new Date().toISOString() });
  }

  @SubscribeMessage('broadcast')
  handleBroadcast(@MessageBody() payload: any) {
    this.logger.log(`Broadcast recebido no pod ${this.pod}: ${JSON.stringify(payload)}`);
    this.server.emit('broadcast_response', { payload, pod: this.pod, ts: new Date().toISOString() });
  }
}
