import { Hono } from 'hono'
import * as vehicleSpecControllers from './VehicleSpec.controller.js'

const vehicleSpecRoutes = new Hono()

// Get all vehicle specifications
vehicleSpecRoutes.get('/vehicle-specs', vehicleSpecControllers.getAllVehicleSpecs)

// Get vehicle specification by ID
vehicleSpecRoutes.get('/vehicle-specs/:vehicleSpec_id', vehicleSpecControllers.getVehicleSpecById)

// Get vehicles by manufacturer
vehicleSpecRoutes.get('/vehicle-specs/manufacturer/:manufacturer', vehicleSpecControllers.getVehiclesByManufacturer)

// Create a new vehicle specification
vehicleSpecRoutes.post('/vehicle-specs', vehicleSpecControllers.createVehicleSpec)

// Update a vehicle specification
vehicleSpecRoutes.put('/vehicle-specs/:vehicleSpec_id', vehicleSpecControllers.updateVehicleSpec)

// Delete a vehicle specification
vehicleSpecRoutes.delete('/vehicle-specs/:vehicleSpec_id', vehicleSpecControllers.deleteVehicleSpec)

// Remove these endpoints since they don't work without image columns:
// vehicleSpecRoutes.get('/vehicle-specs/interior/images', vehicleSpecControllers.getVehiclesWithInterior)
// vehicleSpecRoutes.get('/vehicle-specs/all-images', vehicleSpecControllers.getVehiclesWithAllImages)

export default vehicleSpecRoutes