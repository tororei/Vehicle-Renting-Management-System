// Auth/otp/otp.routes.js
import { Hono } from 'hono';
import { sendOTP, verifyOTP, resendOTP } from './otp.controller.js';

const otpRoutes = new Hono();

// Send OTP endpoint
otpRoutes.post('/send-otp', sendOTP);

// Verify OTP endpoint
otpRoutes.post('/verify-otp', verifyOTP);

// Resend OTP endpoint
otpRoutes.post('/resend-otp', resendOTP);

export default otpRoutes;