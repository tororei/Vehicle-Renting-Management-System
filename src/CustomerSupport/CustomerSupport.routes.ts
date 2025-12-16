import { Hono } from 'hono'
import * as supportControllers from './CustomerSupport.controller.js'

const supportRoutes = new Hono()

// Get all tickets with user details
supportRoutes.get('/support-tickets', supportControllers.getAllTickets)

// Get ticket by ID with user details
supportRoutes.get('/support-tickets/:ticket_id', supportControllers.getTicketById)

// Get tickets by user ID
supportRoutes.get('/support-tickets/user/:user_id', supportControllers.getTicketsByUserId)

// Get tickets by status
supportRoutes.get('/support-tickets/status/:status', supportControllers.getTicketsByStatus)

// Get ticket statistics
supportRoutes.get('/support-tickets/stats/summary', supportControllers.getTicketStatistics)

// Get recent tickets
supportRoutes.get('/support-tickets/recent', supportControllers.getRecentTickets)

// Search tickets
supportRoutes.get('/support-tickets/search', supportControllers.searchTickets)

// Create a new ticket
supportRoutes.post('/support-tickets', supportControllers.createTicket)

// Update a ticket
supportRoutes.put('/support-tickets/:ticket_id', supportControllers.updateTicket)

// Update ticket status
supportRoutes.patch('/support-tickets/:ticket_id/status', supportControllers.updateTicketStatus)

// Delete a ticket
supportRoutes.delete('/support-tickets/:ticket_id', supportControllers.deleteTicket)

export default supportRoutes