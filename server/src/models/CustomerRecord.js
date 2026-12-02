import mongoose from "mongoose";

const customerRecordSchema = new mongoose.Schema({
  sessionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "SimulationSession",
    index: true
  },
  customerId: { type: String, required: true },
  name: { type: String, trim: true, maxlength: 60 },
  type: { type: String, enum: ["VIP", "REGULAR"], required: true },
  entryTime: { type: Date, required: true },
  serviceStartedAt: { type: Date, required: true },
  completedAt: { type: Date, required: true },
  tellerId: { type: String, required: true },
  waitingTimeSeconds: { type: Number, required: true },
  serviceTimeSeconds: { type: Number, required: true }
}, { timestamps: true });

customerRecordSchema.index({ sessionId: 1, completedAt: -1 });

export default mongoose.model("CustomerRecord", customerRecordSchema);