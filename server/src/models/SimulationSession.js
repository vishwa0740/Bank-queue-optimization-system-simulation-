import mongoose from "mongoose";

const simulationSessionSchema = new mongoose.Schema({
  startedAt: { type: Date, default: Date.now },
  endedAt: { type: Date, default: null },
  status: { type: String, enum: ["RUNNING", "PAUSED", "COMPLETED"], default: "RUNNING" },
  mode: { type: String, enum: ["FIFO", "PRIORITY"], default: "PRIORITY" },
  arrivalRates: {
    regular: { type: Number, default: 30 },
    vip: { type: Number, default: 15 }
  },
  metrics: {
    tick: { type: Number, default: 0 },
    queueLength: { type: Number, default: 0 },
    servedCount: { type: Number, default: 0 },
    averageWaitEstimate: { type: Number, default: 0 }
  },
  tellerStats: { type: [mongoose.Schema.Types.Mixed], default: [] }
}, { timestamps: true });

export default mongoose.model("SimulationSession", simulationSessionSchema);
