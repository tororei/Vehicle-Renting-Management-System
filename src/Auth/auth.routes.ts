import { Hono } from 'hono'
import * as authControllers from './auth.controller.js'
import { bothRolesAuth } from '../middlewares/bearAuth.js'

const authRoutes = new Hono()

// Register new user - anyone can register
authRoutes.post('/register', authControllers.register)

// Login user - anyone can login
authRoutes.post('/login', authControllers.login)

// Get current user profile 
authRoutes.get('/profile', bothRolesAuth, authControllers.getProfile)

// Update user profile
authRoutes.put('/update-profile', bothRolesAuth, authControllers.updateProfile)

// Change password
authRoutes.patch('/change-password', bothRolesAuth, authControllers.changePassword)

export default authRoutes