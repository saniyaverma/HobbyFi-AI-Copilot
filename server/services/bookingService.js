import { query } from './database.js';
import { v4 as uuidv4 } from 'uuid';

export class BookingService {
  async searchAvailability(vendorId, facilityId, date) {
    const bookings = await query(
      `SELECT * FROM bookings 
       WHERE vendor_id = ? AND facility_id = ? AND booking_date = ? AND status = 'confirmed'
       ORDER BY start_time`,
      [vendorId, facilityId, date]
    );
    return { availability: 'available', bookings };
  }

  async createBooking(vendorId, facilityId, customerId, bookingDate, startTime, endTime) {
    const bookingId = uuidv4();
    
    // Verify facility exists
    const facility = await query(
      `SELECT * FROM facilities WHERE id = ? AND vendor_id = ?`,
      [facilityId, vendorId]
    );
    
    if (!facility || facility.length === 0) {
      throw new Error('Facility not found');
    }

    // Check for conflicts
    const conflicts = await query(
      `SELECT * FROM bookings 
       WHERE facility_id = ? AND booking_date = ? AND status = 'confirmed'
       AND ((start_time < ? AND end_time > ?) OR (start_time < ? AND end_time > ?))`,
      [facilityId, bookingDate, endTime, startTime, endTime, startTime]
    );

    if (conflicts.length > 0) {
      throw new Error('Time slot already booked');
    }

    const amount = facility[0].hourly_rate || 500;

    await query(
      `INSERT INTO bookings (id, vendor_id, facility_id, customer_id, booking_date, start_time, end_time, status, amount)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [bookingId, vendorId, facilityId, customerId, bookingDate, startTime, endTime, 'confirmed', amount]
    );

    return { success: true, bookingId, amount };
  }

  async getBooking(bookingId, vendorId) {
    const booking = await query(
      `SELECT b.*, c.name as customer_name, f.name as facility_name
       FROM bookings b
       LEFT JOIN customers c ON b.customer_id = c.id
       LEFT JOIN facilities f ON b.facility_id = f.id
       WHERE b.id = ? AND b.vendor_id = ?`,
      [bookingId, vendorId]
    );
    return booking[0] || null;
  }

  async updateBooking(bookingId, vendorId, updates) {
    const booking = await this.getBooking(bookingId, vendorId);
    if (!booking) throw new Error('Booking not found');

    const setClauses = Object.keys(updates).map(key => `${key} = ?`).join(', ');
    const values = Object.values(updates);
    
    await query(
      `UPDATE bookings SET ${setClauses} WHERE id = ? AND vendor_id = ?`,
      [...values, bookingId, vendorId]
    );

    return { success: true };
  }

  async cancelBooking(bookingId, vendorId) {
    return this.updateBooking(bookingId, vendorId, { status: 'cancelled' });
  }

  async listBookings(vendorId, date = null) {
    let sql = `SELECT b.*, c.name as customer_name, f.name as facility_name
               FROM bookings b
               LEFT JOIN customers c ON b.customer_id = c.id
               LEFT JOIN facilities f ON b.facility_id = f.id
               WHERE b.vendor_id = ? AND b.status = 'confirmed'`;
    let params = [vendorId];

    if (date) {
      sql += ` AND b.booking_date = ?`;
      params.push(date);
    }

    sql += ` ORDER BY b.booking_date DESC, b.start_time DESC`;
    return query(sql, params);
  }
}

export default new BookingService();
