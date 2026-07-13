import { query } from './database.js';

export class AnalyticsService {
  async getDailyRevenue(vendorId, date) {
    const revenue = await query(
      `SELECT SUM(amount) as total_revenue FROM revenue 
       WHERE vendor_id = ? AND date = ?`,
      [vendorId, date]
    );
    return revenue[0]?.total_revenue || 0;
  }

  async getMonthlyRevenue(vendorId) {
    const today = new Date();
    const firstDay = new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0];
    const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0).toISOString().split('T')[0];

    const revenue = await query(
      `SELECT SUM(amount) as total_revenue FROM revenue 
       WHERE vendor_id = ? AND date BETWEEN ? AND ?`,
      [vendorId, firstDay, lastDay]
    );
    return revenue[0]?.total_revenue || 0;
  }

  async getRevenueBySource(vendorId, date) {
    return query(
      `SELECT source, SUM(amount) as amount FROM revenue 
       WHERE vendor_id = ? AND date = ?
       GROUP BY source`,
      [vendorId, date]
    );
  }

  async getActiveMembers(vendorId) {
    const count = await query(
      `SELECT COUNT(*) as count FROM memberships 
       WHERE vendor_id = ? AND status IN ('active', 'trial')`,
      [vendorId]
    );
    return count[0]?.count || 0;
  }

  async getBookingStats(vendorId, date) {
    const stats = await query(
      `SELECT 
        COUNT(*) as total_bookings,
        SUM(amount) as booking_revenue
       FROM bookings 
       WHERE vendor_id = ? AND booking_date = ? AND status = 'confirmed'`,
      [vendorId, date]
    );
    return stats[0] || { total_bookings: 0, booking_revenue: 0 };
  }

  async getCustomerStats(vendorId) {
    const stats = await query(
      `SELECT 
        COUNT(*) as total_customers,
        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active_customers
       FROM customers 
       WHERE vendor_id = ?`,
      [vendorId]
    );
    return stats[0] || { total_customers: 0, active_customers: 0 };
  }

  async getKPIs(vendorId) {
    const today = new Date().toISOString().split('T')[0];
    
    const dailyRevenue = await this.getDailyRevenue(vendorId, today);
    const monthlyRevenue = await this.getMonthlyRevenue(vendorId);
    const activeMembers = await this.getActiveMembers(vendorId);
    const bookingStats = await this.getBookingStats(vendorId, today);
    const customerStats = await this.getCustomerStats(vendorId);

    return {
      dailyRevenue,
      monthlyRevenue,
      activeMembers,
      totalBookingsToday: bookingStats.total_bookings,
      totalCustomers: customerStats.total_customers,
      activeCustomers: customerStats.active_customers
    };
  }
}

export default new AnalyticsService();
