import { getDbPool } from "../db/config.js"

export interface CustomerSupportTicketResponse {
    ticket_id: number;
    user_id: number;
    subject: string;
    description: string;
    status: string;
    created_at: string;
    updated_at: string;
    // Joined fields from Users
    user_first_name?: string;
    user_last_name?: string;
    user_email?: string;
    user_phone?: string;
}

// Get all Customer Support Tickets with User Details
export const getAllTicketsService = async (): Promise<CustomerSupportTicketResponse[]> => {
    const db = getDbPool();
    const result = await db.request().query(`
        SELECT 
            t.*,
            u.first_name as user_first_name,
            u.last_name as user_last_name,
            u.email as user_email,
            u.contact_phone as user_phone
        FROM CustomerSupportTickets t
        INNER JOIN Users u ON t.user_id = u.user_id
        ORDER BY t.created_at DESC
    `);
    return result.recordset;
}

// Get Ticket by ID with User Details
export const getTicketByIdService = async (ticket_id: number): Promise<CustomerSupportTicketResponse | null> => {
    const db = getDbPool();
    const result = await db.request()
        .input('ticket_id', ticket_id)
        .query(`
            SELECT 
                t.*,
                u.first_name as user_first_name,
                u.last_name as user_last_name,
                u.email as user_email,
                u.contact_phone as user_phone
            FROM CustomerSupportTickets t
            INNER JOIN Users u ON t.user_id = u.user_id
            WHERE t.ticket_id = @ticket_id
        `);
    return result.recordset[0] || null;
}

// Get Tickets by User ID
export const getTicketsByUserIdService = async (user_id: number): Promise<CustomerSupportTicketResponse[]> => {
    const db = getDbPool();
    const result = await db.request()
        .input('user_id', user_id)
        .query(`
            SELECT 
                t.*,
                u.first_name as user_first_name,
                u.last_name as user_last_name,
                u.email as user_email,
                u.contact_phone as user_phone
            FROM CustomerSupportTickets t
            INNER JOIN Users u ON t.user_id = u.user_id
            WHERE t.user_id = @user_id
            ORDER BY t.created_at DESC
        `);
    return result.recordset;
}

// Get Tickets by Status with User Details
export const getTicketsByStatusService = async (status: string): Promise<CustomerSupportTicketResponse[]> => {
    const db = getDbPool();
    const result = await db.request()
        .input('status', status)
        .query(`
            SELECT 
                t.*,
                u.first_name as user_first_name,
                u.last_name as user_last_name,
                u.email as user_email,
                u.contact_phone as user_phone
            FROM CustomerSupportTickets t
            INNER JOIN Users u ON t.user_id = u.user_id
            WHERE t.status = @status
            ORDER BY t.created_at DESC
        `);
    return result.recordset;
}

// Create new Ticket
export const createTicketService = async (
    user_id: number,
    subject: string,
    description: string,
    status: string = 'Open'
): Promise<string> => {
    const db = getDbPool();
    const result = await db.request()
        .input('user_id', user_id)
        .input('subject', subject)
        .input('description', description)
        .input('status', status)
        .query(`
            INSERT INTO CustomerSupportTickets 
            (user_id, subject, description, status) 
            OUTPUT INSERTED.* 
            VALUES (@user_id, @subject, @description, @status)
        `);
    return result.rowsAffected[0] === 1 ? "Support Ticket Created Successfully" : "Failed to create support ticket"
}

// Update Ticket by ID
export const updateTicketService = async (
    ticket_id: number,
    user_id: number,
    subject: string,
    description: string,
    status: string
): Promise<string> => {
    const db = getDbPool();
    const result = await db.request()
        .input('ticket_id', ticket_id)
        .input('user_id', user_id)
        .input('subject', subject)
        .input('description', description)
        .input('status', status)
        .query(`
            UPDATE CustomerSupportTickets 
            SET user_id = @user_id, 
                subject = @subject, 
                description = @description, 
                status = @status,
                updated_at = GETDATE()
            OUTPUT INSERTED.* 
            WHERE ticket_id = @ticket_id
        `);
    return result.rowsAffected[0] === 1 ? "Support Ticket Updated Successfully" : "Failed to update support ticket"
}

// Update Ticket Status
export const updateTicketStatusService = async (
    ticket_id: number,
    status: string
): Promise<string> => {
    const db = getDbPool();
    const result = await db.request()
        .input('ticket_id', ticket_id)
        .input('status', status)
        .query(`
            UPDATE CustomerSupportTickets 
            SET status = @status,
                updated_at = GETDATE()
            OUTPUT INSERTED.* 
            WHERE ticket_id = @ticket_id
        `);
    return result.rowsAffected[0] === 1 ? "Ticket Status Updated Successfully" : "Failed to update ticket status"
}

// Delete Ticket by ID
export const deleteTicketService = async (ticket_id: number): Promise<string> => {
    const db = getDbPool();
    const result = await db.request()
        .input('ticket_id', ticket_id)
        .query('DELETE FROM CustomerSupportTickets OUTPUT DELETED.* WHERE ticket_id = @ticket_id');
    return result.rowsAffected[0] === 1 ? "Support Ticket deleted successfully" : "Failed to delete support ticket"
}

// Get Ticket Statistics
export const getTicketStatisticsService = async (): Promise<any> => {
    const db = getDbPool();
    const result = await db.request()
        .query(`
            SELECT 
                status,
                COUNT(*) as count,
                AVG(DATEDIFF(DAY, created_at, COALESCE(updated_at, GETDATE()))) as avg_days_open
            FROM CustomerSupportTickets 
            GROUP BY status
        `);
    return result.recordset;
}

// Get Recent Tickets with User Details
export const getRecentTicketsService = async (limit: number = 10): Promise<CustomerSupportTicketResponse[]> => {
    const db = getDbPool();
    const result = await db.request()
        .input('limit', limit)
        .query(`
            SELECT TOP (@limit)
                t.*,
                u.first_name as user_first_name,
                u.last_name as user_last_name,
                u.email as user_email,
                u.contact_phone as user_phone
            FROM CustomerSupportTickets t
            INNER JOIN Users u ON t.user_id = u.user_id
            ORDER BY t.created_at DESC
        `);
    return result.recordset;
}

// Search Tickets by Subject or Description
export const searchTicketsService = async (searchTerm: string): Promise<CustomerSupportTicketResponse[]> => {
    const db = getDbPool();
    const result = await db.request()
        .input('searchTerm', `%${searchTerm}%`)
        .query(`
            SELECT 
                t.*,
                u.first_name as user_first_name,
                u.last_name as user_last_name,
                u.email as user_email,
                u.contact_phone as user_phone
            FROM CustomerSupportTickets t
            INNER JOIN Users u ON t.user_id = u.user_id
            WHERE t.subject LIKE @searchTerm OR t.description LIKE @searchTerm
            ORDER BY t.created_at DESC
        `);
    return result.recordset;
}