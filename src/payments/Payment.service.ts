// services/payments.services.ts
import { getDbPool } from "../db/config.js";

export interface PaymentResponse {
  payment_id: number;
  booking_id: number;
  amount: number;
  payment_status: string;
  payment_date: string;
  payment_method: string;
  transaction_id: string;
  created_at: string;
  updated_at: string;
  booking?: any;
}

/* 
   GET ALL PAYMENTS
*/
export const getAllPaymentsService = async (): Promise<PaymentResponse[]> => {
  const db = getDbPool();

  const query = `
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
    INNER JOIN VehicleSpecification vs ON v.vehicle_spec_id = vs.vehicle_spec_id  <!-- FIXED: singular -->
    ORDER BY p.payment_id DESC
  `;

  const result = await db.request().query(query);

  return result.recordset.map(row => ({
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
      user: {
        user_id: row.u_id,
        first_name: row.first_name,
        last_name: row.last_name,
        email: row.email,
      },
      vehicle: {
        vehicle_id: row.v_id,
        rental_rate: row.rental_rate,
        availability: row.availability,
        spec: {
          manufacturer: row.manufacturer,
          model: row.model,
          year: row.year,
          images: {
            image1: row.image1,
            image2: row.image2,
            image3: row.image3
          }
        },
      },
    }
  }));
};

/* 
   GET PAYMENTS BY USER ID
*/
export const getPaymentsByUserIdService = async (
  user_id: number
): Promise<PaymentResponse[]> => {
  const db = getDbPool();

  const query = `
    SELECT 
      p.*,
      b.booking_date, b.return_date, b.total_amount, b.booking_status,
      v.vehicle_id AS v_id, v.rental_rate, v.availability,
      vs.manufacturer, vs.model, vs.year,
      vs.image1, vs.image2, vs.image3
    FROM Payments p
    INNER JOIN Bookings b ON p.booking_id = b.booking_id
    INNER JOIN Vehicles v ON b.vehicle_id = v.vehicle_id
    INNER JOIN VehicleSpecification vs ON v.vehicle_spec_id = vs.vehicle_spec_id  <!-- FIXED: singular -->
    WHERE b.user_id = @user_id
    ORDER BY p.payment_date DESC
  `;

  const result = await db.request()
    .input("user_id", user_id)
    .query(query);

  return result.recordset.map(row => ({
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
      vehicle: {
        vehicle_id: row.v_id,
        rental_rate: row.rental_rate,
        availability: row.availability,
        spec: {
          manufacturer: row.manufacturer,
          model: row.model,
          year: row.year,
          images: {
            image1: row.image1,
            image2: row.image2,
            image3: row.image3
          }
        },
      },
    }
  }));
};

/* 
   GET PAYMENT BY ID
*/
export const getPaymentByIdService = async (
  payment_id: number
): Promise<PaymentResponse | null> => {
  const db = getDbPool();

  const query = `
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
    INNER JOIN VehicleSpecification vs ON v.vehicle_spec_id = vs.vehicle_spec_id  <!-- FIXED: singular -->
    WHERE p.payment_id = @payment_id
  `;

  const result = await db.request().input("payment_id", payment_id).query(query);
  if (result.recordset.length === 0) return null;

  const row = result.recordset[0];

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
      user: {
        user_id: row.u_id,
        first_name: row.first_name,
        last_name: row.last_name,
        email: row.email,
      },
      vehicle: {
        vehicle_id: row.v_id,
        rental_rate: row.rental_rate,
        availability: row.availability,
        spec: {
          manufacturer: row.manufacturer,
          model: row.model,
          year: row.year,
          images: {
            image1: row.image1,
            image2: row.image2,
            image3: row.image3
          }
        },
      },
    }
  };
};

/* 
   CREATE PAYMENT
*/
export const createPaymentService = async (
  booking_id: number,
  amount: number,
  payment_method: string,
  transaction_id: string,
  payment_status: string = "Completed"
): Promise<PaymentResponse> => {
  const db = getDbPool();

  const query = `
    INSERT INTO Payments (booking_id, amount, payment_method, transaction_id, payment_status)
    OUTPUT INSERTED.*
    VALUES (@booking_id, @amount, @payment_method, @transaction_id, @payment_status)
  `;

  const result = await db.request()
    .input("booking_id", booking_id)
    .input("amount", amount)
    .input("payment_method", payment_method)
    .input("transaction_id", transaction_id)
    .input("payment_status", payment_status)
    .query(query);

  return {
    payment_id: result.recordset[0].payment_id,
    booking_id: result.recordset[0].booking_id,
    amount: result.recordset[0].amount,
    payment_status: result.recordset[0].payment_status,
    payment_date: result.recordset[0].payment_date,
    payment_method: result.recordset[0].payment_method,
    transaction_id: result.recordset[0].transaction_id,
    created_at: result.recordset[0].created_at,
    updated_at: result.recordset[0].updated_at
  };
};

/* 
   UPDATE PAYMENT
*/
export const updatePaymentService = async (
  payment_id: number,
  updates: {
    payment_status?: string;
    payment_method?: string;
    transaction_id?: string;
  }
): Promise<PaymentResponse | null> => {
  const db = getDbPool();
  const req = db.request().input("payment_id", payment_id);

  const setClauses: string[] = [];
  
  if (updates.payment_status) {
    req.input("payment_status", updates.payment_status);
    setClauses.push("payment_status = @payment_status");
  }
  
  if (updates.payment_method) {
    req.input("payment_method", updates.payment_method);
    setClauses.push("payment_method = @payment_method");
  }
  
  if (updates.transaction_id) {
    req.input("transaction_id", updates.transaction_id);
    setClauses.push("transaction_id = @transaction_id");
  }

  if (setClauses.length === 0) {
    return null;
  }

  const query = `
    UPDATE Payments 
    SET ${setClauses.join(", ")}, updated_at = GETDATE()
    OUTPUT INSERTED.*
    WHERE payment_id = @payment_id
  `;

  const result = await req.query(query);
  
  if (result.recordset.length === 0) {
    return null;
  }

  const row = result.recordset[0];
  
  return {
    payment_id: row.payment_id,
    booking_id: row.booking_id,
    amount: row.amount,
    payment_status: row.payment_status,
    payment_date: row.payment_date,
    payment_method: row.payment_method,
    transaction_id: row.transaction_id,
    created_at: row.created_at,
    updated_at: row.updated_at
  };
};

/* 
   DELETE PAYMENT
*/
export const deletePaymentService = async (
  payment_id: number
): Promise<boolean> => {
  const db = getDbPool();

  const result = await db.request()
    .input("payment_id", payment_id)
    .query(`DELETE FROM Payments WHERE payment_id = @payment_id`);

  return result.rowsAffected[0] > 0;
};