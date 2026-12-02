import mongoose from "mongoose";

export async function connectDatabase() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error("MONGO_URI is missing. Create server/.env from .env.example.");
  await mongoose.connect(uri);
  console.log("MongoDB connected");
}
