const express = require('express');
const { notFound, errorHandler } = require('./errors');
const authRouter = require('./routes/auth');
const roomsRouter = require('./routes/rooms');
const reservationsRouter = require('./routes/reservations');

const app = express();
app.use(express.json({ limit: '10kb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/rooms', roomsRouter);
app.use('/api/auth', authRouter);
app.use('/api/reservations', reservationsRouter);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
