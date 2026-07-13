import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { initDatabase } from "./services/database.js";
import { query } from "./services/database.js";
import orchestrator from "./core/orchestrator.js";

dotenv.config();

const app = express();
const requestedPort = process.env.PORT || 5000;
const PORT = Number(requestedPort);

app.use(cors());
app.use(express.json());
app.use("/public", express.static(path.join(process.cwd(), "public")));

app.get("/", (req, res) => {
  res.sendFile(path.join(process.cwd(), "public", "index.html"));
});

// Mock vendor authentication middleware
app.use((req, res, next) => {
  req.vendorId = "vendor_001"; // In production, extract from JWT
  next();
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date() });
});

// Initialize session
app.post("/api/session/init", async (req, res) => {
  try {
    const vendorId = req.vendorId;

    // Get vendor info
    const vendor = await query(`SELECT * FROM vendors WHERE id = ?`, [
      vendorId,
    ]);

    if (!vendor || vendor.length === 0) {
      return res.status(404).json({ error: "Vendor not found" });
    }

    const vendorInfo = {
      id: vendor[0].id,
      name: vendor[0].name,
      email: vendor[0].email,
      enabledServices: vendor[0].enabled_services.split(","),
    };

    orchestrator.initSession(vendorId, vendorInfo);

    res.json({
      success: true,
      vendorInfo,
      message: "Session initialized",
    });
  } catch (error) {
    console.error("Session init error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Main copilot endpoint
app.post("/api/copilot/ask", async (req, res) => {
  try {
    const { message } = req.body;
    const vendorId = req.vendorId;

    if (!message || message.trim().length === 0) {
      return res.status(400).json({ error: "Message is required" });
    }

    const result = await orchestrator.orchestrate(vendorId, message);

    res.json({
      success: result.success,
      response: result.response,
      data: result.data,
      requiresConfirmation: result.requiresConfirmation,
      step: result.step,
    });
  } catch (error) {
    console.error("Copilot error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Confirm action
app.post("/api/copilot/confirm", async (req, res) => {
  try {
    const { confirmed } = req.body;
    const vendorId = req.vendorId;

    if (!confirmed) {
      return res.json({ success: false, message: "Action cancelled" });
    }

    // In production, would execute the pending action
    res.json({ success: true, message: "Action confirmed and executed" });
  } catch (error) {
    console.error("Confirmation error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Get chat history
app.get("/api/chat/history", (req, res) => {
  try {
    const vendorId = req.vendorId;
    const session = orchestrator.getSession(vendorId);

    if (!session) {
      return res.json({ history: [] });
    }

    res.json({ history: session.conversationHistory });
  } catch (error) {
    console.error("History error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Get vendor dashboard data
app.get("/api/vendor/dashboard", async (req, res) => {
  try {
    const vendorId = req.vendorId;

    const vendor = await query(`SELECT * FROM vendors WHERE id = ?`, [
      vendorId,
    ]);

    if (!vendor || vendor.length === 0) {
      return res.status(404).json({ error: "Vendor not found" });
    }

    // Get summary stats
    const stats = await query(
      `SELECT 
        (SELECT COUNT(*) FROM customers WHERE vendor_id = ?) as total_customers,
        (SELECT COUNT(*) FROM bookings WHERE vendor_id = ? AND booking_date = DATE('now') AND status = 'confirmed') as bookings_today,
        (SELECT COUNT(*) FROM memberships WHERE vendor_id = ? AND status IN ('active', 'trial')) as active_memberships,
        (SELECT SUM(amount) FROM revenue WHERE vendor_id = ? AND date = DATE('now')) as revenue_today
      `,
      [vendorId, vendorId, vendorId, vendorId],
    );

    res.json({
      vendor: vendor[0],
      stats: stats[0] || {},
    });
  } catch (error) {
    console.error("Dashboard error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Initialize database and start server
async function startServer() {
  try {
    await initDatabase();
    console.log("✓ Database initialized");

    app
      .listen(PORT, () => {
        console.log(
          `✓ HobbyFi AI Copilot server running on http://localhost:${PORT}`,
        );
        console.log(`✓ API Documentation: http://localhost:${PORT}/api/docs`);
      })
      .on("error", (error) => {
        if (error.code === "EADDRINUSE") {
          const fallbackPort = PORT === 5000 ? 5001 : PORT + 1;
          console.warn(`Port ${PORT} is busy. Trying ${fallbackPort} instead.`);
          app.listen(fallbackPort, () => {
            console.log(
              `✓ HobbyFi AI Copilot server running on http://localhost:${fallbackPort}`,
            );
            console.log(
              `✓ API Documentation: http://localhost:${fallbackPort}/api/docs`,
            );
          });
        } else {
          throw error;
        }
      });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

startServer();
