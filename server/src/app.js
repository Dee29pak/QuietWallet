// (Express app, middleware, route mounting)

import express from "express";
import cors from "cors";
import authRoutes from "./routes/auth.routes.js";
import transactionRoutes from "./routes/transaction.routes.js"

const app = express();

app.use(cors({origin: process.env.CLIENT_URL}))
app.use(express.json());

app.get("/api/health", (req, res) => {
    res.json({ok: true});
});

app.use("/api/auth", authRoutes);
app.use("/api/transactions", transactionRoutes);


export default app;