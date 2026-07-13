import { query } from './database.js';
import { v4 as uuidv4 } from 'uuid';

export class MembershipService {
  async getMembership(membershipId, vendorId) {
    const membership = await query(
      `SELECT m.*, c.name as customer_name, c.email
       FROM memberships m
       LEFT JOIN customers c ON m.customer_id = c.id
       WHERE m.id = ? AND m.vendor_id = ?`,
      [membershipId, vendorId]
    );
    return membership[0] || null;
  }

  async getMembershipByCustomer(customerId, vendorId) {
    const memberships = await query(
      `SELECT m.*, c.name as customer_name
       FROM memberships m
       LEFT JOIN customers c ON m.customer_id = c.id
       WHERE m.customer_id = ? AND m.vendor_id = ?
       ORDER BY m.created_at DESC`,
      [customerId, vendorId]
    );
    return memberships;
  }

  async extendTrial(membershipId, vendorId, days) {
    const membership = await this.getMembership(membershipId, vendorId);
    if (!membership) throw new Error('Membership not found');

    if (membership.status !== 'trial') {
      throw new Error('Only trial memberships can be extended');
    }

    const currentTrialEnd = new Date(membership.trial_end_date);
    const newTrialEnd = new Date(currentTrialEnd.getTime() + days * 24 * 60 * 60 * 1000);
    const newTrialEndStr = newTrialEnd.toISOString().split('T')[0];

    await query(
      `UPDATE memberships SET trial_end_date = ? WHERE id = ? AND vendor_id = ?`,
      [newTrialEndStr, membershipId, vendorId]
    );

    return { success: true, newTrialEndDate: newTrialEndStr };
  }

  async renewMembership(membershipId, vendorId) {
    const membership = await this.getMembership(membershipId, vendorId);
    if (!membership) throw new Error('Membership not found');

    const today = new Date().toISOString().split('T')[0];
    const endDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    await query(
      `UPDATE memberships SET start_date = ?, end_date = ?, status = 'active' 
       WHERE id = ? AND vendor_id = ?`,
      [today, endDate, membershipId, vendorId]
    );

    return { success: true, renewedUntil: endDate };
  }

  async listMemberships(vendorId, status = null) {
    let sql = `SELECT m.*, c.name as customer_name
               FROM memberships m
               LEFT JOIN customers c ON m.customer_id = c.id
               WHERE m.vendor_id = ?`;
    let params = [vendorId];

    if (status) {
      sql += ` AND m.status = ?`;
      params.push(status);
    }

    sql += ` ORDER BY m.created_at DESC`;
    return query(sql, params);
  }

  async listExpiringMemberships(vendorId, daysFromNow = 7) {
    const futureDate = new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const today = new Date().toISOString().split('T')[0];

    return query(
      `SELECT m.*, c.name as customer_name
       FROM memberships m
       LEFT JOIN customers c ON m.customer_id = c.id
       WHERE m.vendor_id = ? AND m.status = 'active'
       AND m.end_date BETWEEN ? AND ?
       ORDER BY m.end_date ASC`,
      [vendorId, today, futureDate]
    );
  }

  async createMembership(vendorId, customerId, planName, price = 0) {
    const membershipId = uuidv4();
    const startDate = new Date().toISOString().split('T')[0];
    const endDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    await query(
      `INSERT INTO memberships (id, vendor_id, customer_id, plan_name, status, start_date, end_date, price)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [membershipId, vendorId, customerId, planName, 'active', startDate, endDate, price]
    );

    return { success: true, membershipId };
  }
}

export default new MembershipService();
