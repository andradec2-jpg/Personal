import { createServer } from "node:http";
import * as socket from "./services/socket.js"
import app from "./api.js";
import mongoose from "mongoose";
import "dotenv/config";

const PORT = process.env.API_PORT;
const MONGO_URI = process.env.MONGO_URI;
const HOST_URI = process.env.HOST_URI;
const HOSTNAME = process.env.HOSTNAME;

// --- CONFIG ---


const httpServer = createServer(app);

const io = socket.attachSockets(httpServer);
app.set("io", io);

httpServer.on('error', (err) => {
  console.error('HTTP server error:', err);
  shutdown();
});

export function shutdown() {
  console.log("Shutting the server down...");
  process.exitCode = 0;
  httpServer.close((err) => {
    if (err) {
      console.error("Could not close HTTP server:", err);
      process.exitCode = 1;
    }
  });
}

// --- MAIN ---

mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 5000 })
.then(() => {
  console.log(`MongoDB connected at ${MONGO_URI}`);
  httpServer.listen(PORT, HOSTNAME, () => console.log(`Server listening on ${HOST_URI}`));
})
.catch((err) => {
  console.error("MongoDB connection failed:", err.message);
  process.exitCode = 1;
});
