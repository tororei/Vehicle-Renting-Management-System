import sql from 'mssql';
import dotenv from 'dotenv';

dotenv.config();

const config: sql.config = {
    user: process.env.SQL_USER || '',
    password: process.env.SQL_PASSWORD || '',
    server: process.env.SQL_SERVER || '',
    database: process.env.SQL_DATABASE || '',
    port: parseInt(process.env.SQL_PORT || '1433'),
    options: {
        encrypt: false,
        trustServerCertificate: true,
        enableArithAbort: true
    },
    pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000
    }
};

let globalPool: sql.ConnectionPool | null = null;

const initDatabaseConnection = async (): Promise<sql.ConnectionPool> => {
    if (globalPool && globalPool.connected) {
        console.log('Using existing database connection');
        return globalPool;
    }
    try {
        globalPool = await sql.connect(config);
        console.log('✅ Connected to MSSQL Database');
        return globalPool;
    } catch (error) {
        console.error('❌ Database Connection Failed!', error);
        throw error;
    }
};

export const getDbPool = (): sql.ConnectionPool => {
    if (!globalPool) {
        throw new Error('Database not connected. Call initDatabaseConnection() first.');
    }
    return globalPool;
};

export default initDatabaseConnection;
