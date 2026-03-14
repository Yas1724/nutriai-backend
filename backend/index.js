import express from 'express';
import { connectToDatabase } from './database/connectionToDatabase.js';
import dotenv from "dotenv";
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

import authRoutes      from './routes/auth-route.js';
import profileRoutes   from './routes/profile-route.js';
import nutritionRoutes from './routes/nutrition-route.js';
import foodLogRoutes   from './routes/foodLog-route.js';
import shareRoutes     from './routes/share-route.js';

dotenv.config();

const app = express();

// ── Security headers
app.use(helmet());

// ── CORS
app.use(cors({
  origin: process.env.CLIENT_URL || 'https://nutriai-frontend-xi.vercel.app/',
  credentials: true,
}));

// ── Body size limit (prevent large payload attacks)
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(cookieParser());

// ── Rate limiting (production only)
if (process.env.NODE_ENV === "production") {
  const globalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: "Too many requests, please try again later." },
  });

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: "Too many attempts, please try again in 15 minutes." },
  });

  app.use(globalLimiter);
  app.use('/api/auth/login',           authLimiter);
  app.use('/api/auth/signup',          authLimiter);
  app.use('/api/auth/forgot-password', authLimiter);
  app.use('/api/auth/reset-password',  authLimiter);
  app.use('/api/auth/verify-email',    authLimiter);
}

// ── Routes
app.use('/api/auth',      authRoutes);
app.use('/api/profile',   profileRoutes);
app.use('/api/nutrition', nutritionRoutes);
app.use('/api/food-log',  foodLogRoutes);
app.use('/api/share',     shareRoutes);

app.get('/', (req, res) => res.json({ status: "NutriAi API running" }));

// ── Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: "Internal server error" });
});

// ── Start
connectToDatabase()
  .then(() => {
    app.listen(3000, () => console.log("Server running on port 3000"));
  })
  .catch(err => {
    console.error("Failed to connect to database:", err);
    process.exit(1);
  });