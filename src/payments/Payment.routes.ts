// routes/payments.routes.ts
import { Hono } from "hono";
import {
  getAllPayments,
  getPaymentById,
  createPayment,
  updatePayment,
  deletePayment,
  getPaymentsByUserId
} from "../payments/Payment.controller.js";

const paymentsRouter = new Hono();

// GET all payments (Admin only)
paymentsRouter.get("/", getAllPayments);

// GET payment by ID (Admin only)
paymentsRouter.get("/:payment_id", getPaymentById);

// GET payments by user ID (User specific)
paymentsRouter.get("/user/:user_id", getPaymentsByUserId);

// POST create new payment (User/Admin)
paymentsRouter.post("/", createPayment);

// PUT update payment (Admin only)
paymentsRouter.put("/:payment_id", updatePayment);

// DELETE payment (Admin only)
paymentsRouter.delete("/:payment_id", deletePayment);

export default paymentsRouter;