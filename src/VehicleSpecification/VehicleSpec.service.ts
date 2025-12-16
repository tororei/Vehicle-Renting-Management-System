import { getDbPool } from "../db/config.js"

export interface VehicleSpecificationResponse {
    vehicleSpec_id: number;
    manufacturer: string;
    model: string;
    year: number;
    fuel_type: string;
    engine_capacity: number;
    transmission: string;
    seating_capacity: number;
    color: string;
    features: string;
    // NO image fields - they don't exist in the table
}

// Get all Vehicle Specifications
export const getAllVehicleSpecsService = async (): Promise<VehicleSpecificationResponse[]> => {
    const db = getDbPool();
    const result = await db.request().query('SELECT * FROM VehicleSpecification');
    return result.recordset;
}

// Get Vehicle Specification by ID
export const getVehicleSpecByIdService = async (vehicleSpec_id: number): Promise<VehicleSpecificationResponse | null> => {
    const db = getDbPool();
    const result = await db.request()
        .input('vehicleSpec_id', vehicleSpec_id)
        .query('SELECT * FROM VehicleSpecification WHERE vehicleSpec_id = @vehicleSpec_id');
    return result.recordset[0] || null;
}

// Create new Vehicle Specification
export const createVehicleSpecService = async (
    manufacturer: string,
    model: string,
    year: number,
    fuel_type: string,
    engine_capacity: number,
    transmission: string,
    seating_capacity: number,
    color: string,
    features: string
    // NO image parameters
): Promise<string> => {
    const db = getDbPool();
    const result = await db.request()
        .input('manufacturer', manufacturer)
        .input('model', model)
        .input('year', year)
        .input('fuel_type', fuel_type)
        .input('engine_capacity', engine_capacity)
        .input('transmission', transmission)
        .input('seating_capacity', seating_capacity)
        .input('color', color)
        .input('features', features)
        .query(`
            INSERT INTO VehicleSpecification 
            (manufacturer, model, year, fuel_type, engine_capacity, transmission, seating_capacity, color, features) 
            OUTPUT INSERTED.* 
            VALUES (@manufacturer, @model, @year, @fuel_type, @engine_capacity, @transmission, @seating_capacity, @color, @features)
        `);
    return result.rowsAffected[0] === 1 ? "Vehicle Specification Created Successfully" : "Failed to create vehicle specification"
}

// Update Vehicle Specification by ID
export const updateVehicleSpecService = async (
    vehicleSpec_id: number,
    manufacturer: string,
    model: string,
    year: number,
    fuel_type: string,
    engine_capacity: number,
    transmission: string,
    seating_capacity: number,
    color: string,
    features: string
    // NO image parameters
): Promise<string> => {
    const db = getDbPool();
    const result = await db.request()
        .input('vehicleSpec_id', vehicleSpec_id)
        .input('manufacturer', manufacturer)
        .input('model', model)
        .input('year', year)
        .input('fuel_type', fuel_type)
        .input('engine_capacity', engine_capacity)
        .input('transmission', transmission)
        .input('seating_capacity', seating_capacity)
        .input('color', color)
        .input('features', features)
        .query(`
            UPDATE VehicleSpecification 
            SET manufacturer = @manufacturer, model = @model, year = @year, 
                fuel_type = @fuel_type, engine_capacity = @engine_capacity, 
                transmission = @transmission, seating_capacity = @seating_capacity, 
                color = @color, features = @features
            OUTPUT INSERTED.* 
            WHERE vehicleSpec_id = @vehicleSpec_id
        `);
    return result.rowsAffected[0] === 1 ? "Vehicle Specification Updated Successfully" : "Failed to update vehicle specification"
}

// Delete Vehicle Specification by ID
export const deleteVehicleSpecService = async (vehicleSpec_id: number): Promise<string> => {
    const db = getDbPool();
    const result = await db.request()
        .input('vehicleSpec_id', vehicleSpec_id)
        .query('DELETE FROM VehicleSpecification OUTPUT DELETED.* WHERE vehicleSpec_id = @vehicleSpec_id');
    return result.rowsAffected[0] === 1 ? "Vehicle Specification deleted successfully" : "Failed to delete vehicle specification"
}

// Get vehicles by manufacturer
export const getVehiclesByManufacturerService = async (manufacturer: string): Promise<VehicleSpecificationResponse[]> => {
    const db = getDbPool();
    const result = await db.request()
        .input('manufacturer', manufacturer)
        .query('SELECT * FROM VehicleSpecification WHERE manufacturer = @manufacturer');
    return result.recordset;
}