
import mongoose from "mongoose";

const staffLoginRecordSchema = new mongoose.Schema(
    {
        staffName: {
            type: String,
            required: true,
            trim: true
        },
        username: {
            type: String,
            required: true,
            trim: true
        },
        role: {
            type: String,
            enum: ["Manager", "Teller"],
            required: true
        },
        loginType: {
            type: String,
            default: "DEMO_LOGIN"
        },
        loggedInAt: {
            type: Date,
            default: Date.now
        }
    },
    { timestamps: true }
);

export const StaffLoginRecord =
    mongoose.models.StaffLoginRecord ||
    mongoose.model("StaffLoginRecord", staffLoginRecordSchema);
