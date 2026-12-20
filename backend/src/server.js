import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { testConnection } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import registrationRoutes from './routes/registrationRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(
  cors({
    origin: process.env.CLIENT_URL ? process.env.CLIENT_URL.split(',').map((u) => u.trim()) : true,
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));

// API Health Check
app.get('/api/health', async (_req, res) => {
  try {
    const db = await testConnection();
    res.json({
      success: true,
      message: 'Eventra API is running.',
      database: db.db_name,
      timestamp: db.current_time,
    });
  } catch (err) {
    res.status(503).json({
      success: false,
      message: 'API is running, but PostgreSQL connection failed.',
      error: err.message,
    });
  }
});

// Mount REST API Routes
app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/registrations', registrationRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Eventra API server listening on http://localhost:${PORT}`);
  testConnection()
    .then((db) => console.log(`Connected to PostgreSQL database: ${db.db_name}`))
    .catch((err) =>
      console.warn(`PostgreSQL not connected yet (${err.message}). Check backend/.env and ensure event_management DB exists.`)
    );
});
