import { getDbPool } from "../db/config.js"
import { sendNotificationEmail } from "../mailer/mailer.js" 

// Memory storage for OTPs 
const otpStorage = new Map();

// Generate random OTP (6 digits)
const generateOTP = (): string => {
    return Math.floor(100000 + Math.random() * 900000).toString();
}

// Helper function to get user details
const getUserByIdService = async (user_id: number) => {
    const db = await getDbPool();
    const result = await db.request()
        .input('user_id', user_id)
        .query('SELECT first_name, last_name, email FROM Users WHERE user_id = @user_id');
    return result.recordset[0] || null;
}

// Helper function to get vehicle details with specification
const getVehicleWithDetailsService = async (vehicle_id: number) => {
    const db = await getDbPool();
    const result = await db.request()
        .input('vehicle_id', vehicle_id)
        .query(`
            SELECT 
                v.*,
                vs.manufacturer,
                vs.model,
                vs.year,
                vs.color,
                vs.fuel_type,
                vs.transmission,
                vs.seating_capacity,
                vs.features
            FROM Vehicles v
            INNER JOIN VehicleSpecification vs ON v.vehicle_spec_id = vs.vehicleSpec_id
            WHERE v.vehicle_id = @vehicle_id
        `);
    return result.recordset[0] || null;
}

// Send OTP Email
const sendOTPEmail = async (email: string, userName: string, otp: string) => {
    const subject = '🔐 Your Verification Code - Vehicle Rental';
    const htmlMessage = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #7c3aed; color: white; padding: 25px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f8fafc; padding: 25px; border-radius: 0 0 10px 10px; }
        .otp-code { font-size: 32px; font-weight: bold; color: #7c3aed; text-align: center; letter-spacing: 8px; margin: 20px 0; }
        .footer { text-align: center; margin-top: 25px; padding-top: 20px; border-top: 1px solid #e5e7eb; color: #6b7280; }
        .timer { color: #dc2626; font-weight: bold; }
    </style>
</head>
<body>
    <div class="header">
        <h2>🔐 Verification Code</h2>
        <p>Complete your booking verification</p>
    </div>
    
    <div class="content">
        <p>Hi <strong>${userName}</strong>,</p>
        
        <p>Use this verification code to complete your booking:</p>
        
        <div class="otp-code">${otp}</div>
        
        <p>This code will expire in <span class="timer">5 minutes</span>.</p>
        
        <div style="background: #f3f4f6; padding: 15px; border-radius: 8px; margin: 15px 0;">
            <strong>⚠️ Security Tip:</strong> Never share this code with anyone.
        </div>
    </div>
    
    <div class="footer">
        <p>Vehicle Rental Security Team</p>
    </div>
</body>
</html>
    `;
    
    console.log(`📧 OTP email sent to: ${email}`);
    return await sendNotificationEmail(email, userName, subject, htmlMessage);
}

// Store OTP in memory 
const storeOTP = async (user_id: number, otp: string): Promise<boolean> => {
    try {
        otpStorage.set(user_id, {
            otp: otp,
            expires: Date.now() + 5 * 60 * 1000 // 5 minutes
        });
        console.log(`🔐 OTP stored in memory for user ${user_id}: ${otp}`);
        return true;
    } catch (error) {
        console.error('Error storing OTP in memory:', error);
        return false;
    }
}

// Verify OTP from memory
export const verifyOTPService = async (user_id: number, otp_code: string): Promise<{success: boolean, message: string}> => {
    try {
        const storedOTP = otpStorage.get(user_id);
        
        if (!storedOTP) {
            return { success: false, message: 'No OTP found. Please request a new OTP.' };
        }

        if (Date.now() > storedOTP.expires) {
            otpStorage.delete(user_id);
            return { success: false, message: 'OTP has expired. Please request a new OTP.' };
        }

        if (storedOTP.otp !== otp_code) {
            return { success: false, message: 'Invalid OTP code' };
        }

        // Clear OTP after successful verification
        otpStorage.delete(user_id);
        console.log(`✅ OTP verified for user ${user_id}`);
        
        return { success: true, message: 'OTP verified successfully' };
    } catch (error) {
        console.error('Error verifying OTP:', error);
        return { success: false, message: 'Error verifying OTP' };
    }
}

// Send OTP for booking verification
export const sendBookingOTPService = async (user_id: number): Promise<{success: boolean, message: string}> => {
    try {
        const user = await getUserByIdService(user_id);
        if (!user) {
            return { success: false, message: 'User not found' };
        }

        const otp = generateOTP();
        console.log(`🔐 Generated OTP for user ${user_id}: ${otp}`);
        
        // Store OTP in memory
        const stored = await storeOTP(user_id, otp);
        if (!stored) {
            return { success: false, message: 'Failed to store OTP' };
        }

        // Send OTP email
        await sendOTPEmail(user.email, `${user.first_name} ${user.last_name}`, otp);
        
        return { 
            success: true, 
            message: 'OTP sent successfully. Check your email for verification code.' 
        };
    } catch (error) {
        console.error('Error sending OTP:', error);
        return { success: false, message: 'Failed to send OTP' };
    }
}

// Send booking email using your existing mailer
const sendBookingEmail = async (user: any, bookingData: any, vehicleData: any, emailType: 'confirmation' | 'status_update' | 'cancellation', oldStatus?: string, newStatus?: string) => {
    const bookingDate = new Date(bookingData.booking_date).getTime();
    const returnDate = new Date(bookingData.return_date).getTime();
    const totalDays = Math.ceil((returnDate - bookingDate) / (1000 * 60 * 60 * 24));

    let subject, htmlMessage;

    const baseStyle = `
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #2563eb; color: white; padding: 25px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f8fafc; padding: 25px; border-radius: 0 0 10px 10px; }
        .booking-card { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #2563eb; }
        .detail-row { display: flex; justify-content: space-between; margin: 8px 0; padding: 5px 0; }
        .label { font-weight: 600; color: #4b5563; }
        .value { color: #1f2937; }
        .footer { text-align: center; margin-top: 25px; padding-top: 20px; border-top: 1px solid #e5e7eb; color: #6b7280; }
        .status-badge { background: #10b981; color: white; padding: 4px 12px; border-radius: 20px; font-size: 14px; }
        .amount { font-size: 18px; font-weight: bold; color: #059669; }
    `;

    if (emailType === 'confirmation') {
        subject = `Booking Confirmed - ${vehicleData.manufacturer} ${vehicleData.model}`;
        htmlMessage = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>${baseStyle}</style></head>
<body>
    <div class="header">
        <h2>Booking Confirmed ✅</h2>
        <p>Your ${vehicleData.manufacturer} ${vehicleData.model} is reserved</p>
    </div>
    
    <div class="content">
        <p>Hi <strong>${user.first_name}</strong>, your booking is confirmed!</p>
        
        <div class="booking-card">
            <div class="detail-row">
                <span class="label">Booking ID:</span>
                <span class="value">#${bookingData.booking_id}</span>
            </div>
            <div class="detail-row">
                <span class="label">Vehicle:</span>
                <span class="value">${vehicleData.manufacturer} ${vehicleData.model} • ${vehicleData.color}</span>
            </div>
            <div class="detail-row">
                <span class="label">Pick-up:</span>
                <span class="value">${new Date(bookingData.booking_date).toLocaleDateString()}</span>
            </div>
            <div class="detail-row">
                <span class="label">Return:</span>
                <span class="value">${new Date(bookingData.return_date).toLocaleDateString()}</span>
            </div>
            <div class="detail-row">
                <span class="label">Duration:</span>
                <span class="value">${totalDays} days</span>
            </div>
            <div class="detail-row">
                <span class="label">Total Amount:</span>
                <span class="amount">$${bookingData.total_amount}</span>
            </div>
            <div class="detail-row">
                <span class="label">Status:</span>
                <span class="status-badge">${bookingData.booking_status}</span>
            </div>
        </div>

        <div style="background: #dbeafe; padding: 15px; border-radius: 8px; margin: 15px 0;">
            <strong>📋 What to bring:</strong>
            <ul style="margin: 10px 0; padding-left: 20px;">
                <li>Driver's license</li>
                <li>Payment method used</li>
            </ul>
        </div>
    </div>
    
    <div class="footer">
        <p>Safe travels!<br><strong>Vehicle Rental Team</strong></p>
    </div>
</body>
</html>
        `;
    } else if (emailType === 'status_update' && oldStatus && newStatus) {
        subject = `Booking Updated - ${vehicleData.manufacturer} ${vehicleData.model}`;
        htmlMessage = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>${baseStyle}</style></head>
<body>
    <div class="header" style="background: #f59e0b;">
        <h2>Booking Status Updated</h2>
    </div>
    
    <div class="content">
        <p>Hi <strong>${user.first_name}</strong>, your booking status has changed.</p>
        
        <div style="background: #fffbeb; padding: 15px; border-radius: 8px; margin: 15px 0;">
            <strong>Status Change:</strong><br>
            <span style="color: #dc2626; text-decoration: line-through;">${oldStatus}</span> 
            → 
            <span style="color: #059669; font-weight: bold;">${newStatus}</span>
        </div>

        <div class="booking-card">
            <div class="detail-row">
                <span class="label">Booking ID:</span>
                <span class="value">#${bookingData.booking_id}</span>
            </div>
            <div class="detail-row">
                <span class="label">Vehicle:</span>
                <span class="value">${vehicleData.manufacturer} ${vehicleData.model}</span>
            </div>
        </div>
    </div>
    
    <div class="footer">
        <p>Contact us if you have questions<br><strong>Vehicle Rental Team</strong></p>
    </div>
</body>
</html>
        `;
    } else if (emailType === 'cancellation') {
        subject = `Booking Cancelled - ${vehicleData.manufacturer} ${vehicleData.model}`;
        htmlMessage = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>${baseStyle}</style></head>
<body>
    <div class="header" style="background: #dc2626;">
        <h2>Booking Cancelled</h2>
    </div>
    
    <div class="content">
        <p>Hi <strong>${user.first_name}</strong>, your booking has been cancelled.</p>
        
        <div class="booking-card">
            <div class="detail-row">
                <span class="label">Booking ID:</span>
                <span class="value">#${bookingData.booking_id}</span>
            </div>
            <div class="detail-row">
                <span class="label">Vehicle:</span>
                <span class="value">${vehicleData.manufacturer} ${vehicleData.model}</span>
            </div>
            <div class="detail-row">
                <span class="label">Original Pick-up:</span>
                <span class="value">${new Date(bookingData.booking_date).toLocaleDateString()}</span>
            </div>
        </div>

        <p style="text-align: center; color: #6b7280;">
            We hope to serve you again in the future!
        </p>
    </div>
    
    <div class="footer">
        <p>Thank you<br><strong>Vehicle Rental Team</strong></p>
    </div>
</body>
</html>
        `;
    }

    if (subject && htmlMessage) {
        console.log('📧 Sending HTML email to:', user.email);
        return await sendNotificationEmail(user.email, `${user.first_name} ${user.last_name}`, subject, htmlMessage);
    }
};

// Get all Bookings with JOINs
export const getAllBookingsService = async () => {
    const db = await getDbPool();
    const result = await db.request().query(`
        SELECT 
            b.*,
            u.first_name as user_first_name,
            u.last_name as user_last_name,
            u.email as user_email,
            u.contact_phone as user_contact_phone,
            v.rental_rate,
            v.availability,
            vs.manufacturer,
            vs.model,
            vs.year,
            vs.color
        FROM Bookings b
        INNER JOIN Users u ON b.user_id = u.user_id
        INNER JOIN Vehicles v ON b.vehicle_id = v.vehicle_id
        INNER JOIN VehicleSpecification vs ON v.vehicle_spec_id = vs.vehicleSpec_id
    `);
    return result.recordset;
}

// Get Booking by ID with JOINs
export const getBookingByIdService = async (booking_id: number) => {
    const db = await getDbPool();
    const result = await db.request()
        .input('booking_id', booking_id)
        .query(`
            SELECT 
                b.*,
                u.first_name as user_first_name,
                u.last_name as user_last_name,
                u.email as user_email,
                u.contact_phone as user_contact_phone,
                v.rental_rate,
                v.availability,
                vs.manufacturer,
                vs.model,
                vs.year,
                vs.color
            FROM Bookings b
            INNER JOIN Users u ON b.user_id = u.user_id
            INNER JOIN Vehicles v ON b.vehicle_id = v.vehicle_id
            INNER JOIN VehicleSpecification vs ON v.vehicle_spec_id = vs.vehicleSpec_id
            WHERE b.booking_id = @booking_id
        `);
    return result.recordset[0] || null;
}

// Get Bookings by User ID
export const getBookingsByUserIdService = async (user_id: number) => {
    const db = await getDbPool();
    const result = await db.request()
        .input('user_id', user_id)
        .query(`
            SELECT 
                b.*,
                u.first_name as user_first_name,
                u.last_name as user_last_name,
                u.email as user_email,
                u.contact_phone as user_contact_phone,
                v.rental_rate,
                v.availability,
                vs.manufacturer,
                vs.model,
                vs.year,
                vs.color
            FROM Bookings b
            INNER JOIN Users u ON b.user_id = u.user_id
            INNER JOIN Vehicles v ON b.vehicle_id = v.vehicle_id
            INNER JOIN VehicleSpecification vs ON v.vehicle_spec_id = vs.vehicleSpec_id
            WHERE b.user_id = @user_id
            ORDER BY b.booking_date DESC
        `);
    return result.recordset;
}

// Get Bookings by Status
export const getBookingsByStatusService = async (booking_status: string) => {
    const db = await getDbPool();
    const result = await db.request()
        .input('booking_status', booking_status)
        .query(`
            SELECT 
                b.*,
                u.first_name as user_first_name,
                u.last_name as user_last_name,
                u.email as user_email,
                u.contact_phone as user_contact_phone,
                v.rental_rate,
                v.availability,
                vs.manufacturer,
                vs.model,
                vs.year,
                vs.color
            FROM Bookings b
            INNER JOIN Users u ON b.user_id = u.user_id
            INNER JOIN Vehicles v ON b.vehicle_id = v.vehicle_id
            INNER JOIN VehicleSpecification vs ON v.vehicle_spec_id = vs.vehicleSpec_id
            WHERE b.booking_status = @booking_status
            ORDER BY b.booking_date DESC
        `);
    return result.recordset;
}

// Create new Booking WITH OTP - FIXED VERSION
export const createBookingService = async (
    user_id: number,
    vehicle_id: number,
    booking_date: string,
    return_date: string,
    total_amount: number,
    booking_status: string = 'Pending Verification'
) => {
    const db = await getDbPool();
    
    try {
        console.log('🔍 DEBUG - createBookingService called with:', {
            user_id, vehicle_id, booking_date, return_date, total_amount, booking_status
        });

        // Create booking with "Pending Verification" status
        const result = await db.request()
            .input('user_id', user_id)
            .input('vehicle_id', vehicle_id)
            .input('booking_date', booking_date)
            .input('return_date', return_date)
            .input('total_amount', total_amount)
            .input('booking_status', booking_status)
            .query(`
                INSERT INTO Bookings 
                (user_id, vehicle_id, booking_date, return_date, total_amount, booking_status) 
                OUTPUT INSERTED.booking_id
                VALUES (@user_id, @vehicle_id, @booking_date, @return_date, @total_amount, @booking_status)
            `);

        if (result.rowsAffected[0] === 1) {
            const booking_id = result.recordset[0].booking_id;
            console.log(`✅ Booking created with status: ${booking_status}, ID: ${booking_id}`);
            
            // Send OTP for verification
            const otpResult = await sendBookingOTPService(user_id);
            
            if (otpResult.success) {
                return { 
                    success: true, 
                    message: 'Booking created successfully. Please check your email for OTP verification.',
                    booking_id: booking_id
                };
            } else {
                return { 
                    success: false, 
                    message: 'Booking created but failed to send OTP. Please contact support.',
                    booking_id: booking_id
                };
            }
        } else {
            return { 
                success: false, 
                message: "Failed to create booking" 
            };
        }
    } catch (error) {
        console.error('Error creating booking:', error);
        throw error;
    }
}

// Verify OTP and confirm booking
export const verifyBookingOTPService = async (
    user_id: number,
    otp_code: string
) => {
    const db = await getDbPool();
    
    try {
        // Verify OTP from memory
        const otpResult = await verifyOTPService(user_id, otp_code);
        if (!otpResult.success) {
            return otpResult;
        }

        // Update booking status to "Confirmed"
        const bookingResult = await db.request()
            .input('user_id', user_id)
            .query(`
                UPDATE Bookings 
                SET booking_status = 'Confirmed', updated_at = GETDATE()
                OUTPUT INSERTED.*
                WHERE user_id = @user_id 
                AND booking_status = 'Pending Verification'
            `);

        if (bookingResult.rowsAffected[0] === 0) {
            return { 
                success: false, 
                message: 'No pending booking found for verification' 
            };
        }

        console.log(`✅ Booking confirmed for user ${user_id}`);

        // Send booking confirmation email
        const user = await getUserByIdService(user_id);
        const bookingData = bookingResult.recordset[0];
        const vehicle = await getVehicleWithDetailsService(bookingData.vehicle_id);
        
        if (user && vehicle) {
            await sendBookingEmail(user, bookingData, vehicle, 'confirmation');
            console.log('📧 Booking confirmation email sent to:', user.email);
        }

        return { 
            success: true, 
            message: 'OTP verified successfully! Your booking is now confirmed.' 
        };
    } catch (error) {
        console.error('Error verifying booking OTP:', error);
        return { 
            success: false, 
            message: 'Error verifying booking OTP' 
        };
    }
}

// Update Booking by ID WITH EMAIL
export const updateBookingService = async (
    booking_id: number,
    user_id: number,
    vehicle_id: number,
    booking_date: string,
    return_date: string,
    total_amount: number,
    booking_status: string
) => {
    const db = await getDbPool();
    
    try {
        // Get old status first
        const oldBooking = await db.request()
            .input('booking_id', booking_id)
            .query('SELECT booking_status FROM Bookings WHERE booking_id = @booking_id');
        
        const oldStatus = oldBooking.recordset[0]?.booking_status;

        const result = await db.request()
            .input('booking_id', booking_id)
            .input('user_id', user_id)
            .input('vehicle_id', vehicle_id)
            .input('booking_date', booking_date)
            .input('return_date', return_date)
            .input('total_amount', total_amount)
            .input('booking_status', booking_status)
            .query(`
                UPDATE Bookings 
                SET user_id = @user_id, 
                    vehicle_id = @vehicle_id,
                    booking_date = @booking_date,
                    return_date = @return_date,
                    total_amount = @total_amount,
                    booking_status = @booking_status,
                    updated_at = GETDATE()
                OUTPUT INSERTED.* 
                WHERE booking_id = @booking_id
            `);

        if (result.rowsAffected[0] === 1) {
            // Send status update email if status changed
            if (oldStatus && oldStatus !== booking_status) {
                const user = await getUserByIdService(user_id);
                const vehicle = await getVehicleWithDetailsService(vehicle_id);
                
                if (user && vehicle) {
                    const bookingData = result.recordset[0];
                    await sendBookingEmail(user, bookingData, vehicle, 'status_update', oldStatus, booking_status);
                    console.log('📧 Booking status email sent to:', user.email);
                }
            }
            
            return "Booking Updated Successfully";
        } else {
            return "Failed to update booking";
        }
    } catch (error) {
        console.error('Error updating booking:', error);
        throw error;
    }
}

// Update Booking Status only WITH EMAIL
export const updateBookingStatusService = async (
    booking_id: number,
    booking_status: string
) => {
    const db = await getDbPool();
    
    try {
        // Get old status and user details first
        const oldBooking = await db.request()
            .input('booking_id', booking_id)
            .query('SELECT booking_status, user_id, vehicle_id FROM Bookings WHERE booking_id = @booking_id');
        
        const oldData = oldBooking.recordset[0];
        const oldStatus = oldData?.booking_status;

        const result = await db.request()
            .input('booking_id', booking_id)
            .input('booking_status', booking_status)
            .query(`
                UPDATE Bookings 
                SET booking_status = @booking_status,
                    updated_at = GETDATE()
                OUTPUT INSERTED.* 
                WHERE booking_id = @booking_id
            `);

        if (result.rowsAffected[0] === 1) {
            // Send status update email if status changed
            if (oldStatus && oldStatus !== booking_status) {
                const user = await getUserByIdService(oldData.user_id);
                const vehicle = await getVehicleWithDetailsService(oldData.vehicle_id);
                
                if (user && vehicle) {
                    const bookingData = result.recordset[0];
                    await sendBookingEmail(user, bookingData, vehicle, 'status_update', oldStatus, booking_status);
                    console.log('📧 Booking status email sent to:', user.email);
                }
            }
            
            return "Booking Status Updated Successfully";
        } else {
            return "Failed to update booking status";
        }
    } catch (error) {
        console.error('Error updating booking status:', error);
        throw error;
    }
}

// Cancel Booking WITH EMAIL
export const cancelBookingService = async (booking_id: number) => {
    const db = await getDbPool();
    
    try {
        // Get booking details first
        const oldBooking = await db.request()
            .input('booking_id', booking_id)
            .query('SELECT booking_status, user_id, vehicle_id FROM Bookings WHERE booking_id = @booking_id');
        
        const oldData = oldBooking.recordset[0];
        const oldStatus = oldData?.booking_status;

        const result = await db.request()
            .input('booking_id', booking_id)
            .query(`
                UPDATE Bookings 
                SET booking_status = 'Cancelled',
                    updated_at = GETDATE()
                OUTPUT INSERTED.* 
                WHERE booking_id = @booking_id
            `);

        if (result.rowsAffected[0] === 1) {
            // Send cancellation email
            if (oldStatus !== 'Cancelled') {
                const user = await getUserByIdService(oldData.user_id);
                const vehicle = await getVehicleWithDetailsService(oldData.vehicle_id);
                
                if (user && vehicle) {
                    const bookingData = result.recordset[0];
                    await sendBookingEmail(user, bookingData, vehicle, 'cancellation');
                    console.log('📧 Booking cancellation email sent to:', user.email);
                }
            }
            
            return "Booking Cancelled Successfully";
        } else {
            return "Failed to cancel booking";
        }
    } catch (error) {
        console.error('Error cancelling booking:', error);
        throw error;
    }
}

// Delete Booking by ID
export const deleteBookingService = async (booking_id: number) => {
    const db = await getDbPool();
    const result = await db.request()
        .input('booking_id', booking_id)
        .query('DELETE FROM Bookings OUTPUT DELETED.* WHERE booking_id = @booking_id');
    return result.rowsAffected[0] === 1 ? "Booking deleted successfully" : "Failed to delete booking"
}