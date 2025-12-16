import { type Context } from "hono"
import * as vehicleSpecService from "./VehicleSpec.service.js"

export const getAllVehicleSpecs = async (c: Context) => {
    try {
        const vehicleSpecs = await vehicleSpecService.getAllVehicleSpecsService();
        if (vehicleSpecs.length === 0) {
            return c.json({ message: 'No vehicle specifications found' }, 404);
        }
        return c.json(vehicleSpecs);
    } catch (error) {
        console.error('Error fetching vehicle specifications:', error);
        return c.json({ error: 'Failed to fetch vehicle specifications' }, 500);
    }
}

// Get vehicle specification by ID
export const getVehicleSpecById = async (c: Context) => {
    const vehicleSpec_id = parseInt(c.req.param('vehicleSpec_id'))
    try {
        const result = await vehicleSpecService.getVehicleSpecByIdService(vehicleSpec_id);
        if (result === null) {
            return c.json({ error: 'Vehicle specification not found' }, 404);
        }
        return c.json(result);
    } catch (error) {
        console.error('Error fetching vehicle specification:', error);
        return c.json({ error: 'Failed to fetch vehicle specification' }, 500);
    }
}

// Create new vehicle specification
export const createVehicleSpec = async (c: Context) => {
    const body = await c.req.json() as {
        manufacturer: string,
        model: string,
        year: number,
        fuel_type: string,
        engine_capacity: number,
        transmission: string,
        seating_capacity: number,
        color: string,
        features: string
        // NO image fields
    }
    try {
        const result = await vehicleSpecService.createVehicleSpecService(
            body.manufacturer,
            body.model,
            body.year,
            body.fuel_type,
            body.engine_capacity,
            body.transmission,
            body.seating_capacity,
            body.color,
            body.features
            // NO image parameters
        );
        if (result === "Failed to create vehicle specification") {
            return c.json({ message: result }, 500);
        } else {
            return c.json({ message: result }, 201);
        }
    } catch (error) {
        console.error('Error creating vehicle specification:', error);
        return c.json({ error: 'Failed to create vehicle specification' }, 500);
    }
}

// Update vehicle specification
export const updateVehicleSpec = async (c: Context) => {
    const vehicleSpec_id = Number(c.req.param('vehicleSpec_id'))
    const body = await c.req.json() as {
        manufacturer?: string,
        model?: string,
        year?: number,
        fuel_type?: string,
        engine_capacity?: number,
        transmission?: string,
        seating_capacity?: number,
        color?: string,
        features?: string
        // NO image fields
    }
    try {
        // Check if vehicle specification exists
        const checkIfExists = await vehicleSpecService.getVehicleSpecByIdService(vehicleSpec_id);
        if (checkIfExists === null) {
            return c.json({ error: 'Vehicle specification not found' }, 404);
        }
        
        const result = await vehicleSpecService.updateVehicleSpecService(
            vehicleSpec_id,
            body.manufacturer || checkIfExists.manufacturer,
            body.model || checkIfExists.model,
            body.year || checkIfExists.year,
            body.fuel_type || checkIfExists.fuel_type,
            body.engine_capacity || checkIfExists.engine_capacity,
            body.transmission || checkIfExists.transmission,
            body.seating_capacity || checkIfExists.seating_capacity,
            body.color || checkIfExists.color,
            body.features || checkIfExists.features
            // NO image parameters
        );
        
        if (result === "Failed to update vehicle specification") {
            return c.json({ error: result }, 500);
        }
        return c.json({ message: result }, 200);
    } catch (error) {
        console.error('Error updating vehicle specification:', error);
        return c.json({ error: 'Failed to update vehicle specification' }, 500);
    }
}

// Delete vehicle specification
export const deleteVehicleSpec = async (c: Context) => {
    const vehicleSpec_id = parseInt(c.req.param('vehicleSpec_id'))
    
    try {
        // Check if vehicle specification exists
        const check = await vehicleSpecService.getVehicleSpecByIdService(vehicleSpec_id);
        if (check === null) {
            return c.json({ error: 'Vehicle specification not found' }, 404);
        }
        
        // Delete vehicle specification
        const result = await vehicleSpecService.deleteVehicleSpecService(vehicleSpec_id);
        if (result === "Failed to delete vehicle specification") {
            return c.json({ error: result }, 500);
        }
        return c.json({ message: result }, 200);
    } catch (error) {
        console.error('Error deleting vehicle specification:', error);
        return c.json({ error: 'Failed to delete vehicle specification' }, 500);
    }
}

// Get vehicles by manufacturer
export const getVehiclesByManufacturer = async (c: Context) => {
    const manufacturer = c.req.param('manufacturer')
    try {
        const vehicles = await vehicleSpecService.getVehiclesByManufacturerService(manufacturer);
        if (vehicles.length === 0) {
            return c.json({ message: `No vehicles found for manufacturer: ${manufacturer}` }, 404);
        }
        return c.json(vehicles);
    } catch (error) {
        console.error('Error fetching vehicles by manufacturer:', error);
        return c.json({ error: 'Failed to fetch vehicles by manufacturer' }, 500);
    }
}