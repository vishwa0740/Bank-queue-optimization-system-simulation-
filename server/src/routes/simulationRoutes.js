
import { Router } from "express";
import SimulationSession from "../models/SimulationSession.js";
import CustomerRecord from "../models/CustomerRecord.js";

export function simulationRoutes(simulation) {
  const router = Router();

  // Get current simulation state
  router.get("/state", (_req, res) => {
    res.json(simulation.getState());
  });

  // Add a manual customer, optionally placing them next
  router.post("/customers", (req, res) => {
    try {
      const { name, type, next = false } = req.body;

      if (typeof next !== "boolean") {
        return res.status(400).json({
          error: "The next field must be true or false."
        });
      }

      const customer = simulation.addManualCustomer(
        name,
        type,
        { next }
      );

      return res.status(201).json({
        message: "Customer added successfully.",
        customer: {
          id: customer.id,
          name: customer.name,
          type: customer.type,
          next
        },
        state: simulation.getState()
      });
    } catch (error) {
      return res.status(400).json({
        error: error.message
      });
    }
  });

  // Enable or disable automatic customer arrivals
  router.post("/auto-arrivals", (req, res) => {
    if (typeof req.body.enabled !== "boolean") {
      return res.status(400).json({
        error: "Provide enabled as true or false."
      });
    }

    simulation.setAutoArrivalsEnabled(req.body.enabled);

    return res.json(simulation.getState());
  });

  // Pause simulation
  router.post("/pause", (_req, res) => {
    simulation.setPaused(true);
    res.json(simulation.getState());
  });

  // Resume simulation
  router.post("/resume", (_req, res) => {
    simulation.setPaused(false);
    res.json(simulation.getState());
  });

  // Change queue processing mode
  router.post("/mode", (req, res) => {
    try {
      simulation.setMode(req.body.mode);
      res.json(simulation.getState());
    } catch (error) {
      res.status(400).json({
        error: error.message
      });
    }
  });

  // Change automatic arrival rates
  router.post("/rates", (req, res) => {
    const { regular, vip } = req.body;

    if (
      !Number.isFinite(Number(regular)) ||
      !Number.isFinite(Number(vip))
    ) {
      return res.status(400).json({
        error: "Provide numeric regular and vip rates."
      });
    }

    simulation.setRates(regular, vip);

    return res.json(simulation.getState());
  });

  // Reset simulation
  router.post("/reset", async (_req, res) => {
    try {
      await simulation.reset();
      res.json(simulation.getState());
    } catch (error) {
      res.status(500).json({
        error: "Could not reset simulation."
      });
    }
  });

  // Get recent simulation sessions
  router.get("/sessions", async (_req, res) => {
    try {
      const sessions = await SimulationSession.find()
        .sort({ startedAt: -1 })
        .limit(20)
        .lean();

      res.json(sessions);
    } catch {
      res.status(503).json({
        error: "Session history is unavailable."
      });
    }
  });

  // Get completed customer records for a session
  router.get("/sessions/:id/customers", async (req, res) => {
    try {
      const customers = await CustomerRecord.find({
        sessionId: req.params.id
      })
        .sort({ completedAt: -1 })
        .limit(500)
        .lean();

      res.json(customers);
    } catch {
      res.status(400).json({
        error: "Invalid session ID or database unavailable."
      });
    }
  });

  return router;
}
