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
import helmet from "helmet";
import { httpLogger } from "./lib/httpLogger.js";
import cookieParser from "cookie-parser";

// Creates the express app
const app = express();
const port = process.env.PORT ? Number(process.env.PORT) : 4000;

// Checks if there is a mongo db uri
if (!process.env.MONGODB_URI) {
  throw new Error("MONGODB_URI must be set in api/.env");
}

// Sets up security headers, cors, cookies, origin check and json middleware
const allowedOrigin = (
  process.env.FRONTEND_URL || process.env.CORS_ORIGIN || "http://localhost:3000"
).replace(/\/+$/, ""); // browsers send origins without a trailing slash

app.set("trust proxy", 1); // match your real proxy count
app.use(helmet());
app.use(
  cors({
    origin: allowedOrigin,
    credentials: true,
    allowedHeaders: ["Content-Type", "Accept"],
  }),
);
app.use(httpLogger);

// Blocks state-changing requests from other origins (CSRF protection)
app.use((req, res, next) => {
  const safe = ["GET", "HEAD", "OPTIONS"].includes(req.method);
  if (!safe && req.get("origin") !== allowedOrigin) {
    res.status(403).json({ message: "Forbidden" });
    return;
  }
  next();
});

app.use(cookieParser());
app.use(express.json({ limit: "10kb" }));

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

// Starts the api
app.listen(port, () => {
  console.log(`API running at http://localhost:${port}`);
});

// Syncs in the background so the api is available straight away
syncRansomwareLiveData()
  .then((synced) => {
    console.log(
      `UK ransomware.live sync complete: ${synced.victims} victims, ${synced.groups} groups, ${synced.sectors} sectors, ${synced.snapshots} snapshots, ${synced.familyRecords} family records; removed ${synced.deletedNonUk} non-UK victims, ${synced.deletedSnapshots} snapshots, ${synced.deletedFamilyRecords} family records, ${synced.deletedGroups} groups, ${synced.deletedSectors} sectors`,
    );
  })
  .catch((error) => {
    console.error("Ransomware.live startup sync failed; using stored data", error);
  });