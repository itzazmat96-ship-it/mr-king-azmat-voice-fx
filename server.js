const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'online', service: 'MR KING AZMAT VOICE FX' });
});

io.on('connection', (socket) => {
  socket.on('join-room', (roomCode, reply) => {
    const room = String(roomCode || '').trim();

    if (!/^[a-zA-Z0-9-]{6,32}$/.test(room)) {
      return reply?.({ ok: false, error: 'Invalid room code' });
    }

    if (socket.data.callRoom) {
      return reply?.({ ok: false, error: 'Leave your current room first' });
    }

    const members = io.sockets.adapter.rooms.get(room);
    const existingCount = members ? members.size : 0;

    if (existingCount >= 2) {
      return reply?.({ ok: false, error: 'Room is full' });
    }

    socket.join(room);
    socket.data.callRoom = room;

    reply?.({ ok: true });

    if (existingCount === 1) {
      socket.to(room).emit('peer-joined');
    }
  });

  socket.on('signal', (packet) => {
    const room = socket.data.callRoom;
    if (!room || !packet || typeof packet !== 'object') return;

    if (!['offer', 'answer', 'ice-candidate'].includes(packet.type)) return;

    socket.to(room).emit('signal', {
      type: packet.type,
      data: packet.data
    });
  });

  socket.on('leave-room', () => {
    const room = socket.data.callRoom;
    if (!room) return;

    socket.to(room).emit('peer-left');
    socket.leave(room);
    delete socket.data.callRoom;
  });

  socket.on('disconnect', () => {
    const room = socket.data.callRoom;
    if (room) socket.to(room).emit('peer-left');
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, '0.0.0.0', () => {
  console.log(`VOICE SIGNAL SERVER RUNNING ON PORT ${PORT}`);
});
