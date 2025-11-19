import { io } from "socket.io-client";

const URL = "http://websocket.testes.sslip.io";
const CLIENTS = 1; // quantidade de conexões simultâneas

const clients = [];

for (let i = 0; i < CLIENTS; i++) {
  const socket = io(URL, {
    transports: ["websocket"],
    reconnection: false,
  });

  socket.on("connect", () => {
    console.log(`[${i}] Conectado - ID: ${socket.id}`);
    // Depois de 5 segundos, o cliente envia broadcast
      setInterval(() => {
        console.log(`\n📢 Cliente ${i} enviando broadcast...\n`);
        socket.emit("broadcast", `Broadcast enviado por cliente ${i} às ${new Date().toISOString()}`);
      }, 5000);

    // Envia "ping" ao servidor
    socket.emit("ping");
  });

  socket.on("pong", (msg) => {
    console.log(`[${i}] Pong ->`, msg);
  });

  socket.on("broadcast_response", (msg) => {
    console.log(`[${i}] Broadcast ->`, msg);
  });

  socket.on("disconnect", (reason) => {
    console.log(`[${i}] Desconectado -`, reason);
  });

  clients.push(socket);
}
