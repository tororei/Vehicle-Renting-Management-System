import { type Context } from "hono";
import * as authServices from "./auth.services.js";
import { sendNotificationEmail } from "../mailer/mailer.js";

// REGISTER USER
export const register = async (c: Context) => {
  const body = await c.req.json() as {
    first_name: string;
    last_name: string;
    email: string;
    contact_phone?: string;
    password: string;
    address: string;
    role?: 'admin' | 'user';
  };

  try {
    console.log("Register request received:", body.email);

    const result = await authServices.registerUserService(
      body.first_name,
      body.last_name,
      body.email,
      body.contact_phone || null,
      body.password,
      body.role || 'user',
      body.address
    );

    if (result.success) {
      console.log("Registration successful:", body.email);

      try {
        const fullName = `${body.first_name} ${body.last_name}`;
        const subject = "Welcome to Vehicle Rental System! 🚗";
        const message = "Your account has been successfully created. You can now login and start renting vehicles.";

        console.log("Sending welcome email to:", body.email);

        const emailResult = await sendNotificationEmail(
          body.email,
          fullName,
          subject,
          message
        );

        console.log("Email sent successfully:", emailResult);

        return c.json({
          message: "User registered successfully 🎊",
          user: result.user,
          email_status: emailResult
        }, 201);

      } catch (emailError: any) {
        console.error("Failed to send welcome email:", emailError.message);

        return c.json({
          message: "User registered successfully 🎊",
          user: result.user,
          email_status: "Welcome email failed to send",
          email_error: emailError.message
        }, 201);
      }
    }

    console.warn("Registration failed:", body.email, "-", result.message);
    return c.json({ error: result.message }, 400);

  } catch (error: any) {
    console.error("Error registering user:", error.message);
    return c.json({ error: "Failed to register user" }, 500);
  }
};

// LOGIN USER
export const login = async (c: Context) => {
  const body = await c.req.json() as { email: string; password: string };

  try {
    console.log("Login request:", body.email);

    const result = await authServices.loginUserService(body.email, body.password);
    if (!result.success) {
      console.warn("Login failed:", body.email, "-", result.message);
      return c.json({ error: result.message }, 401);
    }

    console.log("Login successful:", body.email);
    return c.json({
      message: result.message,
      user: result.user,
      token: result.token
    }, 200);

  } catch (error: any) {
    console.error("Error logging in:", error.message);
    return c.json({ error: "Failed to login" }, 500);
  }
};

// GET CURRENT USER PROFILE
export const getProfile = async (c: Context) => {
  try {
    const user = c.get('user');
    if (!user) {
      console.warn("Unauthorized profile request");
      return c.json({ error: "Unauthorized" }, 401);
    }

    const result = await authServices.getCurrentUserService(user.user_id);
    if (!result.success) {
      console.warn("Profile not found:", user.user_id);
      return c.json({ error: result.message }, 404);
    }

    console.log("Profile fetched:", user.user_id);
    return c.json({ user: result.user });

  } catch (error: any) {
    console.error("Error fetching profile:", error.message);
    return c.json({ error: "Failed to fetch profile" }, 500);
  }
};

// UPDATE USER PROFILE
export const updateProfile = async (c: Context) => {
  try {
    const user = c.get('user');
    if (!user) {
      console.warn("Unauthorized profile update request");
      return c.json({ error: "Unauthorized" }, 401);
    }

    const body = await c.req.json() as {
      first_name: string;
      last_name: string;
      email: string;
      contact_phone?: string;
    };

    // Validate required fields
    if (!body.first_name || !body.last_name || !body.email) {
      return c.json({ 
        error: "Missing required fields: first_name, last_name, email" 
      }, 400);
    }

    const result = await authServices.updateUserProfileService(
      user.user_id,
      body.first_name,
      body.last_name,
      body.email,
      body.contact_phone || null
    );

    if (result.success) {
      console.log("Profile updated successfully for user:", user.user_id);
      return c.json({
        message: result.message,
        user: result.user
      }, 200);
    }

    console.warn("Profile update failed for user:", user.user_id, "-", result.message);
    return c.json({ error: result.message }, 400);

  } catch (error: any) {
    console.error("Error updating profile:", error.message);
    return c.json({ error: "Failed to update profile" }, 500);
  }
};

// CHANGE PASSWORD
export const changePassword = async (c: Context) => {
  const body = await c.req.json() as { current_password: string; new_password: string };

  try {
    const user = c.get('user');
    if (!user) {
      console.warn("Unauthorized password change request");
      return c.json({ error: "Unauthorized" }, 401);
    }

    const result = await authServices.changePasswordService(user.user_id, body.current_password, body.new_password);
    if (result.success) {
      console.log("Password changed for user:", user.user_id);
      return c.json({ message: result.message }, 200);
    }

    console.warn("Password change failed for user:", user.user_id, "-", result.message);
    return c.json({ error: result.message }, 400);

  } catch (error: any) {
    console.error("Error changing password:", error.message);
    return c.json({ error: "Failed to change password" }, 500);
  }
};