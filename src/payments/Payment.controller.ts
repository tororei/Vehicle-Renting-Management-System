// controllers/payments.controllers.ts
import type { Context } from "hono";
import { getDbPool } from "../db/config.js";

/* 
   GET ALL PAYMENTS (Admin only)
   Includes vehicle images from VehicleSpecification (image1, image2, image3)
*/
export const getAllPayments = async (c: Context) => {
  try {
    const db = getDbPool();
    const result = await db.request().query(`
      SELECT 
        p.*,
        b.booking_date, b.return_date, b.total_amount, b.booking_status,
        u.user_id AS u_id, u.first_name, u.last_name, u.email,
        v.vehicle_id AS v_id, v.rental_rate, v.availability,
        vs.manufacturer, vs.model, vs.year,
        vs.image1, vs.image2, vs.image3
      FROM Payments p
      INNER JOIN Bookings b ON p.booking_id = b.booking_id
      INNER JOIN Users u ON b.user_id = u.user_id
      INNER JOIN Vehicles v ON b.vehicle_id = v.vehicle_id
      INNER JOIN VehicleSpecification vs ON v.vehicle_spec_id = vs.vehicle_spec_id
      ORDER BY p.payment_id DESC
    `);

    return c.json(result.recordset, 200);
  } catch (error) {
    console.error("Error fetching payments:", error);
    return c.json({ error: "Failed to fetch payments" }, 500);
  }
};

/* 
   GET PAYMENTS BY USER ID (User specific) - SIMPLIFIED WORKING VERSION
*/
export const getPaymentsByUserId = async (c: Context) => {
  try {
    const user_id = parseInt(c.req.param("user_id"));
    const db = getDbPool();

    console.log(`✅ Fetching payments for user ID: ${user_id}`);

    // SIMPLIFIED QUERY - FIRST, CHECK IF WE CAN GET BASIC PAYMENT DATA
    try {
      const result = await db.request()
        .input("user_id", user_id)
        .query(`
          SELECT 
            p.*,
            b.booking_date,
            b.return_date,
            b.total_amount,
            b.booking_status
          FROM Payments p
          INNER JOIN Bookings b ON p.booking_id = b.booking_id
          WHERE b.user_id = @user_id
          ORDER BY p.payment_date DESC
        `);

      if (result.recordset.length === 0) {
        console.log(`📭 No payments found for user ID: ${user_id}`);
        return c.json({
          success: true,
          message: "No payments found for this user",
          data: []
        }, 200);
      }

      console.log(`💰 Found ${result.recordset.length} payments for user ${user_id}`);

      // Try to get vehicle details separately for each payment
      const payments = await Promise.all(result.recordset.map(async (row) => {
        try {
          // Get vehicle details for this booking
          const vehicleResult = await db.request()
            .input("booking_id", row.booking_id)
            .query(`
              SELECT 
                v.vehicle_id,
                v.rental_rate,
                v.availability,
                vs.manufacturer,
                vs.model,
                vs.year,
                vs.image1,
                vs.image2,
                vs.image3
              FROM Bookings b
              INNER JOIN Vehicles v ON b.vehicle_id = v.vehicle_id
              INNER JOIN VehicleSpecification vs ON v.vehicle_spec_id = vs.vehicle_spec_id
              WHERE b.booking_id = @booking_id
            `);

          const vehicle = vehicleResult.recordset.length > 0 ? vehicleResult.recordset[0] : null;

          return {
            payment_id: row.payment_id,
            booking_id: row.booking_id,
            amount: row.amount,
            payment_status: row.payment_status,
            payment_date: row.payment_date,
            payment_method: row.payment_method,
            transaction_id: row.transaction_id,
            created_at: row.created_at,
            updated_at: row.updated_at,
            booking: {
              booking_id: row.booking_id,
              booking_date: row.booking_date,
              return_date: row.return_date,
              total_amount: row.total_amount,
              booking_status: row.booking_status,
              vehicle: vehicle ? {
                vehicle_id: vehicle.vehicle_id,
                rental_rate: vehicle.rental_rate,
                availability: vehicle.availability,
                vehicle_specification: {
                  manufacturer: vehicle.manufacturer,
                  model: vehicle.model,
                  year: vehicle.year,
                  images: {
                    image1: vehicle.image1,
                    image2: vehicle.image2,
                    image3: vehicle.image3
                  }
                }
              } : null
            }
          };
        } catch (vehicleError) {
          console.error(`Error fetching vehicle details for booking ${row.booking_id}:`, vehicleError);
          // Return payment without vehicle details if there's an error
          return {
            payment_id: row.payment_id,
            booking_id: row.booking_id,
            amount: row.amount,
            payment_status: row.payment_status,
            payment_date: row.payment_date,
            payment_method: row.payment_method,
            transaction_id: row.transaction_id,
            created_at: row.created_at,
            updated_at: row.updated_at,
            booking: {
              booking_id: row.booking_id,
              booking_date: row.booking_date,
              return_date: row.return_date,
              total_amount: row.total_amount,
              booking_status: row.booking_status,
              vehicle: null
            }
          };
        }
      }));

      return c.json({
        success: true,
        message: "Payments fetched successfully",
        count: payments.length,
        data: payments
      }, 200);

    } catch (queryError) {
      console.error("❌ Database query error:", queryError);
      
      // Fallback to even simpler query
      console.log("🔄 Trying fallback query...");
      
      const fallbackResult = await db.request()
        .input("user_id", user_id)
        .query(`
          SELECT p.*
          FROM Payments p
          WHERE EXISTS (
            SELECT 1 FROM Bookings b 
            WHERE b.booking_id = p.booking_id 
            AND b.user_id = @user_id
          )
          ORDER BY p.payment_date DESC
        `);

      const fallbackPayments = fallbackResult.recordset.map(row => ({
        payment_id: row.payment_id,
        booking_id: row.booking_id,
        amount: row.amount,
        payment_status: row.payment_status,
        payment_date: row.payment_date,
        payment_method: row.payment_method,
        transaction_id: row.transaction_id,
        created_at: row.created_at,
        updated_at: row.updated_at,
        booking: null
      }));

      return c.json({
        success: true,
        message: "Payments fetched (basic data only)",
        count: fallbackPayments.length,
        data: fallbackPayments
      }, 200);
    }

  } catch (error: any) {
    console.error("❌ Error in getPaymentsByUserId:", error);
    
    return c.json({ 
      success: false,
      error: "Failed to fetch payments",
      message: error.message || "Internal server error",
      timestamp: new Date().toISOString()
    }, 500);
  }
};

/* 
   GET PAYMENT BY ID (Admin only) - SIMPLIFIED
*/
export const getPaymentById = async (c: Context) => {
  try {
    const payment_id = parseInt(c.req.param("payment_id"));
    const db = getDbPool();

    const result = await db.request()
      .input("payment_id", payment_id)
      .query(`
        SELECT 
          p.*,
          b.booking_date, b.return_date, b.total_amount, b.booking_status,
          u.first_name, u.last_name, u.email
        FROM Payments p
        INNER JOIN Bookings b ON p.booking_id = b.booking_id
        INNER JOIN Users u ON b.user_id = u.user_id
        WHERE p.payment_id = @payment_id
      `);

    if (result.recordset.length === 0)
      return c.json({ error: "Payment not found" }, 404);

    const payment = result.recordset[0];

    return c.json({
      payment_id: payment.payment_id,
      booking_id: payment.booking_id,
      amount: payment.amount,
      payment_status: payment.payment_status,
      payment_date: payment.payment_date,
      payment_method: payment.payment_method,
      transaction_id: payment.transaction_id,
      created_at: payment.created_at,
      updated_at: payment.updated_at,
      booking: {
        booking_id: payment.booking_id,
        booking_date: payment.booking_date,
        return_date: payment.return_date,
        total_amount: payment.total_amount,
        booking_status: payment.booking_status,
        user: {
          first_name: payment.first_name,
          last_name: payment.last_name,
          email: payment.email
        }
      }
    }, 200);

  } catch (error) {
    console.error("Error fetching payment:", error);
    return c.json({ error: "Failed to fetch payment" }, 500);
  }
};

/* 
   CREATE PAYMENT (User/Admin)
   Supports both regular payments and M-Pesa via Paystack
*/
export const createPayment = async (c: Context) => {
  try {
    const body = await c.req.json();
    const { 
      booking_id, 
      amount, 
      payment_method, 
      transaction_id, 
      payment_status,
      phone, // For M-Pesa payments
      email, // For M-Pesa payments
      action // 'initialize_paystack' for M-Pesa initialization
    } = body;

    const db = getDbPool();

    // If it's a Paystack M-Pesa initialization
    if (action === 'initialize_paystack' && payment_method === 'M-Pesa' && phone) {
      console.log('🔔 Initializing Paystack M-Pesa payment');
      
      // 1. First save payment as Pending
      const result = await db.request()
        .input("booking_id", booking_id)
        .input("amount", amount)
        .input("payment_method", payment_method)
        .input("transaction_id", transaction_id || `temp_${Date.now()}`)
        .input("payment_status", "Pending") // Set as Pending initially
        .query(`
          INSERT INTO Payments (booking_id, amount, payment_method, transaction_id, payment_status)
          OUTPUT INSERTED.*
          VALUES (@booking_id, @amount, @payment_method, @transaction_id, @payment_status)
        `);

      const savedPayment = result.recordset[0];
      
      // 2. Call Paystack API
      try {
        const paystackSecretKey = process.env.PAYSTACK_SECRET_KEY;
        
        if (!paystackSecretKey) {
          throw new Error('Paystack secret key not configured');
        }

        // Clean phone number
        const cleanedPhone = phone.replace(/\D/g, '');
        if (!cleanedPhone.startsWith('254')) {
          throw new Error('Phone number must start with country code 254');
        }

        const paystackPayload = {
          amount: amount * 100, // Convert to kobo
          email: email || `booking_${booking_id}@example.com`,
          currency: 'KES',
          mobile_money: {
            phone: cleanedPhone,
            provider: 'mpesa'
          },
          reference: transaction_id || `ref_${Date.now()}`,
          metadata: {
            booking_id: booking_id,
            payment_id: savedPayment.payment_id
          }
        };

        console.log('📤 Calling Paystack API:', paystackPayload);

        // Call Paystack API
        const paystackResponse = await fetch('https://api.paystack.co/charge', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${paystackSecretKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(paystackPayload)
        });

        const paystackData = await paystackResponse.json();
        console.log('📥 Paystack response:', paystackData);

        if (paystackData.status === true) {
          // Update payment with Paystack reference
          await db.request()
            .input("payment_id", savedPayment.payment_id)
            .input("transaction_id", paystackData.data.reference)
            .query(`
              UPDATE Payments 
              SET transaction_id = @transaction_id
              WHERE payment_id = @payment_id
            `);

          return c.json({
            message: "M-PESA payment initialized successfully",
            payment: savedPayment,
            paystack: {
              success: true,
              reference: paystackData.data.reference,
              display_text: paystackData.data.display_text || 'Check your phone for M-PESA prompt',
              status: paystackData.data.status
            }
          }, 201);
        } else {
          throw new Error(paystackData.message || 'Paystack payment failed');
        }

      } catch (paystackError: any) {
        console.error('❌ Paystack error:', paystackError);
        
        // Update payment status to failed
        await db.request()
          .input("payment_id", savedPayment.payment_id)
          .input("payment_status", "Failed")
          .query(`
            UPDATE Payments 
            SET payment_status = @payment_status
            WHERE payment_id = @payment_id
          `);

        return c.json({
          error: "Paystack payment initialization failed",
          details: paystackError.message
        }, 500);
      }
    }

    // Regular payment creation (for cards or non-Paystack)
    const result = await db.request()
      .input("booking_id", booking_id)
      .input("amount", amount)
      .input("payment_method", payment_method)
      .input("transaction_id", transaction_id)
      .input("payment_status", payment_status || "Completed")
      .query(`
        INSERT INTO Payments (booking_id, amount, payment_method, transaction_id, payment_status)
        OUTPUT INSERTED.*
        VALUES (@booking_id, @amount, @payment_method, @transaction_id, @payment_status)
      `);

    return c.json({
      message: "Payment created successfully",
      payment: result.recordset[0]
    }, 201);

  } catch (error) {
    console.error("Error creating payment:", error);
    return c.json({ error: "Failed to create payment" }, 500);
  }
};

/* 
   UPDATE PAYMENT (Admin only)
*/
export const updatePayment = async (c: Context) => {
  try {
    const payment_id = parseInt(c.req.param("payment_id"));
    const body = await c.req.json();

    const updates: string[] = [];
    const db = getDbPool();
    const req = db.request().input("payment_id", payment_id);

    if (body.payment_status) {
      updates.push("payment_status=@payment_status");
      req.input("payment_status", body.payment_status);
    }

    if (body.payment_method) {
      updates.push("payment_method=@payment_method");
      req.input("payment_method", body.payment_method);
    }

    if (body.transaction_id) {
      updates.push("transaction_id=@transaction_id");
      req.input("transaction_id", body.transaction_id);
    }

    if (updates.length === 0)
      return c.json({ error: "No fields to update" }, 400);

    const result = await req.query(`
      UPDATE Payments 
      SET ${updates.join(", ")}, updated_at=GETDATE()
      OUTPUT INSERTED.*
      WHERE payment_id=@payment_id
    `);

    if (result.recordset.length === 0)
      return c.json({ error: "Payment not found" }, 404);

    return c.json({
      message: "Payment updated successfully",
      payment: result.recordset[0]
    }, 200);

  } catch (error) {
    console.error("Error updating payment:", error);
    return c.json({ error: "Failed to update payment" }, 500);
  }
};

/* 
   DELETE PAYMENT (Admin only)
*/
export const deletePayment = async (c: Context) => {
  try {
    const payment_id = parseInt(c.req.param("payment_id"));

    const db = getDbPool();
    const result = await db.request()
      .input("payment_id", payment_id)
      .query(`DELETE FROM Payments WHERE payment_id=@payment_id`);

    if (result.rowsAffected[0] === 0)
      return c.json({ error: "Payment not found" }, 404);

    return c.json({ message: "Payment deleted successfully" }, 200);

  } catch (error) {
    console.error("Error deleting payment:", error);
    return c.json({ error: "Failed to delete payment" }, 500);
  }
};

/* 
   PAYSTACK WEBHOOK HANDLER
   For verifying payment status from Paystack
*/
export const paystackWebhook = async (c: Context) => {
  try {
    const body = await c.req.json();
    const signature = c.req.header('x-paystack-signature');
    const paystackSecretKey = process.env.PAYSTACK_SECRET_KEY;

    // Verify the webhook signature
    // Note: You should implement proper signature verification
    // This is a simplified version

    console.log('🔔 Paystack webhook received:', body);

    const { event, data } = body;

    if (event === 'charge.success') {
      const db = getDbPool();
      
      // Update payment status to Completed
      await db.request()
        .input("transaction_id", data.reference)
        .input("payment_status", "Completed")
        .query(`
          UPDATE Payments 
          SET payment_status = @payment_status, updated_at = GETDATE()
          WHERE transaction_id = @transaction_id
        `);

      console.log(`✅ Payment ${data.reference} marked as completed`);
    }

    if (event === 'charge.failed') {
      const db = getDbPool();
      
      // Update payment status to Failed
      await db.request()
        .input("transaction_id", data.reference)
        .input("payment_status", "Failed")
        .query(`
          UPDATE Payments 
          SET payment_status = @payment_status, updated_at = GETDATE()
          WHERE transaction_id = @transaction_id
        `);

      console.log(`❌ Payment ${data.reference} marked as failed`);
    }

    return c.json({ received: true }, 200);

  } catch (error) {
    console.error("Error processing webhook:", error);
    return c.json({ error: "Failed to process webhook" }, 500);
  }
};