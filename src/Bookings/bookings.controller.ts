import { type Context } from "hono"
import * as bookingService from "./bookings.service.js"

interface CreateBookingBody {
    user_id: number;
    vehicle_id: number;
    booking_date: string;
    return_date: string;
    total_amount: number;
    booking_status?: string;
}

interface VerifyOTPBody {
    user_id: number;
    otp_code: string;
}

interface ResendOTPBody {
    user_id: number;
}

interface UpdateBookingBody {
    user_id?: number;
    vehicle_id?: number;
    booking_date?: string;
    return_date?: string;
    total_amount?: number;
    booking_status?: string;
}

interface UpdateBookingStatusBody {
    booking_status: string;
}

export const getAllBookings = async (c: Context) => {
    try {
        const bookings = await bookingService.getAllBookingsService();
        if (bookings.length === 0) {
            return c.json({ message: 'No bookings found' }, 404);
        }
        return c.json(bookings);
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
        console.error('Error fetching bookings:', errorMessage);
        return c.json({ error: 'Failed to fetch bookings' }, 500);
    }
}

// Get booking by ID
export const getBookingById = async (c: Context) => {
    const booking_id = parseInt(c.req.param('booking_id'))
    try {
        const result = await bookingService.getBookingByIdService(booking_id);
        if (result === null) {
            return c.json({ error: 'Booking not found' }, 404);
        }
        return c.json(result);
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
        console.error('Error fetching booking:', errorMessage);
        return c.json({ error: 'Failed to fetch booking' }, 500);
    }
}

// Get bookings by user ID
export const getBookingsByUserId = async (c: Context) => {
    const user_id = parseInt(c.req.param('user_id'))
    try {
        const result = await bookingService.getBookingsByUserIdService(user_id);
        if (result.length === 0) {
            return c.json({ message: 'No bookings found for this user' }, 404);
        }
        return c.json(result);
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
        console.error('Error fetching user bookings:', errorMessage);
        return c.json({ error: 'Failed to fetch user bookings' }, 500);
    }
}

// Get bookings by status
export const getBookingsByStatus = async (c: Context) => {
    const booking_status = c.req.param('booking_status')
    try {
        const result = await bookingService.getBookingsByStatusService(booking_status);
        if (result.length === 0) {
            return c.json({ message: `No bookings found with status: ${booking_status}` }, 404);
        }
        return c.json(result);
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
        console.error('Error fetching bookings by status:', errorMessage);
        return c.json({ error: 'Failed to fetch bookings by status' }, 500);
    }
}

// Create new booking - FIXED VERSION
export const createBooking = async (c: Context) => {
    try {
        const body = await c.req.json() as CreateBookingBody;
        
        console.log('🔍 DEBUG - Backend received booking data:', body);

        // Validate required fields
        const requiredFields = ['user_id', 'vehicle_id', 'booking_date', 'return_date', 'total_amount'];
        const missingFields = requiredFields.filter(field => 
            body[field as keyof CreateBookingBody] === undefined || 
            body[field as keyof CreateBookingBody] === null
        );
        
        if (missingFields.length > 0) {
            console.log('❌ Missing required fields:', missingFields);
            return c.json({ error: `Missing required fields: ${missingFields.join(', ')}` }, 400);
        }

        console.log('✅ All required fields present, calling createBookingService...');

        const result = await bookingService.createBookingService(
            body.user_id,
            body.vehicle_id,
            body.booking_date,
            body.return_date,
            body.total_amount,
            body.booking_status || 'Pending Verification'
        );
        
        if (result.success) {
            console.log('✅ Booking created successfully in service, returning response');
            return c.json({ 
                message: result.message,
                booking_id: result.booking_id,
                status: 'otp_required',
                next_step: 'verify_otp'
            }, 201);
        } else {
            console.log('❌ Booking service returned failure:', result.message);
            return c.json({ error: result.message }, 500);
        }
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
        const errorStack = error instanceof Error ? error.stack : 'No stack trace';
        console.error('❌ Error in createBooking controller:', errorMessage);
        console.error('❌ Error details:', {
            message: errorMessage,
            stack: errorStack
        });
        return c.json({ error: 'Failed to create booking' }, 500);
    }
}

// Verify OTP endpoint
export const verifyOTP = async (c: Context) => {
    const body = await c.req.json() as VerifyOTPBody;
    
    try {
        const result = await bookingService.verifyBookingOTPService(
            body.user_id,
            body.otp_code
        );
        
        if (result.success) {
            return c.json({ 
                message: result.message,
                status: 'booking_confirmed'
            }, 200);
        } else {
            return c.json({ error: result.message }, 400);
        }
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
        console.error('Error verifying OTP:', errorMessage);
        return c.json({ error: 'Failed to verify OTP' }, 500);
    }
}

// Resend OTP endpoint
export const resendOTP = async (c: Context) => {
    const body = await c.req.json() as ResendOTPBody;
    
    try {
        const result = await bookingService.sendBookingOTPService(body.user_id);
        
        if (result.success) {
            return c.json({ 
                message: result.message,
                status: 'otp_resent'
            }, 200);
        } else {
            return c.json({ error: result.message }, 400);
        }
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
        console.error('Error resending OTP:', errorMessage);
        return c.json({ error: 'Failed to resend OTP' }, 500);
    }
}

// Update booking
export const updateBooking = async (c: Context) => {
    const booking_id = Number(c.req.param('booking_id'))
    const body = await c.req.json() as UpdateBookingBody;
    try {
        // Check if booking exists
        const checkIfExists = await bookingService.getBookingByIdService(booking_id);
        if (checkIfExists === null) {
            return c.json({ error: 'Booking not found' }, 404);
        }
        
        const result = await bookingService.updateBookingService(
            booking_id,
            body.user_id || checkIfExists.user_id,
            body.vehicle_id || checkIfExists.vehicle_id,
            body.booking_date || checkIfExists.booking_date,
            body.return_date || checkIfExists.return_date,
            body.total_amount || checkIfExists.total_amount,
            body.booking_status || checkIfExists.booking_status
        );
        
        if (result === "Failed to update booking") {
            return c.json({ error: result }, 500);
        }
        return c.json({ message: result }, 200);
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
        console.error('Error updating booking:', errorMessage);
        return c.json({ error: 'Failed to update booking' }, 500);
    }
}

// Update booking status
export const updateBookingStatus = async (c: Context) => {
    const booking_id = Number(c.req.param('booking_id'))
    const body = await c.req.json() as UpdateBookingStatusBody;
    try {
        // Check if booking exists
        const checkIfExists = await bookingService.getBookingByIdService(booking_id);
        if (checkIfExists === null) {
            return c.json({ error: 'Booking not found' }, 404);
        }
        
        const result = await bookingService.updateBookingStatusService(
            booking_id,
            body.booking_status
        );
        
        if (result === "Failed to update booking status") {
            return c.json({ error: result }, 500);
        }
        return c.json({ message: result }, 200);
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
        console.error('Error updating booking status:', errorMessage);
        return c.json({ error: 'Failed to update booking status' }, 500);
    }
}

// Cancel booking
export const cancelBooking = async (c: Context) => {
    const booking_id = Number(c.req.param('booking_id'))
    try {
        // Check if booking exists
        const checkIfExists = await bookingService.getBookingByIdService(booking_id);
        if (checkIfExists === null) {
            return c.json({ error: 'Booking not found' }, 404);
        }
        
        const result = await bookingService.cancelBookingService(booking_id);
        
        if (result === "Failed to cancel booking") {
            return c.json({ error: result }, 500);
        }
        return c.json({ message: result }, 200);
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
        console.error('Error cancelling booking:', errorMessage);
        return c.json({ error: 'Failed to cancel booking' }, 500);
    }
}

// Delete booking
export const deleteBooking = async (c: Context) => {
    const booking_id = parseInt(c.req.param('booking_id'))
    
    try {
        // Check if booking exists
        const check = await bookingService.getBookingByIdService(booking_id);
        if (check === null) {
            return c.json({ error: 'Booking not found' }, 404);
        }
        
        // Delete booking
        const result = await bookingService.deleteBookingService(booking_id);
        if (result === "Failed to delete booking") {
            return c.json({ error: result }, 500);
        }
        return c.json({ message: result }, 200);
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
        console.error('Error deleting booking:', errorMessage);
        return c.json({ error: 'Failed to delete booking' }, 500);
    }
}