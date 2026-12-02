
import "dotenv/config";
import http from "node:http";
import express from "express";
import cors from "cors";
import { Server } from "socket.io";

import { connectDatabase } from "./config/database.js";
import { Simulation } from "./simulation/Simulation.js";
import { simulationRoutes } from "./routes/simulationRoutes.js";
import { StaffLoginRecord } from "./models/StaffLoginRecord.js";

const PORT = Number(process.env.PORT || 5000);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || "http://localhost:5173";

await connectDatabase();

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: CLIENT_ORIGIN, methods: ["GET", "POST"] }
});

app.use(cors({ origin: CLIENT_ORIGIN }));
app.use(express.json());

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

// DEMO STAFF LOGIN
app.post("/api/staff/demo-login", async (req, res) => {
  try {
    const { staffName, username, role } = req.body;

    if (!staffName?.trim() || !username?.trim()) {
      return res.status(400).json({
        error: "Staff name and username are required."
      });
    }

    if (!["Manager", "Teller"].includes(role)) {
      return res.status(400).json({
        error: "Please select a valid staff role."
      });
    }

    const record = await StaffLoginRecord.create({
      staffName: staffName.trim(),
      username: username.trim(),
      role
    });

    res.status(201).json({
      success: true,
      message: "Demo login recorded successfully.",
      staff: {
        name: record.staffName,
        username: record.username,
        role: record.role,
        loginId: record._id
      }
    });
  } catch (error) {
    console.error("Demo login error:", error);
    res.status(500).json({
      error: "Unable to record demo login."
    });
  }
});

// EXISTING SIMULATION
const simulation = new Simulation();

app.use("/api/simulation", simulationRoutes(simulation));

simulation.on("state", state => {
  io.emit("simulation:state", state);
});

io.on("connection", socket => {
  socket.emit("simulation:state", simulation.getState());
});

simulation.start();

server.listen(PORT, () => {
  console.log(`BQS API and Socket.IO running at http://localhost:${PORT}`);
});

async function shutdown() {
  simulation.stop();
  await simulation.persistSession();
  server.close(() => process.exit(0));
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
