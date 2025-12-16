
import { Hono } from 'hono'
import * as userControllers from './User.controller.js'
import { adminRoleAuth } from '../middlewares/bearAuth.js'

const userRoutes = new Hono()

// Get all users (ADMIN ONLY)
userRoutes.get('/', adminRoleAuth, userControllers.getAllUsers)

// Get user by user_id (ADMIN ONLY)
userRoutes.get('/:user_id', adminRoleAuth, userControllers.getUserById)

// Create new user
userRoutes.post('/',  userControllers.createUser)

// Update user by user_id (ADMIN ONLY)
userRoutes.put('/:user_id', adminRoleAuth, userControllers.updateUser)

// Delete user by user_id (ADMIN ONLY)
userRoutes.delete('/:user_id', adminRoleAuth, userControllers.deleteUser)

export default userRoutes