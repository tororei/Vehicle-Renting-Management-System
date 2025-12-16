import { type Context } from "hono"
import * as vehicleService from "./vehicle.service.js"

export const getAllVehicles = async (c: Context) => {
    try {
        const vehicles = await vehicleService.getAllVehiclesService();
        if (vehicles.length === 0) {
            return c.json({ message: 'No vehicles found' }, 404);
        }
        return c.json(vehicles);
    } catch (error) {
        console.error('Error fetching vehicles:', error);
        return c.json({ error: 'Failed to fetch vehicles' }, 500);
    }
}

// Get vehicle by ID
export const getVehicleById = async (c: Context) => {
    const vehicle_id = parseInt(c.req.param('vehicle_id'))
    try {
        const result = await vehicleService.getVehicleByIdService(vehicle_id);
        if (result === null) {
            return c.json({ error: 'Vehicle not found' }, 404);
        }
        return c.json(result);
    } catch (error) {
        console.error('Error fetching vehicle:', error);
        return c.json({ error: 'Failed to fetch vehicle' }, 500);
    }
}

// Get vehicles by availability
export const getVehiclesByAvailability = async (c: Context) => {
    const availability = c.req.param('availability')
    try {
        const result = await vehicleService.getVehiclesByAvailabilityService(availability);
        if (result.length === 0) {
            return c.json({ message: `No vehicles found with availability: ${availability}` }, 404);
        }
        return c.json(result);
    } catch (error) {
        console.error('Error fetching vehicles by availability:', error);
        return c.json({ error: 'Failed to fetch vehicles by availability' }, 500);
    }
}

// Get available vehicles (convenience endpoint)
export const getAvailableVehicles = async (c: Context) => {
    try {
        const result = await vehicleService.getAvailableVehiclesService();
        if (result.length === 0) {
            return c.json({ message: 'No available vehicles found' }, 404);
        }
        return c.json(result);
    } catch (error) {
        console.error('Error fetching available vehicles:', error);
        return c.json({ error: 'Failed to fetch available vehicles' }, 500);
    }
}

// Create new vehicle
export const createVehicle = async (c: Context) => {
    const body = await c.req.json() as {
        vehicle_spec_id: number,
        rental_rate: number,
        availability?: string
    }
    try {
        const result = await vehicleService.createVehicleService(
            body.vehicle_spec_id,
            body.rental_rate,
            body.availability || 'available'
        );
        if (result === "Failed to create vehicle") {
            return c.json({ message: result }, 500);
        } else {
            return c.json({ message: result }, 201);
        }
    } catch (error) {
        console.error('Error creating vehicle:', error);
        return c.json({ error: 'Failed to create vehicle' }, 500);
    }
}

// Update vehicle
export const updateVehicle = async (c: Context) => {
    const vehicle_id = Number(c.req.param('vehicle_id'))
    const body = await c.req.json() as {
        vehicle_spec_id?: number,
        rental_rate?: number,
        availability?: string
    }
    try {
        // Check if vehicle exists
        const checkIfExists = await vehicleService.getVehicleByIdService(vehicle_id);
        if (checkIfExists === null) {
            return c.json({ error: 'Vehicle not found' }, 404);
        }
        
        const result = await vehicleService.updateVehicleService(
            vehicle_id,
            body.vehicle_spec_id || checkIfExists.vehicle_spec_id,
            body.rental_rate || checkIfExists.rental_rate,
            body.availability || checkIfExists.availability
        );
        
        if (result === "Failed to update vehicle") {
            return c.json({ error: result }, 500);
        }
        return c.json({ message: result }, 200);
    } catch (error) {
        console.error('Error updating vehicle:', error);
        return c.json({ error: 'Failed to update vehicle' }, 500);
    }
}

// Update vehicle availability only
export const updateVehicleAvailability = async (c: Context) => {
    const vehicle_id = Number(c.req.param('vehicle_id'))
    const body = await c.req.json() as {
        availability: string
    }
    try {
        // Check if vehicle exists
        const checkIfExists = await vehicleService.getVehicleByIdService(vehicle_id);
        if (checkIfExists === null) {
            return c.json({ error: 'Vehicle not found' }, 404);
        }
        
        const result = await vehicleService.updateVehicleAvailabilityService(
            vehicle_id,
            body.availability
        );
        
        if (result === "Failed to update vehicle availability") {
            return c.json({ error: result }, 500);
        }
        return c.json({ message: result }, 200);
    } catch (error) {
        console.error('Error updating vehicle availability:', error);
        return c.json({ error: 'Failed to update vehicle availability' }, 500);
    }
}

// Update vehicle rental rate only
export const updateVehicleRentalRate = async (c: Context) => {
    const vehicle_id = Number(c.req.param('vehicle_id'))
    const body = await c.req.json() as {
        rental_rate: number
    }
    try {
        // Check if vehicle exists
        const checkIfExists = await vehicleService.getVehicleByIdService(vehicle_id);
        if (checkIfExists === null) {
            return c.json({ error: 'Vehicle not found' }, 404);
        }
        
        const result = await vehicleService.updateVehicleRentalRateService(
            vehicle_id,
            body.rental_rate
        );
        
        if (result === "Failed to update vehicle rental rate") {
            return c.json({ error: result }, 500);
        }
        return c.json({ message: result }, 200);
    } catch (error) {
        console.error('Error updating vehicle rental rate:', error);
        return c.json({ error: 'Failed to update vehicle rental rate' }, 500);
    }
}

// Delete vehicle
export const deleteVehicle = async (c: Context) => {
    const vehicle_id = parseInt(c.req.param('vehicle_id'))
    
    try {
        // Check if vehicle exists
        const check = await vehicleService.getVehicleByIdService(vehicle_id);
        if (check === null) {
            return c.json({ error: 'Vehicle not found' }, 404);
        }
        
        // Delete vehicle
        const result = await vehicleService.deleteVehicleService(vehicle_id);
        if (result === "Failed to delete vehicle") {
            return c.json({ error: result }, 500);
        }
        return c.json({ message: result }, 200);
    } catch (error) {
        console.error('Error deleting vehicle:', error);
        return c.json({ error: 'Failed to delete vehicle' }, 500);
    }
}