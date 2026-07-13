import { query } from './database.js';

export class CommunityService {
  async getCommunity(communityId, vendorId) {
    const community = await query(
      `SELECT * FROM communities WHERE id = ? AND vendor_id = ?`,
      [communityId, vendorId]
    );
    return community[0] || null;
  }

  async listCommunities(vendorId) {
    return query(
      `SELECT * FROM communities WHERE vendor_id = ? ORDER BY name ASC`,
      [vendorId]
    );
  }

  async getCommunityEvents(communityId, vendorId) {
    const community = await this.getCommunity(communityId, vendorId);
    if (!community) throw new Error('Community not found');

    const events = await query(
      `SELECT * FROM community_events WHERE community_id = ? 
       ORDER BY event_date DESC`,
      [communityId]
    );

    return { community, events };
  }

  async getEventParticipants(eventId, vendorId) {
    const event = await query(
      `SELECT ce.* FROM community_events ce
       LEFT JOIN communities c ON ce.community_id = c.id
       WHERE ce.id = ? AND c.vendor_id = ?`,
      [eventId, vendorId]
    );

    if (!event || event.length === 0) {
      throw new Error('Event not found');
    }

    return {
      event: event[0],
      participantCount: event[0].participant_count,
      participants: []  // In a real app, would fetch from a registrations table
    };
  }

  async listUpcomingEvents(vendorId, daysFromNow = 30) {
    const futureDate = new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const today = new Date().toISOString().split('T')[0];

    return query(
      `SELECT ce.*, c.name as community_name
       FROM community_events ce
       LEFT JOIN communities c ON ce.community_id = c.id
       WHERE c.vendor_id = ? AND ce.event_date BETWEEN ? AND ?
       ORDER BY ce.event_date ASC`,
      [vendorId, today, futureDate]
    );
  }
}

export default new CommunityService();
