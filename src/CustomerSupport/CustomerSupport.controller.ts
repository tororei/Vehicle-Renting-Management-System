import { type Context } from "hono"
import * as supportService from "./CustomerSupport.service.js"

// Get all tickets with user details
export const getAllTickets = async (c: Context) => {
    try {
        const tickets = await supportService.getAllTicketsService();
        if (tickets.length === 0) {
            return c.json({ message: 'No support tickets found' }, 404);
        }
        return c.json(tickets);
    } catch (error) {
        console.error('Error fetching support tickets:', error);
        return c.json({ error: 'Failed to fetch support tickets' }, 500);
    }
}

// Get ticket by ID with user details
export const getTicketById = async (c: Context) => {
    const ticket_id = parseInt(c.req.param('ticket_id'))
    try {
        const result = await supportService.getTicketByIdService(ticket_id);
        if (result === null) {
            return c.json({ error: 'Support ticket not found' }, 404);
        }
        return c.json(result);
    } catch (error) {
        console.error('Error fetching support ticket:', error);
        return c.json({ error: 'Failed to fetch support ticket' }, 500);
    }
}

// Get tickets by user ID
export const getTicketsByUserId = async (c: Context) => {
    const user_id = parseInt(c.req.param('user_id'))
    try {
        const tickets = await supportService.getTicketsByUserIdService(user_id);
        if (tickets.length === 0) {
            return c.json({ message: 'No support tickets found for this user' }, 404);
        }
        return c.json(tickets);
    } catch (error) {
        console.error('Error fetching user tickets:', error);
        return c.json({ error: 'Failed to fetch user tickets' }, 500);
    }
}

// Get tickets by status
export const getTicketsByStatus = async (c: Context) => {
    const status = c.req.param('status')
    try {
        const tickets = await supportService.getTicketsByStatusService(status);
        if (tickets.length === 0) {
            return c.json({ message: `No ${status} support tickets found` }, 404);
        }
        return c.json(tickets);
    } catch (error) {
        console.error('Error fetching tickets by status:', error);
        return c.json({ error: 'Failed to fetch tickets by status' }, 500);
    }
}

// Create new ticket
export const createTicket = async (c: Context) => {
    const body = await c.req.json() as {
        user_id: number,
        subject: string,
        description: string,
        status?: string
    }
    try {
        const result = await supportService.createTicketService(
            body.user_id,
            body.subject,
            body.description,
            body.status
        );
        if (result === "Failed to create support ticket") {
            return c.json({ message: result }, 500);
        } else {
            return c.json({ message: result }, 201);
        }
    } catch (error) {
        console.error('Error creating support ticket:', error);
        return c.json({ error: 'Failed to create support ticket' }, 500);
    }
}

// Update ticket
export const updateTicket = async (c: Context) => {
    const ticket_id = Number(c.req.param('ticket_id'))
    const body = await c.req.json() as {
        user_id?: number,
        subject?: string,
        description?: string,
        status?: string
    }
    try {
        // Check if ticket exists
        const checkIfExists = await supportService.getTicketByIdService(ticket_id);
        if (checkIfExists === null) {
            return c.json({ error: 'Support ticket not found' }, 404);
        }
        
        const result = await supportService.updateTicketService(
            ticket_id,
            body.user_id || checkIfExists.user_id,
            body.subject || checkIfExists.subject,
            body.description || checkIfExists.description,
            body.status || checkIfExists.status
        );
        
        if (result === "Failed to update support ticket") {
            return c.json({ error: result }, 500);
        }
        return c.json({ message: result }, 200);
    } catch (error) {
        console.error('Error updating support ticket:', error);
        return c.json({ error: 'Failed to update support ticket' }, 500);
    }
}

// Update ticket status
export const updateTicketStatus = async (c: Context) => {
    const ticket_id = Number(c.req.param('ticket_id'))
    const body = await c.req.json() as {
        status: string
    }
    try {
        // Check if ticket exists
        const checkIfExists = await supportService.getTicketByIdService(ticket_id);
        if (checkIfExists === null) {
            return c.json({ error: 'Support ticket not found' }, 404);
        }
        
        const result = await supportService.updateTicketStatusService(
            ticket_id,
            body.status
        );
        
        if (result === "Failed to update ticket status") {
            return c.json({ error: result }, 500);
        }
        return c.json({ message: result }, 200);
    } catch (error) {
        console.error('Error updating ticket status:', error);
        return c.json({ error: 'Failed to update ticket status' }, 500);
    }
}

// Delete ticket
export const deleteTicket = async (c: Context) => {
    const ticket_id = parseInt(c.req.param('ticket_id'))
    
    try {
        // Check if ticket exists
        const check = await supportService.getTicketByIdService(ticket_id);
        if (check === null) {
            return c.json({ error: 'Support ticket not found' }, 404);
        }
        
        // Delete ticket
        const result = await supportService.deleteTicketService(ticket_id);
        if (result === "Failed to delete support ticket") {
            return c.json({ error: result }, 500);
        }
        return c.json({ message: result }, 200);
    } catch (error) {
        console.error('Error deleting support ticket:', error);
        return c.json({ error: 'Failed to delete support ticket' }, 500);
    }
}

// Get ticket statistics
export const getTicketStatistics = async (c: Context) => {
    try {
        const statistics = await supportService.getTicketStatisticsService();
        return c.json(statistics);
    } catch (error) {
        console.error('Error fetching ticket statistics:', error);
        return c.json({ error: 'Failed to fetch ticket statistics' }, 500);
    }
}

// Get recent tickets
export const getRecentTickets = async (c: Context) => {
    const limit = parseInt(c.req.query('limit') || '10')
    try {
        const tickets = await supportService.getRecentTicketsService(limit);
        if (tickets.length === 0) {
            return c.json({ message: 'No recent tickets found' }, 404);
        }
        return c.json(tickets);
    } catch (error) {
        console.error('Error fetching recent tickets:', error);
        return c.json({ error: 'Failed to fetch recent tickets' }, 500);
    }
}

// Search tickets
export const searchTickets = async (c: Context) => {
    const searchTerm = c.req.query('q')
    if (!searchTerm) {
        return c.json({ error: 'Search term is required' }, 400);
    }
    
    try {
        const tickets = await supportService.searchTicketsService(searchTerm);
        if (tickets.length === 0) {
            return c.json({ message: `No tickets found for "${searchTerm}"` }, 404);
        }
        return c.json(tickets);
    } catch (error) {
        console.error('Error searching tickets:', error);
        return c.json({ error: 'Failed to search tickets' }, 500);
    }
}