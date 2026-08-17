require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");

require("./db"); // initializes + seeds the SQLite database

const authRoutes = require("./routes/auth");
const leaveRoutes = require("./routes/leaves");
const employeeRoutes = require("./routes/employees");

const app = express();
app.use(cors());
app.use(express.json());

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/leaves", leaveRoutes);
app.use("/api/employees", employeeRoutes);

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

// Serve the React (CDN-based) frontend
app.use(express.static(path.join(__dirname, "..", "frontend")));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Leave Management server running -> http://localhost:${PORT}`);
});
