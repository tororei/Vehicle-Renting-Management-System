// Auth/otp/otp.controller.ts
import { sendOTPService, verifyOTPService, resendOTPService } from './otp.service.js';

export const sendOTP = async (c: any) => {
    try {
        const body = await c.req.json();
        const { email } = body;

        if (!email) {
            return c.json({ 
                success: false, 
                message: 'Email is required' 
            }, 400);
        }

        const result = await sendOTPService(email);
        
        if (result.success) {
            return c.json({
                success: true,
                message: result.message,
                ...(process.env.NODE_ENV === 'development' && { debugOtp: result.otp })
            });
        } else {
            return c.json({
                success: false,
                message: result.message
            }, 400);
        }
    } catch (error) {
        console.error('Error in sendOTP controller:', error);
        return c.json({
            success: false,
            message: 'Internal server error'
        }, 500);
    }
};

export const verifyOTP = async (c: any) => {
    try {
        const body = await c.req.json();
        const { email, otp } = body;

        if (!email || !otp) {
            return c.json({
                success: false,
                message: 'Email and OTP are required'
            }, 400);
        }

        const result = await verifyOTPService(email, otp);
        
        if (result.success) {
            return c.json({
                success: true,
                message: result.message,
                bookingVerified: true
            });
        } else {
            return c.json({
                success: false,
                message: result.message
            }, 400);
        }
    } catch (error) {
        console.error('Error in verifyOTP controller:', error);
        return c.json({
            success: false,
            message: 'Internal server error'
        }, 500);
    }
};

export const resendOTP = async (c: any) => {
    try {
        const body = await c.req.json();
        const { email } = body;

        if (!email) {
            return c.json({
                success: false,
                message: 'Email is required'
            }, 400);
        }

        const result = await resendOTPService(email);
        
        if (result.success) {
            return c.json({
                success: true,
                message: result.message,
                ...(process.env.NODE_ENV === 'development' && { debugOtp: result.otp })
            });
        } else {
            return c.json({
                success: false,
                message: result.message
            }, 400);
        }
    } catch (error) {
        console.error('Error in resendOTP controller:', error);
        return c.json({
            success: false,
            message: 'Internal server error'
        }, 500);
    }
};