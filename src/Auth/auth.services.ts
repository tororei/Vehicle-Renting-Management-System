import { getDbPool } from "../db/config.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

// REGISTER USER
export async function registerUserService(
  first_name: string, 
  last_name: string, 
  email: string, 
  contact_phone: string | null, 
  password: string, 
  role: "admin" | "user" = "user",
  address: string = "Not provided"
) {
  const db = getDbPool();

  try {
    console.log('Starting registration for:', email);

    const existingUser = await db.request()
      .input("email", email)
      .query("SELECT user_id FROM Users WHERE email = @email");

    if (existingUser.recordset.length > 0) {
      console.log('Email already exists:', email);
      return { success: false, message: "Email already registered" };
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await db.request()
      .input("first_name", first_name)
      .input("last_name", last_name)
      .input("email", email)
      .input("contact_phone", contact_phone)
      .input("password", hashedPassword)
      .input("role", role)
      .input("address", address)
      .query(`
        INSERT INTO Users (first_name, last_name, email, contact_phone, password, role, address)
        OUTPUT INSERTED.user_id, INSERTED.first_name, INSERTED.last_name, INSERTED.email,
               INSERTED.contact_phone, INSERTED.role, INSERTED.address, INSERTED.created_at, INSERTED.updated_at
        VALUES (@first_name, @last_name, @email, @contact_phone, @password, @role, @address)
      `);

    const newUser = result.recordset[0];
    console.log('User registered successfully:', email);

    return { success: true, message: "User created successfully 🎊", user: newUser };
  } catch (error) {
    console.error("Registration error:", error);
    return { success: false, message: "Registration failed due to server error" };
  }
}

// LOGIN USER
export async function loginUserService(email: string, password: string) {
  const db = getDbPool();

  try {
    console.log('Login attempt for:', email);

    const result = await db.request()
      .input("email", email)
      .query("SELECT * FROM Users WHERE email = @email");

    if (result.recordset.length === 0) {
      console.log('User not found:', email);
      return { success: false, message: "Invalid email or password" };
    }

    const user = result.recordset[0];
    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      console.log('Password mismatch for:', email);
      return { success: false, message: "Invalid email or password" };
    }

    const token = jwt.sign(
      { user_id: user.user_id, email: user.email, role: user.role },
      process.env.JWT_SECRET || "secretkey123",
      { expiresIn: "24h" }
    );

    const { password: _, ...userWithoutPassword } = user;

    console.log('Login successful for:', email);
    return { success: true, message: "Login successful", user: userWithoutPassword, token };
  } catch (error) {
    console.error("Login error:", error);
    return { success: false, message: "Login failed due to server error" };
  }
}

// GET USER PROFILE
export async function getCurrentUserService(user_id: number) {
  const db = getDbPool();

  try {
    console.log('Fetching profile for user_id:', user_id);

    const result = await db.request()
      .input("user_id", user_id)
      .query("SELECT user_id, first_name, last_name, email, contact_phone, role, created_at, updated_at FROM Users WHERE user_id = @user_id");

    if (result.recordset.length === 0) {
      console.log('Profile not found for user_id:', user_id);
      return { success: false, message: "User not found" };
    }

    console.log('Profile retrieved for user_id:', user_id);
    return { success: true, user: result.recordset[0], message: "Profile retrieved successfully" };
  } catch (error) {
    console.error('Profile fetch error:', error);
    return { success: false, message: "Failed to retrieve profile" };
  }
}

// UPDATE USER PROFILE
export async function updateUserProfileService(
  user_id: number,
  first_name: string,
  last_name: string,
  email: string,
  contact_phone: string | null
) {
  const db = getDbPool();

  try {
    console.log('Updating profile for user_id:', user_id);

    // Check if email already exists for other users
    const emailCheck = await db.request()
      .input("email", email)
      .input("user_id", user_id)
      .query("SELECT user_id FROM Users WHERE email = @email AND user_id != @user_id");

    if (emailCheck.recordset.length > 0) {
      console.log('Email already exists for another user:', email);
      return { success: false, message: "Email already registered to another user" };
    }

    // Update user in database
    const result = await db.request()
      .input("user_id", user_id)
      .input("first_name", first_name)
      .input("last_name", last_name)
      .input("email", email)
      .input("contact_phone", contact_phone)
      .query(`
        UPDATE Users 
        SET first_name = @first_name, 
            last_name = @last_name, 
            email = @email, 
            contact_phone = @contact_phone, 
            updated_at = GETDATE()
        OUTPUT INSERTED.user_id, INSERTED.first_name, INSERTED.last_name, 
               INSERTED.email, INSERTED.contact_phone, INSERTED.role, 
               INSERTED.created_at, INSERTED.updated_at
        WHERE user_id = @user_id
      `);

    if (result.recordset.length === 0) {
      console.log('User not found for update:', user_id);
      return { success: false, message: "User not found" };
    }

    const updatedUser = result.recordset[0];
    console.log('Profile updated successfully for user_id:', user_id);
    
    return { 
      success: true, 
      message: "Profile updated successfully", 
      user: updatedUser 
    };
  } catch (error) {
    console.error('Profile update error:', error);
    return { success: false, message: "Failed to update profile due to server error" };
  }
}

// CHANGE PASSWORD
export async function changePasswordService(user_id: number, current_password: string, new_password: string) {
  const db = getDbPool();

  try {
    console.log('Changing password for user_id:', user_id);

    const result = await db.request()
      .input("user_id", user_id)
      .query("SELECT password FROM Users WHERE user_id = @user_id");

    if (result.recordset.length === 0) {
      console.log('User not found for password change:', user_id);
      return { success: false, message: "User not found" };
    }

    const user = result.recordset[0];
    const isMatch = await bcrypt.compare(current_password, user.password);

    if (!isMatch) {
      console.log('Current password incorrect for user_id:', user_id);
      return { success: false, message: "Current password is incorrect" };
    }

    const hashedNewPassword = await bcrypt.hash(new_password, 10);
    const update = await db.request()
      .input("password", hashedNewPassword)
      .input("user_id", user_id)
      .query("UPDATE Users SET password = @password, updated_at = GETDATE() WHERE user_id = @user_id");

    if (update.rowsAffected[0] === 1) {
      console.log('Password changed successfully for user_id:', user_id);
      return { success: true, message: "Password changed successfully" };
    }

    console.log('Password update failed for user_id:', user_id);
    return { success: false, message: "Failed to change password" };
  } catch (error) {
    console.error('Password change error:', error);
    return { success: false, message: "Failed to change password due to server error" };
  }
}