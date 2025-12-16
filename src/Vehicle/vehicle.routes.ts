import { Hono } from 'hono'
import * as vehicleControllers from './vehicle.controller.js'
// import { adminRoleAuth } from 'src/middleware/bearAuth.js' 

const vehicleRoutes = new Hono()

// Get all vehicles 
vehicleRoutes.get('/vehicles', vehicleControllers.getAllVehicles)

// Get available vehicles
vehicleRoutes.get('/vehicles/available', vehicleControllers.getAvailableVehicles)

// Get vehicles by availability status
vehicleRoutes.get('/vehicles/availability/:availability', vehicleControllers.getVehiclesByAvailability)

// Get vehicle by ID with specifications
vehicleRoutes.get('/vehicles/:vehicle_id', vehicleControllers.getVehicleById)

// Create a new vehicle
vehicleRoutes.post('/vehicles', vehicleControllers.createVehicle)

// Update a vehicle
vehicleRoutes.put('/vehicles/:vehicle_id', vehicleControllers.updateVehicle)

// Update vehicle availability only
vehicleRoutes.patch('/vehicles/:vehicle_id/availability', vehicleControllers.updateVehicleAvailability)

// Update vehicle rental rate only
vehicleRoutes.patch('/vehicles/:vehicle_id/rental-rate', vehicleControllers.updateVehicleRentalRate)

// Delete a vehicle
vehicleRoutes.delete('/vehicles/:vehicle_id', vehicleControllers.deleteVehicle)

export default vehicleRoutes