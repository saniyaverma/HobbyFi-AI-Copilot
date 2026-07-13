import sqlite3 from "sqlite3";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, "../data/hobbyfi.db");
const dbDir = path.dirname(dbPath);

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error("Error opening database:", err);
    process.exit(1);
  }
  console.log("Database connection established");
  initializeDatabase();
});

function initializeDatabase() {
  db.serialize(() => {
    // Vendors table
    db.run(`
      CREATE TABLE IF NOT EXISTS vendors (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        role TEXT NOT NULL,
        enabled_services TEXT NOT NULL,
        organization TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Facilities table
    db.run(`
      CREATE TABLE IF NOT EXISTS facilities (
        id TEXT PRIMARY KEY,
        vendor_id TEXT NOT NULL,
        name TEXT NOT NULL,
        type TEXT NOT NULL,
        capacity INTEGER,
        hourly_rate REAL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(vendor_id) REFERENCES vendors(id)
      )
    `);

    // Bookings table
    db.run(`
      CREATE TABLE IF NOT EXISTS bookings (
        id TEXT PRIMARY KEY,
        vendor_id TEXT NOT NULL,
        facility_id TEXT NOT NULL,
        customer_id TEXT NOT NULL,
        booking_date DATE NOT NULL,
        start_time TIME NOT NULL,
        end_time TIME NOT NULL,
        status TEXT NOT NULL,
        amount REAL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(vendor_id) REFERENCES vendors(id),
        FOREIGN KEY(facility_id) REFERENCES facilities(id),
        FOREIGN KEY(customer_id) REFERENCES customers(id)
      )
    `);

    // Customers table
    db.run(`
      CREATE TABLE IF NOT EXISTS customers (
        id TEXT PRIMARY KEY,
        vendor_id TEXT NOT NULL,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        phone TEXT,
        status TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(vendor_id) REFERENCES vendors(id)
      )
    `);

    // Memberships table
    db.run(`
      CREATE TABLE IF NOT EXISTS memberships (
        id TEXT PRIMARY KEY,
        vendor_id TEXT NOT NULL,
        customer_id TEXT NOT NULL,
        plan_name TEXT NOT NULL,
        status TEXT NOT NULL,
        start_date DATE NOT NULL,
        end_date DATE NOT NULL,
        trial_end_date DATE,
        price REAL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(vendor_id) REFERENCES vendors(id),
        FOREIGN KEY(customer_id) REFERENCES customers(id)
      )
    `);

    // Communities table
    db.run(`
      CREATE TABLE IF NOT EXISTS communities (
        id TEXT PRIMARY KEY,
        vendor_id TEXT NOT NULL,
        name TEXT NOT NULL,
        description TEXT,
        member_count INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(vendor_id) REFERENCES vendors(id)
      )
    `);

    // Community Events table
    db.run(`
      CREATE TABLE IF NOT EXISTS community_events (
        id TEXT PRIMARY KEY,
        community_id TEXT NOT NULL,
        event_name TEXT NOT NULL,
        event_date DATE NOT NULL,
        event_time TIME NOT NULL,
        participant_count INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(community_id) REFERENCES communities(id)
      )
    `);

    // Revenue table
    db.run(`
      CREATE TABLE IF NOT EXISTS revenue (
        id TEXT PRIMARY KEY,
        vendor_id TEXT NOT NULL,
        amount REAL NOT NULL,
        source TEXT NOT NULL,
        date DATE NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(vendor_id) REFERENCES vendors(id)
      )
    `);

    // Chat History table
    db.run(
      `
      CREATE TABLE IF NOT EXISTS chat_history (
        id TEXT PRIMARY KEY,
        vendor_id TEXT NOT NULL,
        user_message TEXT NOT NULL,
        copilot_response TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(vendor_id) REFERENCES vendors(id)
      )
    `,
      () => {
        console.log("All tables created successfully");
        seedDummyData();
      },
    );
  });
}

function seedDummyData() {
  const vendorId = "vendor_001";
  const customerId1 = "customer_001";
  const customerId2 = "customer_002";
  const customerId3 = "customer_003";
  const facilityId1 = "facility_001";
  const facilityId2 = "facility_002";
  const communityId = "community_001";
  const eventId = "event_001";

  db.serialize(() => {
    // Insert Vendor
    db.run(
      `INSERT OR IGNORE INTO vendors (id, name, email, role, enabled_services, organization) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        vendorId,
        "The Court Badminton Club",
        "admin@thecourtbc.com",
        "owner",
        "Play,Pass,Community",
        "The Court Sports",
      ],
      function (err) {
        if (err) console.error("Vendor insert error:", err);
        else console.log("✓ Vendor created");
      },
    );

    // Insert Facilities
    db.run(
      `INSERT OR IGNORE INTO facilities (id, vendor_id, name, type, capacity, hourly_rate) VALUES (?, ?, ?, ?, ?, ?)`,
      [facilityId1, vendorId, "Court 1 - Premium", "Badminton Court", 4, 500],
      function (err) {
        if (err) console.error("Facility 1 insert error:", err);
        else console.log("✓ Facility 1 created");
      },
    );

    db.run(
      `INSERT OR IGNORE INTO facilities (id, vendor_id, name, type, capacity, hourly_rate) VALUES (?, ?, ?, ?, ?, ?)`,
      [facilityId2, vendorId, "Court 2 - Standard", "Badminton Court", 4, 400],
      function (err) {
        if (err) console.error("Facility 2 insert error:", err);
        else console.log("✓ Facility 2 created");
      },
    );

    // Insert Customers
    db.run(
      `INSERT OR IGNORE INTO customers (id, vendor_id, name, email, phone, status) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        customerId1,
        vendorId,
        "Rahul Sharma",
        "rahul.sharma@email.com",
        "+91-9876543210",
        "active",
      ],
      function (err) {
        if (err) console.error("Customer 1 insert error:", err);
        else console.log("✓ Customer 1 created");
      },
    );

    db.run(
      `INSERT OR IGNORE INTO customers (id, vendor_id, name, email, phone, status) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        customerId2,
        vendorId,
        "Priya Patel",
        "priya.patel@email.com",
        "+91-9876543211",
        "active",
      ],
      function (err) {
        if (err) console.error("Customer 2 insert error:", err);
        else console.log("✓ Customer 2 created");
      },
    );

    db.run(
      `INSERT OR IGNORE INTO customers (id, vendor_id, name, email, phone, status) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        customerId3,
        vendorId,
        "Arjun Kumar",
        "arjun.kumar@email.com",
        "+91-9876543212",
        "inactive",
      ],
      function (err) {
        if (err) console.error("Customer 3 insert error:", err);
        else console.log("✓ Customer 3 created");
      },
    );

    // Insert Bookings
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().split("T")[0];

    db.run(
      `INSERT OR IGNORE INTO bookings (id, vendor_id, facility_id, customer_id, booking_date, start_time, end_time, status, amount) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        "booking_001",
        vendorId,
        facilityId1,
        customerId1,
        tomorrowStr,
        "18:00",
        "19:00",
        "confirmed",
        500,
      ],
      function (err) {
        if (err) console.error("Booking 1 insert error:", err);
        else console.log("✓ Booking 1 created");
      },
    );

    db.run(
      `INSERT OR IGNORE INTO bookings (id, vendor_id, facility_id, customer_id, booking_date, start_time, end_time, status, amount) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        "booking_002",
        vendorId,
        facilityId2,
        customerId2,
        tomorrowStr,
        "19:00",
        "20:00",
        "confirmed",
        400,
      ],
      function (err) {
        if (err) console.error("Booking 2 insert error:", err);
        else console.log("✓ Booking 2 created");
      },
    );

    // Insert Memberships
    const startDate = new Date().toISOString().split("T")[0];
    const endDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split("T")[0];
    const trialEndDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split("T")[0];

    db.run(
      `INSERT OR IGNORE INTO memberships (id, vendor_id, customer_id, plan_name, status, start_date, end_date, trial_end_date, price) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        "membership_001",
        vendorId,
        customerId1,
        "Premium Monthly",
        "active",
        startDate,
        endDate,
        null,
        2999,
      ],
      function (err) {
        if (err) console.error("Membership 1 insert error:", err);
        else console.log("✓ Membership 1 created");
      },
    );

    db.run(
      `INSERT OR IGNORE INTO memberships (id, vendor_id, customer_id, plan_name, status, start_date, end_date, trial_end_date, price) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        "membership_002",
        vendorId,
        customerId2,
        "Basic Trial",
        "trial",
        startDate,
        trialEndDate,
        trialEndDate,
        0,
      ],
      function (err) {
        if (err) console.error("Membership 2 insert error:", err);
        else console.log("✓ Membership 2 created");
      },
    );

    db.run(
      `INSERT OR IGNORE INTO memberships (id, vendor_id, customer_id, plan_name, status, start_date, end_date, trial_end_date, price) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        "membership_003",
        vendorId,
        customerId3,
        "Premium Monthly",
        "expired",
        startDate,
        "2026-06-30",
        null,
        2999,
      ],
      function (err) {
        if (err) console.error("Membership 3 insert error:", err);
        else console.log("✓ Membership 3 created");
      },
    );

    // Insert Communities
    db.run(
      `INSERT OR IGNORE INTO communities (id, vendor_id, name, description, member_count) VALUES (?, ?, ?, ?, ?)`,
      [
        communityId,
        vendorId,
        "Badminton Enthusiasts",
        "A community for badminton lovers",
        45,
      ],
      function (err) {
        if (err) console.error("Community insert error:", err);
        else console.log("✓ Community created");
      },
    );

    // Insert Community Events
    db.run(
      `INSERT OR IGNORE INTO community_events (id, community_id, event_name, event_date, event_time, participant_count) VALUES (?, ?, ?, ?, ?, ?)`,
      [eventId, communityId, "Weekly Tournament", tomorrowStr, "18:00", 12],
      function (err) {
        if (err) console.error("Event insert error:", err);
        else console.log("✓ Community Event created");
      },
    );

    // Insert Revenue data
    const today = new Date().toISOString().split("T")[0];
    db.run(
      `INSERT OR IGNORE INTO revenue (id, vendor_id, amount, source, date) VALUES (?, ?, ?, ?, ?)`,
      ["revenue_001", vendorId, 45320.5, "Bookings", today],
      function (err) {
        if (err) console.error("Revenue insert error:", err);
        else console.log("✓ Revenue data created");
      },
    );

    setTimeout(() => {
      console.log("\n✓ Database seeding completed successfully!");
      db.close();
      process.exit(0);
    }, 1000);
  });
}
