import "dotenv/config";
import cors from "cors";
import express from "express";
import type { ErrorRequestHandler } from "express";
import mongoose from "mongoose";
import { syncRansomwareLiveData } from "./lib/syncRansomwareLive.js";
import authRoutes from "./routes/auth.js";
import groupRoutes from "./routes/groups.js";
import infostealerFamilyRoutes from "./routes/infostealerFamily.js";
import infostealerSnapshotRoutes from "./routes/infostealerSnapshot.js";
import victimRoutes from "./routes/victims.js";
import sectorRoutes from "./routes/sectors.js";

// Creates the express app
const app = express();
const port = process.env.PORT ? Number(process.env.PORT) : 4000;

// Checks if there is a mongo db uri
if (!process.env.MONGODB_URI) {
  throw new Error("MONGODB_URI must be set in api/.env");
}

// Sets up cors and json middle ware
app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:3000" }));
app.use(express.json());

// Sets up the health endpoing
app.get("/api/health", (_request, response) => {
  response.json({ status: "ok" });
});

// Sets up the api routes
app.use("/api", authRoutes);
app.use("/api", groupRoutes);
app.use("/api", infostealerFamilyRoutes);
app.use("/api", infostealerSnapshotRoutes);
app.use("/api", victimRoutes);
app.use("/api", sectorRoutes);

// Handles unknown urls
app.use((_request, response): void => {
  response.status(404).json({ message: "Not found" });
});

// Error handling function
const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  console.error(error);
  response.status(500).json({ message: "Server error" });
};
app.use(errorHandler);

// Connects to mongo db
await mongoose.connect(process.env.MONGODB_URI);
console.log("MongoDB connected");

try {
  const synced = await syncRansomwareLiveData();
  console.log(
    `UK ransomware.live sync complete: ${synced.victims} victims, ${synced.groups} groups, ${synced.sectors} sectors, ${synced.snapshots} snapshots, ${synced.familyRecords} family records; removed ${synced.deletedNonUk} non-UK victims, ${synced.deletedSnapshots} snapshots, ${synced.deletedFamilyRecords} family records, ${synced.deletedGroups} groups, ${synced.deletedSectors} sectors`,
  );
} catch (error) {
  console.error("Ransomware.live startup sync failed; starting API with stored data", error);
}

// Starts the api
app.listen(port, () => {
  console.log(`API running at http://localhost:${port}`);
});