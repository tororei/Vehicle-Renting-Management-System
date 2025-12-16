// Auth/otp.service.js
import { sendNotificationEmail } from '../../mailer/mailer.js';

// In-memory store for OTPs (use Redis in production)
const otpStore = new Map();

// Generate random 6-digit OTP
function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Generate simple ID for OTP storage
function generateSimpleId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Clean expired OTPs
function cleanExpiredOTPs(): void {
  const now = Date.now();
  for (const [otpId, otpData] of otpStore.entries()) {
    if (otpData.expiresAt < now) {
      otpStore.delete(otpId);
    }
  }
}

// Send OTP email using your existing service
async function sendOTPEmail(email: string, otp: string): Promise<boolean> {
  const subject = '🔐 Your OTP Verification Code - Car Rental';
  const htmlMessage = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #7c3aed; color: white; padding: 25px; text-align: center; border-radius: 10px 10px 0 0; }
        .content { background: #f8fafc; padding: 25px; border-radius: 0 0 10px 10px; }
        .otp-code { font-size: 32px; font-weight: bold; color: #7c3aed; text-align: center; letter-spacing: 8px; margin: 20px 0; padding: 15px; background: #f3f4f6; border-radius: 8px; }
        .footer { text-align: center; margin-top: 25px; padding-top: 20px; border-top: 1px solid #e5e7eb; color: #6b7280; }
        .timer { color: #dc2626; font-weight: bold; }
        .security-tip { background: #fef3c7; padding: 15px; border-radius: 8px; margin: 15px 0; border-left: 4px solid #f59e0b; }
    </style>
</head>
<body>
    <div class="header">
        <h2>🔐 Verification Code</h2>
        <p>Complete your booking verification</p>
    </div>
    
    <div class="content">
        <p>Hi there,</p>
        
        <p>Use this verification code to complete your booking:</p>
        
        <div class="otp-code">${otp}</div>
        
        <p>This code will expire in <span class="timer">10 minutes</span>.</p>
        
        <div class="security-tip">
            <strong>⚠️ Security Tip:</strong> Never share this code with anyone. Our team will never ask for your verification code.
        </div>
        
        <p style="color: #6b7280; font-size: 14px; text-align: center;">
            If you didn't request this code, please ignore this email.
        </p>
    </div>
    
    <div class="footer">
        <p>Vehicle Rental Security Team</p>
    </div>
</body>
</html>
  `;

  try {
    const result = await sendNotificationEmail(
      email,
      'Valued Customer',
      subject,
      htmlMessage
    );
    
    if (result === "Email sent successfully") {
      console.log(`📧 OTP email sent to: ${email}`);
      return true;
    } else {
      console.error('Failed to send OTP email:', result);
      return false;
    }
  } catch (error) {
    console.error('Error sending OTP email:', error);
    return false;
  }
}

// Define interface for OTP data
interface OTPData {
  email: string;
  otp: string;
  expiresAt: number;
  attempts: number;
}

// Response interface
interface OTPResponse {
  success: boolean;
  message: string;
  otp?: string;
}

// Send OTP service
export const sendOTPService = async (email: string): Promise<OTPResponse> => {
  try {
    if (!email) {
      return { success: false, message: 'Email is required' };
    }

    // Clean expired OTPs first
    cleanExpiredOTPs();

    // Generate OTP
    const otp = generateOTP();
    const otpId = generateSimpleId();
    
    // Store OTP with expiration (10 minutes)
    otpStore.set(otpId, {
      email: email.toLowerCase(),
      otp,
      expiresAt: Date.now() + 10 * 60 * 1000, // 10 minutes
      attempts: 0
    });

    // Send email using your existing service
    const emailSent = await sendOTPEmail(email, otp);

    if (!emailSent) {
      otpStore.delete(otpId);
      return { success: false, message: 'Failed to send OTP email. Please check your email address.' };
    }

    console.log(`OTP sent to ${email}: ${otp} (ID: ${otpId})`);

    return {
      success: true,
      message: 'OTP sent successfully to your email',
      otp: otp // For development/debugging
    };

  } catch (error) {
    console.error('Error in sendOTPService:', error);
    return { success: false, message: 'Failed to send OTP due to server error' };
  }
};

// Verify OTP service
export const verifyOTPService = async (email: string, otp: string): Promise<OTPResponse> => {
  try {
    if (!email || !otp) {
      return { success: false, message: 'Email and OTP are required' };
    }

    // Clean expired OTPs
    cleanExpiredOTPs();

    // Find OTP for this email
    let foundOtpId: string | null = null;
    let otpData: OTPData | null = null;

    for (const [otpId, data] of otpStore.entries()) {
      if (data.email === email.toLowerCase()) {
        foundOtpId = otpId;
        otpData = data;
        break;
      }
    }

    if (!otpData) {
      return { success: false, message: 'OTP not found or expired. Please request a new OTP.' };
    }

    // Check if OTP is expired
    if (Date.now() > otpData.expiresAt) {
      otpStore.delete(foundOtpId!);
      return { success: false, message: 'OTP has expired. Please request a new OTP.' };
    }

    // Check attempts
    if (otpData.attempts >= 3) {
      otpStore.delete(foundOtpId!);
      return { success: false, message: 'Too many failed attempts. Please request a new OTP.' };
    }

    // Verify OTP
    if (otpData.otp !== otp) {
      otpData.attempts += 1;
      otpStore.set(foundOtpId!, otpData);
      
      const remainingAttempts = 3 - otpData.attempts;
      return { 
        success: false, 
        message: `Invalid OTP. ${remainingAttempts} attempt${remainingAttempts !== 1 ? 's' : ''} remaining.` 
      };
    }

    // OTP is valid - remove it
    otpStore.delete(foundOtpId!);
    console.log(`✅ OTP verified successfully for: ${email}`);

    return {
      success: true,
      message: 'OTP verified successfully!'
    };

  } catch (error) {
    console.error('Error in verifyOTPService:', error);
    return { success: false, message: 'Failed to verify OTP due to server error' };
  }
};

// Resend OTP service
export const resendOTPService = async (email: string): Promise<OTPResponse> => {
  try {
    // Clean expired OTPs first
    cleanExpiredOTPs();

    // Remove any existing OTP for this email
    for (const [otpId, data] of otpStore.entries()) {
      if (data.email === email.toLowerCase()) {
        otpStore.delete(otpId);
        break;
      }
    }

    // Generate and send new OTP
    return await sendOTPService(email);

  } catch (error) {
    console.error('Error in resendOTPService:', error);
    return { success: false, message: 'Failed to resend OTP due to server error' };
  }
};