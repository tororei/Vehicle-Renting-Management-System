import { type Context } from "hono"
import * as userServices from "../Users/User.services.js"

// Get all users
export const getAllUsers = async (c: Context) => {
    try {
        const result = await userServices.getAllUsersService();
        if (result.length === 0) {
            return c.json({ message: 'No users found' }, 404);
        }
        return c.json(result);
    } catch (error: any) {
        console.error('Error fetching users:', error.message);
        return c.json({ error: 'Failed to fetch users' }, 500);
    }
}

// Get user by user_id
export const getUserById = async (c: Context) => {
    const user_id = parseInt(c.req.param('user_id'))
    try {
        const result = await userServices.getUserByIdService(user_id);
        if (result === null) {
            return c.json({ error: 'User not found' }, 404);
        }
        return c.json(result);
    } catch (error) {
        console.error('Error fetching user:', error);
        return c.json({ error: 'Failed to fetch user' }, 500);
    }
}

// Create new user
export const createUser = async (c: Context) => {
    const body = await c.req.json() as { 
        first_name: string, 
        last_name: string, 
        email: string, 
        contact_phone: string,
        password: string,
        role?: 'admin' | 'user'
    }

    try {
        // Check if user email already exists
        const emailCheck = await userServices.getUserByEmailService(body.email);
        if (emailCheck !== null) {
            return c.json({ error: 'Email already exists' }, 400);
        }

        // Set default role if not provided
        const role = body.role || 'user';

        // Insert user with all required fields
        const result = await userServices.createUserService(
            body.first_name, 
            body.last_name, 
            body.email, 
            body.contact_phone,
            body.password,
            role
        );
        
        if (result === "User created successfully 🎊") {
            return c.json({ message: result }, 201);
        }
        return c.json({ error: 'Failed to create user' }, 500);
    } catch (error) {
        console.error('Error creating user:', error);
        return c.json({ error: 'Failed to create user' }, 500);
    }
}

// Update user by user_id
export const updateUser = async (c: Context) => {
    try {
        const user_id = parseInt(c.req.param('user_id'))
        const body = await c.req.json() as {
            first_name: string,
            last_name: string,
            email: string,
            contact_phone: string,
            password?: string
        }

        // Check if user exists
        const checkExists = await userServices.getUserByIdService(user_id);
        if (checkExists === null) {
            return c.json({ error: 'User not found' }, 404);
        }

        const result = await userServices.updateUserService(
            user_id, 
            body.first_name, 
            body.last_name, 
            body.email, 
            body.contact_phone,
            body.password
        );
        
        if (result === null) {
            return c.json({ error: 'Failed to update user' }, 404);
        }

        return c.json({ message: 'User updated successfully', updated_user: result }, 200);
    } catch (error) {
        console.error('Error updating user:', error);
        return c.json({ error: 'Failed to update user' }, 500);
    }
}

// Delete user by user_id
export const deleteUser = async (c: Context) => {
    const user_id = parseInt(c.req.param('user_id'))
    try {
        // Check if user exists
        const check = await userServices.getUserByIdService(user_id);
        if (check === null) {
            return c.json({ error: 'User not found' }, 404);
        }

        // Delete user if exists
        const result = await userServices.deleteUserService(user_id);
        if (result === "User deleted successfully 🎊") {
            return c.json({ message: result }, 200);
        }
        
        return c.json({ error: 'Failed to delete user' }, 500);
    } catch (error) {
        console.error('Error deleting user:', error);
        return c.json({ error: 'Failed to delete user' }, 500);
    }
}