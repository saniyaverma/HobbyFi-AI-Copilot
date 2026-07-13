export class IntentParser {
  parse(userMessage) {
    const message = userMessage.toLowerCase().trim();
    
    // Revenue queries
    if (message.includes('revenue') || message.includes('earnings') || message.includes('income')) {
      if (message.includes('today')) return { intent: 'GET_DAILY_REVENUE', confidence: 0.95, type: 'read' };
      if (message.includes('month') || message.includes('monthly')) return { intent: 'GET_MONTHLY_REVENUE', confidence: 0.95, type: 'read' };
      return { intent: 'GET_REVENUE', confidence: 0.85, type: 'read' };
    }

    // Membership queries
    if (message.includes('membership') || message.includes('trial')) {
      if (message.includes('extend')) return { intent: 'EXTEND_MEMBERSHIP', confidence: 0.9, type: 'write' };
      if (message.includes('expir')) return { intent: 'LIST_EXPIRING_MEMBERSHIPS', confidence: 0.9, type: 'read' };
      if (message.includes('renew')) return { intent: 'RENEW_MEMBERSHIP', confidence: 0.9, type: 'write' };
      if (message.includes('list') || message.includes('show')) return { intent: 'LIST_MEMBERSHIPS', confidence: 0.85, type: 'read' };
      return { intent: 'GET_MEMBERSHIP_INFO', confidence: 0.8, type: 'read' };
    }

    // Booking queries
    if (message.includes('book') || message.includes('booking') || message.includes('court')) {
      if (message.includes('cancel')) return { intent: 'CANCEL_BOOKING', confidence: 0.9, type: 'write' };
      if (message.includes('create') || message.includes('make')) return { intent: 'CREATE_BOOKING', confidence: 0.85, type: 'write' };
      if (message.includes('list') || message.includes('show')) return { intent: 'LIST_BOOKINGS', confidence: 0.9, type: 'read' };
      if (message.includes('available')) return { intent: 'CHECK_AVAILABILITY', confidence: 0.9, type: 'read' };
      return { intent: 'GET_BOOKING_INFO', confidence: 0.8, type: 'read' };
    }

    // Customer queries
    if (message.includes('customer') || message.includes('member')) {
      if (message.includes('list')) return { intent: 'LIST_CUSTOMERS', confidence: 0.9, type: 'read' };
      if (message.includes('profile')) return { intent: 'GET_CUSTOMER_PROFILE', confidence: 0.9, type: 'read' };
      return { intent: 'GET_CUSTOMER_INFO', confidence: 0.8, type: 'read' };
    }

    // Community queries
    if (message.includes('community') || message.includes('event') || message.includes('participant')) {
      if (message.includes('event')) return { intent: 'GET_COMMUNITY_EVENTS', confidence: 0.9, type: 'read' };
      if (message.includes('participant')) return { intent: 'GET_EVENT_PARTICIPANTS', confidence: 0.9, type: 'read' };
      return { intent: 'GET_COMMUNITY_INFO', confidence: 0.85, type: 'read' };
    }

    // Analytics and KPIs
    if (message.includes('kpi') || message.includes('stat') || message.includes('report') || message.includes('analytics')) {
      return { intent: 'GET_KPIs', confidence: 0.9, type: 'read' };
    }

    return { intent: 'UNKNOWN', confidence: 0.3, type: 'unknown' };
  }

  extractEntities(message, intent) {
    const entities = {
      name: null,
      date: null,
      facilityId: null,
      customerId: null,
      duration: null,
      time: null,
      days: null
    };

    const message_lower = message.toLowerCase();

    // Extract names (patterns like "Rahul", "Priya", "Arjun")
    const namePatterns = [
      /(?:for|to|extend|member|customer|user)\s+(\w+)/i,
      /^(\w+)(?:'s|s)?\s+/i
    ];
    
    for (const pattern of namePatterns) {
      const match = message.match(pattern);
      if (match && match[1] && match[1].length > 2) {
        entities.name = match[1];
        break;
      }
    }

    // Extract dates (tomorrow, next week, specific dates)
    if (message_lower.includes('tomorrow')) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      entities.date = tomorrow.toISOString().split('T')[0];
    } else if (message_lower.includes('today')) {
      entities.date = new Date().toISOString().split('T')[0];
    }

    // Extract times
    const timePattern = /(\d{1,2}):?(\d{2})?\s*(am|pm)?/i;
    const timeMatch = message.match(timePattern);
    if (timeMatch) {
      entities.time = `${timeMatch[1]}:${timeMatch[2] || '00'}`;
    }

    // Extract duration/days
    const durationPattern = /(\d+)\s*(day|week|month|hour)/i;
    const durationMatch = message.match(durationPattern);
    if (durationMatch) {
      entities.duration = durationMatch[1];
      entities.days = parseInt(durationMatch[1]);
    }

    // Extract facility reference (Court 1, Court 2, etc.)
    const facilityPattern = /(court|facility)\s+(\d+|\w+)/i;
    const facilityMatch = message.match(facilityPattern);
    if (facilityMatch) {
      entities.facility = facilityMatch[2];
    }

    return entities;
  }
}

export default new IntentParser();
