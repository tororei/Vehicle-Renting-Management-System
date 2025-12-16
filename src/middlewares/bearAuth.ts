// Load environment variables automatically
import "dotenv/config";
import { type Next, type Context } from "hono";
import jwt from "jsonwebtoken";

interface DecodedToken {
    user_id: number;         
    email: string;             
    role: 'admin' | 'user';    
    iat?: number;              
    exp?: number;              
}

type UserRole = 'admin' | 'user' | 'both';

declare module "hono" {
    interface Context {
        user?: DecodedToken;
    }
}

//   Verifies the validity of a JWT token
export const verifyToken = async (token: string, secret: string): Promise<DecodedToken | null> => {
    try {
        console.log('🔐 Verify Token - Secret exists:', !!secret);
        console.log('🔐 Verify Token - Secret length:', secret?.length || 0);
        console.log('🔐 Verify Token - Token length:', token.length);
        
        const decoded = jwt.verify(token, secret) as DecodedToken;
        console.log('✅ Token verified successfully:', decoded);
        return decoded;
    } catch (error: any) {
        console.error('❌ Token verification failed:', error.message);
        console.error('❌ Token verification error name:', error.name);
        
        // More specific error handling
        if (error.name === 'JsonWebTokenError') {
            console.error('❌ JWT Error - Invalid token signature');
        } else if (error.name === 'TokenExpiredError') {
            console.error('❌ JWT Error - Token expired');
        } else if (error.name === 'NotBeforeError') {
            console.error('❌ JWT Error - Token not active');
        }
        
        return null;
    }
}

//   Main authentication and authorization middleware
export const authMiddleware = async (c: Context, next: Next, requiredRole: UserRole) => {
    console.log('\n=== 🔐 AUTH MIDDLEWARE START ===');
    
    // Extract the Authorization header from the request
    const authHeader = c.req.header("Authorization");
    const method = c.req.method;
    const path = c.req.path;

    console.log('🔐 Request:', method, path);
    console.log('🔐 Authorization header exists:', !!authHeader);
    console.log('🔐 Required role:', requiredRole);

    if (!authHeader) {
        console.log('❌ No Authorization header');
        return c.json({ error: "Authorization header is required" }, 401);
    }

    if (!authHeader.startsWith("Bearer ")) {
        console.log('❌ No Bearer token prefix. Header:', authHeader.substring(0, 50) + '...');
        return c.json({ error: "Bearer token is required" }, 401);
    }

    const token = authHeader.substring(7);
    console.log('🔐 Token received (first 50 chars):', token.substring(0, 50) + '...');
    
    // Check JWT secret
    const jwtSecret = process.env.JWT_SECRET;
    console.log('🔐 JWT Secret from env:', jwtSecret ? `Exists (length: ${jwtSecret.length})` : 'MISSING!');

    if (!jwtSecret) {
        console.log('❌ JWT_SECRET environment variable is not set');
        return c.json({ error: "Server configuration error" }, 500);
    }

    const decoded = await verifyToken(token, jwtSecret);

    if (!decoded) {
        console.log('❌ Token verification failed - returning 401');
        return c.json({ error: "Invalid or expired token" }, 401);
    }

    console.log('🔐 Decoded token - user_id:', decoded.user_id);
    console.log('🔐 Decoded token - email:', decoded.email);
    console.log('🔐 Decoded token - role:', decoded.role);
    console.log('🔐 Required role:', requiredRole);

    // Check if user has the required role for this route
    if (requiredRole === "both") {
        // Allow access for both admin and user roles
        if (decoded.role === "admin" || decoded.role === "user") {
            // FIX: Use c.set() to store user in context
            c.set('user', decoded);
            console.log('✅ Access granted for both roles - user stored with c.set()');
            console.log('=== 🔐 AUTH MIDDLEWARE END - SUCCESS ===\n');
            return next();
        }
    } else if (decoded.role === requiredRole) {
        // FIX: Use c.set() to store user in context
        c.set('user', decoded);
        console.log('✅ Access granted for role:', requiredRole, '- user stored with c.set()');
        console.log('=== 🔐 AUTH MIDDLEWARE END - SUCCESS ===\n');
        return next();
    }

    console.log('❌ Insufficient permissions. User role:', decoded.role, 'Required:', requiredRole);
    console.log('=== 🔐 AUTH MIDDLEWARE END - FAILURE ===\n');
    return c.json({ error: "Insufficient permissions" }, 403);
}

/**
 * Pre-configured middleware functions for common authorization scenarios
 */
export const adminRoleAuth = async (c: Context, next: Next) => await authMiddleware(c, next, "admin");
export const userRoleAuth = async (c: Context, next: Next) => await authMiddleware(c, next, "user");
export const bothRolesAuth = async (c: Context, next: Next) => await authMiddleware(c, next, "both");