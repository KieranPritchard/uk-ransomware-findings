import "dotenv/config";
import cors from "cors";
import express from "express";
import type { ErrorRequestHandler } from "express";
import mongoose from "mongoose";
import authRoutes from "./routes/auth.js";

const app = express();
const port = process.env.PORT ? Number(process.env.PORT) : 4000;

if (!process.env.MONGODB_URI) {
  throw new Error("MONGODB_URI must be set in api/.env");
}

app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:3000" }));
app.use(express.json());

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok" });
});
app.use("/api", authRoutes);
app.use((_request, response): void => {
  response.status(404).json({ message: "Not found" });
});
const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  console.error(error);
  response.status(500).json({ message: "Server error" });
};
app.use(errorHandler);

await mongoose.connect(process.env.MONGODB_URI);
console.log("MongoDB connected");

app.listen(port, () => {
  console.log(`API running at http://localhost:${port}`);
});
