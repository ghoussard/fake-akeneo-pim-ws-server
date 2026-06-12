const http = require('http');
const {Server} = require('socket.io');

const PORT = process.env.PORT || 3000;

const httpServer = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/auth') {
    let body = '';
    req.on('data', c => (body += c));
    req.on('end', () => {
      const u = JSON.parse(body || '{}');
      // mock "JWT": just base64 the identity so the socket layer can echo it back
      const token = Buffer.from(
        JSON.stringify({
          username: u.username,
          firstName: u.firstName,
          lastName: u.lastName,
          avatar: u.avatar,
        })
      ).toString('base64');
      console.log(`[auth] issued token for ${u.username} (tenant ${u.tenantId})`);
      res.writeHead(200, {'Content-Type': 'text/plain'});
      res.end(token);
    });
    return;
  }
  res.writeHead(404).end();
});

const io = new Server(httpServer, {cors: {origin: '*'}});

// one dynamic namespace per tenant (e.g. /srnt-dev)
io.of(/^\/.+$/).on('connection', socket => {
  try {
    socket.data.user = JSON.parse(Buffer.from(socket.handshake.auth?.token || '', 'base64').toString());
  } catch {
    socket.data.user = {username: 'unknown'};
  }
  console.log(`[${socket.nsp.name}] connected: ${socket.data.user.username}`);

  const broadcast = room => {
    const ids = [...(socket.nsp.adapter.rooms.get(room) || [])];
    const users = ids.map(id => socket.nsp.sockets.get(id)?.data.user).filter(Boolean);
    socket.nsp.to(room).emit('updated_roommates', users);
    console.log(`[${socket.nsp.name}] room ${room} -> ${users.map(u => u.username).join(', ') || '(empty)'}`);
  };

  socket.on('roommate_joined', p => {
    const r = JSON.stringify(p);
    socket.join(r);
    broadcast(r);
  });
  socket.on('roommate_left', p => {
    const r = JSON.stringify(p);
    socket.leave(r);
    broadcast(r);
  });
  socket.on('disconnecting', () => {
    [...socket.rooms].filter(r => r !== socket.id).forEach(r => setTimeout(() => broadcast(r), 0));
  });
});

httpServer.listen(PORT, () => console.log(`mock realtime server on :${PORT}`));
