import { serve } from '@hono/node-server';
import { Hono } from 'hono';
import { logger } from 'hono/logger';
import { prometheus } from '@hono/prometheus';
import { cors } from 'hono/cors';
import userRoutes from './Users/User.routes.js';
import authRoutes from './Auth/auth.routes.js';
import initDatabaseConnection from './db/config.js';
import vehicleSpecRoutes from './VehicleSpecification/VehicleSpec.routes.js'
import vehicleRoutes from './Vehicle/vehicle.routes.js';
import bookingRoutes from './Bookings/bookings.route.js';
import paymentRoutes from './payments/Payment.routes.js';
import supportRoutes from './CustomerSupport/CustomerSupport.routes.js'

// Import the new OTP routes
import otpRoutes from './Auth/otp/otp.routes.js';

const app = new Hono();

// Apply CORS middleware - FIXED: Added PATCH method
app.use('*', cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173'], 
  credentials: true,
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'], // ✅ Added PATCH here
  allowHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  exposeHeaders: ['Content-Length', 'X-Request-Id'],
  maxAge: 86400, 
}));

// Apply logger middleware
app.use('*', logger());

const {printMetrics, registerMetrics} =  prometheus()

app.use('*', registerMetrics); //prometheus to monitor metrics
app.get('/metrics', printMetrics); //endpoint to expose metrics

// Health check endpoint
app.get('/health', (c) => {
  return c.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    service: 'Vehicle Rental API'
  });
});

// Root endpoint
app.get('/', (c) => {
  return c.json({
    message: 'Vehicle Rental Management System API',
    documentation: 'Visit /api for available endpoints',
    status: 'running',
    version: '1.0.0'
  });
});

// Mount API routes
app.route('/api/auth', authRoutes);  
app.route('/api/users', userRoutes);  
app.route('/api', vehicleSpecRoutes)
app.route('/api', vehicleRoutes)
app.route('/api', bookingRoutes)

// FIXED: Mount payment routes correctly at /api/payments
app.route('/api/payments', paymentRoutes);

app.route('/api', supportRoutes)

// Add the new OTP routes
app.route('/api/auth', otpRoutes);

// Global error handler
app.onError((err, c) => {
  console.error('Server Error:', err);
  return c.json({
    success: false,
    message: 'Internal server error',
    error: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  }, 500);
});

// 404 handler
app.notFound((c) => {
  return c.json({
    success: false,
    message: 'Route not found',
    path: c.req.path,
    available_endpoints: [
      '/api/auth/*',
      '/api/users/*',
      '/api/vehicles/*',
      '/api/bookings/*',
      '/api/payments/*'
    ]
  }, 404);
});

const port = Number(process.env.PORT) || 3000;

// Initialize database first, then start server
initDatabaseConnection()
  .then(() => {
    serve({
      fetch: app.fetch,
      port
    }, (info) => {
      console.log(`🚗 Vehicle Rental Server is running on http://localhost:${info.port}`);
      console.log(`🌐 CORS enabled for: http://localhost:5173`);
      console.log(`📊 Metrics available at: http://localhost:${info.port}/metrics`);
      console.log(`❤️  Health check: http://localhost:${info.port}/health`);
      console.log(`💳 Payment endpoints available at: /api/payments/*`);
      console.log(`🔐 OTP endpoints available at: /api/auth/send-otp, /api/auth/verify-otp, /api/auth/resend-otp`);
      console.log(`🔄 PATCH method enabled for all routes`);
    });
  })
  .catch((error) => {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  });

export default app;