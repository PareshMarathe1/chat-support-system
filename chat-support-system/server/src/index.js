import 'dotenv/config';
import express from 'express';
import http from 'http';
import helmet from 'helmet';
import cors from 'cors';
import { Server as SocketIOServer } from 'socket.io';
import { logger } from './utils/logger.js';
import { httpLogger } from './middlewares/logger.js';
import { auth } from './middlewares/auth.js';
import { notFound, errorHandler } from './middlewares/error.js';
import { startSessionRouter } from './routes/startSession.js';
import { messagesRouter } from './routes/messages.js';
import { healthRouter } from './routes/health.js';
import { chatStore } from './services/chatStore.js';

const app = express();
const server = http.createServer(app);

const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',')
  : ['http://localhost:4000','http://localhost:5173'];

const io = new SocketIOServer(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST']
  }
});

// Middlewares
app.use(helmet());
app.use(cors({ origin: allowedOrigins }));
app.use(express.json());
app.use(httpLogger);

// Routes (protect business routes with API key)
app.use('/api', auth, startSessionRouter);
app.use('/api', auth, messagesRouter);
app.use('/api', healthRouter); // health can be open or protected; keeping open for simplicity

app.use(notFound);
app.use(errorHandler);

// Socket.io auth (simple API key check via handshake auth)
io.use((socket, next) => {
  const apiKey = socket.handshake.auth?.apiKey;
  if (!apiKey || apiKey !== process.env.API_KEY) {
    return next(new Error('Unauthorized'));
  }
  next();
});

io.on('connection', (socket) => {
  logger.info('Socket connected', { id: socket.id });

  // Join room for a session
  socket.on('join', ({ sessionId, role, name }) => {
    const sess = chatStore.getSession(sessionId);
    if (!sess || !sess.active) {
      return socket.emit('error', { error: 'Invalid or inactive session' });
    }
    if (!['user', 'agent'].includes(role)) {
      return socket.emit('error', { error: 'Invalid role' });
    }
    socket.join(sessionId);
    logger.info('Socket joined room', { sessionId, role, socketId: socket.id, name });
    socket.emit('joined', { sessionId, role });
    io.to(sessionId).emit('system', { text: `${name || role} joined`, timestamp: new Date().toISOString() });
  });

  // Handle messages
  socket.on('message', ({ sessionId, sender, text }) => {
    const sess = chatStore.getSession(sessionId);
    if (!sess || !sess.active) {
      return socket.emit('error', { error: 'Invalid or inactive session' });
    }
    if (!['user', 'agent'].includes(sender)) {
      return socket.emit('error', { error: 'Invalid sender' });
    }
    const msg = chatStore.addMessage(sessionId, { sender, text });
    logger.info('Message', { sessionId, sender, text });
    io.to(sessionId).emit('message', msg);
  });

  socket.on('end-session', ({ sessionId }) => {
    const ok = chatStore.endSession(sessionId);
    if (ok) {
      io.to(sessionId).emit('system', { text: 'Session ended', timestamp: new Date().toISOString() });
      logger.info('Session ended via socket', { sessionId });
    } else {
      socket.emit('error', { error: 'Unable to end session' });
    }
  });

  socket.on('disconnect', (reason) => {
    logger.info('Socket disconnected', { id: socket.id, reason });
  });
});

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  logger.info(`Server running on port ${PORT}`);
});
