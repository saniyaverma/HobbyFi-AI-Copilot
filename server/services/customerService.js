import { query } from './database.js';
import { v4 as uuidv4 } from 'uuid';

export class CustomerService {
  async getCustomer(customerId, vendorId) {
    const customer = await query(
      `SELECT * FROM customers WHERE id = ? AND vendor_id = ?`,
      [customerId, vendorId]
    );
    return customer[0] || null;
  }

  async getCustomerByName(vendorId, name) {
    const customer = await query(
      `SELECT * FROM customers WHERE vendor_id = ? AND LOWER(name) LIKE LOWER(?)`,
      [vendorId, `%${name}%`]
    );
    return customer[0] || null;
  }

  async listCustomers(vendorId, status = null) {
    let sql = `SELECT * FROM customers WHERE vendor_id = ?`;
    let params = [vendorId];

    if (status) {
      sql += ` AND status = ?`;
      params.push(status);
    }

    sql += ` ORDER BY name ASC`;
    return query(sql, params);
  }

  async getCustomerProfile(customerId, vendorId) {
    const customer = await this.getCustomer(customerId, vendorId);
    if (!customer) throw new Error('Customer not found');

    const bookings = await query(
      `SELECT * FROM bookings WHERE customer_id = ? AND vendor_id = ? 
       ORDER BY booking_date DESC LIMIT 5`,
      [customerId, vendorId]
    );

    const memberships = await query(
      `SELECT * FROM memberships WHERE customer_id = ? AND vendor_id = ?
       ORDER BY created_at DESC`,
      [customerId, vendorId]
    );

    return { customer, recentBookings: bookings, memberships };
  }

  async updateCustomerStatus(customerId, vendorId, status) {
    const customer = await this.getCustomer(customerId, vendorId);
    if (!customer) throw new Error('Customer not found');

    await query(
      `UPDATE customers SET status = ? WHERE id = ? AND vendor_id = ?`,
      [status, customerId, vendorId]
    );

    return { success: true, newStatus: status };
  }

  async createCustomer(vendorId, name, email, phone = null) {
    const customerId = uuidv4();

    await query(
      `INSERT INTO customers (id, vendor_id, name, email, phone, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [customerId, vendorId, name, email, phone, 'active']
    );

    return { success: true, customerId };
  }

  async getCustomerBookingHistory(customerId, vendorId, limit = 10) {
    return query(
      `SELECT b.*, f.name as facility_name
       FROM bookings b
       LEFT JOIN facilities f ON b.facility_id = f.id
       WHERE b.customer_id = ? AND b.vendor_id = ?
       ORDER BY b.booking_date DESC LIMIT ?`,
      [customerId, vendorId, limit]
    );
  }
}

export default new CustomerService();
