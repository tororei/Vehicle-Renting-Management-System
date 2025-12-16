import { getDbPool } from "../db/config.js"

export interface VehicleResponse {
    vehicle_id: number;
    vehicle_spec_id: number;
    rental_rate: number;
    availability: string;
    created_at: string;
    updated_at: string;
    // Joined fields from VehicleSpecification
    manufacturer?: string;
    model?: string;
    year?: number;
    fuel_type?: string;
    engine_capacity?: number;
    transmission?: string;
    seating_capacity?: number;
    color?: string;
    features?: string;
}

// Get all Vehicles with JOIN
export const getAllVehiclesService = async (): Promise<VehicleResponse[]> => {
    const db = getDbPool();
    const result = await db.request().query(`
        SELECT 
            v.*,
            vs.manufacturer,
            vs.model,
            vs.year,
            vs.fuel_type,
            vs.engine_capacity,
            vs.transmission,
            vs.seating_capacity,
            vs.color,
            vs.features
        FROM Vehicles v
        INNER JOIN VehicleSpecification vs ON v.vehicle_spec_id = vs.vehicleSpec_id
    `);
    return result.recordset;
}

// Get Vehicle by ID with JOIN
export const getVehicleByIdService = async (vehicle_id: number): Promise<VehicleResponse | null> => {
    const db = getDbPool();
    const result = await db.request()
        .input('vehicle_id', vehicle_id)
        .query(`
            SELECT 
                v.*,
                vs.manufacturer,
                vs.model,
                vs.year,
                vs.fuel_type,
                vs.engine_capacity,
                vs.transmission,
                vs.seating_capacity,
                vs.color,
                vs.features
            FROM Vehicles v
            INNER JOIN VehicleSpecification vs ON v.vehicle_spec_id = vs.vehicleSpec_id
            WHERE v.vehicle_id = @vehicle_id
        `);
    return result.recordset[0] || null;
}

// Get Vehicles by availability status with JOIN
export const getVehiclesByAvailabilityService = async (availability: string): Promise<VehicleResponse[]> => {
    const db = getDbPool();
    const result = await db.request()
        .input('availability', availability)
        .query(`
            SELECT 
                v.*,
                vs.manufacturer,
                vs.model,
                vs.year,
                vs.fuel_type,
                vs.engine_capacity,
                vs.transmission,
                vs.seating_capacity,
                vs.color,
                vs.features
            FROM Vehicles v
            INNER JOIN VehicleSpecification vs ON v.vehicle_spec_id = vs.vehicleSpec_id
            WHERE v.availability = @availability
        `);
    return result.recordset;
}

// Get Available Vehicles with specifications (convenience method)
export const getAvailableVehiclesService = async (): Promise<VehicleResponse[]> => {
    const db = getDbPool();
    const result = await db.request().query(`
        SELECT 
            v.*,
            vs.manufacturer,
            vs.model,
            vs.year,
            vs.fuel_type,
            vs.engine_capacity,
            vs.transmission,
            vs.seating_capacity,
            vs.color,
            vs.features
        FROM Vehicles v
        INNER JOIN VehicleSpecification vs ON v.vehicle_spec_id = vs.vehicleSpec_id
        WHERE v.availability = 'available'
    `);
    return result.recordset;
}

// Create new Vehicle
export const createVehicleService = async (
    vehicle_spec_id: number,
    rental_rate: number,
    availability: string = 'available'
): Promise<string> => {
    const db = getDbPool();
    const result = await db.request()
        .input('vehicle_spec_id', vehicle_spec_id)
        .input('rental_rate', rental_rate)
        .input('availability', availability)
        .query(`
            INSERT INTO Vehicles 
            (vehicle_spec_id, rental_rate, availability) 
            OUTPUT INSERTED.* 
            VALUES (@vehicle_spec_id, @rental_rate, @availability)
        `);
    return result.rowsAffected[0] === 1 ? "Vehicle Created Successfully" : "Failed to create vehicle"
}

// Update Vehicle by ID
export const updateVehicleService = async (
    vehicle_id: number,
    vehicle_spec_id: number,
    rental_rate: number,
    availability: string
): Promise<string> => {
    const db = getDbPool();
    const result = await db.request()
        .input('vehicle_id', vehicle_id)
        .input('vehicle_spec_id', vehicle_spec_id)
        .input('rental_rate', rental_rate)
        .input('availability', availability)
        .query(`
            UPDATE Vehicles 
            SET vehicle_spec_id = @vehicle_spec_id, 
                rental_rate = @rental_rate, 
                availability = @availability,
                updated_at = GETDATE()
            OUTPUT INSERTED.* 
            WHERE vehicle_id = @vehicle_id
        `);
    return result.rowsAffected[0] === 1 ? "Vehicle Updated Successfully" : "Failed to update vehicle"
}

// Update only vehicle availability
export const updateVehicleAvailabilityService = async (
    vehicle_id: number,
    availability: string
): Promise<string> => {
    const db = getDbPool();
    const result = await db.request()
        .input('vehicle_id', vehicle_id)
        .input('availability', availability)
        .query(`
            UPDATE Vehicles 
            SET availability = @availability,
                updated_at = GETDATE()
            OUTPUT INSERTED.* 
            WHERE vehicle_id = @vehicle_id
        `);
    return result.rowsAffected[0] === 1 ? "Vehicle Availability Updated Successfully" : "Failed to update vehicle availability"
}

// Update only rental rate
export const updateVehicleRentalRateService = async (
    vehicle_id: number,
    rental_rate: number
): Promise<string> => {
    const db = getDbPool();
    const result = await db.request()
        .input('vehicle_id', vehicle_id)
        .input('rental_rate', rental_rate)
        .query(`
            UPDATE Vehicles 
            SET rental_rate = @rental_rate,
                updated_at = GETDATE()
            OUTPUT INSERTED.* 
            WHERE vehicle_id = @vehicle_id
        `);
    return result.rowsAffected[0] === 1 ? "Vehicle Rental Rate Updated Successfully" : "Failed to update vehicle rental rate"
}

// Delete Vehicle by ID
export const deleteVehicleService = async (vehicle_id: number): Promise<string> => {
    const db = getDbPool();
    const result = await db.request()
        .input('vehicle_id', vehicle_id)
        .query('DELETE FROM Vehicles OUTPUT DELETED.* WHERE vehicle_id = @vehicle_id');
    return result.rowsAffected[0] === 1 ? "Vehicle deleted successfully" : "Failed to delete vehicle"
}