import express from "express";
import cors from "cors";
import "dotenv/config";
import mongoose from "mongoose";
import { notifyUsers } from "./services/socket.js"

const HOST_URI = process.env.HOST_URI;

import authRoutes from "./routes/auth.js";
import eventRoutes from "./routes/events.js";
import availabilityRoutes from "./routes/availability.js";
import groupRoutes from "./routes/groups.js";
import userRoutes from "./routes/users.js";
import scheduleRoutes from "./routes/schedules.js";

// --- CONFIG ---

const app = express();
app.use(cors({ origin: `http://${process.env.HOSTNAME}:${process.env.VITE_DEFAULT_PORT}` }));
app.use(express.json({ limit: "16kb" }));

// --- ROUTES ---

// --- Nested
userRoutes.use("/:userId/schedule", scheduleRoutes); // user/.../schedule
groupRoutes.use("/:groupId/schedule", scheduleRoutes); // group/.../schedule
scheduleRoutes.use("/:scheduleId/event", eventRoutes); // user|group/.../schedule/.../event
groupRoutes.use("/:groupId/availability", availabilityRoutes); // group/.../availability

// --- Root
app.use("/auth", authRoutes);
app.use("/user", userRoutes);
app.use("/group", groupRoutes);


// global error handler
app.use((err, req, res, next) => {
    const toUpper = (str) => { return str[0].toUpperCase() + str.slice(1); }

    let msgs = [];
    if (err instanceof mongoose.Error.ValidationError)
        msgs = Object.values(err.errors)
        .map((fieldError) => {
            switch (fieldError.kind) {
                case "minLength": return `${toUpper(fieldError.path)} is too short`;
                case "maxLength": return `${toUpper(fieldError.path)} is too long`;
                case "type": return `Invalid ${fieldError.path} type`;
                case "user defined":  return toUpper(fieldError.message);
                default: return `Uncaught Mongoose error: ${toUpper(fieldError.message)}`;
            }});

    console.error(err, err.stack);
    if (!msgs.length) return res.status(500).json({ error: "Internal server error"});
    else return res.status(400).json({ error: msgs[0] }); // remove [0] for all raised mongoose errors
});

// --- EXPORTS ---

export default app;

// async update alias
export function updatePing(io, event, groups, userId) {
    // expects groups.lean & user._id
    notifyUsers(
        io,
        groups.flatMap(g => g.members),
        event,
        { userId: String(userId) }
    );
}

export { mongoose }; // helper for tester
