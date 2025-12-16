import { Hono } from 'hono'
import * as bookingControllers from './bookings.controller.js'
import { adminRoleAuth } from '../middlewares/bearAuth.js'

const bookingRoutes = new Hono()

// Get all bookings with details
bookingRoutes.get('/bookings',bookingControllers.getAllBookings)

// Get bookings by user ID
bookingRoutes.get('/bookings/user/:user_id', bookingControllers.getBookingsByUserId)

// Get bookings by status
bookingRoutes.get('/bookings/status/:booking_status', bookingControllers.getBookingsByStatus)

// Get booking by ID with details
bookingRoutes.get('/bookings/:booking_id', bookingControllers.getBookingById)

// Create a new booking
bookingRoutes.post('/bookings', bookingControllers.createBooking)

// Update a booking
bookingRoutes.put('/bookings/:booking_id', bookingControllers.updateBooking)

// Update booking status
bookingRoutes.patch('/bookings/:booking_id/status', bookingControllers.updateBookingStatus)

// Cancel booking
bookingRoutes.patch('/bookings/:booking_id/cancel', bookingControllers.cancelBooking)

// Delete a booking
bookingRoutes.delete('/bookings/:booking_id', bookingControllers.deleteBooking)

export default bookingRoutes