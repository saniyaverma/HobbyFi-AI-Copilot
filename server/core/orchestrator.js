import intentParser from "./intentParser.js";
import guardrails from "./guardrails.js";
import bookingService from "../services/bookingService.js";
import membershipService from "../services/membershipService.js";
import customerService from "../services/customerService.js";
import communityService from "../services/communityService.js";
import analyticsService from "../services/analyticsService.js";
import { query } from "../services/database.js";

export class Orchestrator {
  constructor() {
    this.sessionMemory = new Map(); // vendorId -> session context
  }

  initSession(vendorId, vendorInfo) {
    this.sessionMemory.set(vendorId, {
      vendorInfo,
      conversationHistory: [],
      lastAction: null,
      undoStack: [],
    });
  }

  getSession(vendorId) {
    return this.sessionMemory.get(vendorId);
  }

  async orchestrate(vendorId, userMessage) {
    try {
      // Step 1: Receive Request
      let session = this.getSession(vendorId);
      if (!session) {
        this.initSession(vendorId, {
          id: vendorId,
          name: "The Court Badminton Club",
          email: "admin@thecourtbc.com",
          enabledServices: ["Play", "Pass", "Community"],
        });
        session = this.getSession(vendorId);
      }

      // Step 2: Understand Intent
      const parsed = intentParser.parse(userMessage);
      const entities = intentParser.extractEntities(userMessage, parsed.intent);

      // Step 3: Plan & Select Business Services
      const plan = this.planExecution(parsed.intent, entities);

      // Step 4: Apply Guardrails
      const guardrailResult = guardrails.check(
        parsed.intent,
        entities,
        parsed.type,
        null,
        parsed.confidence,
      );

      if (guardrailResult.shouldReject) {
        return {
          success: false,
          response: guardrailResult.violations[0].message,
          requiresAction: false,
          step: "GUARDRAILS",
        };
      }

      if (guardrailResult.requiresClarification) {
        return {
          success: false,
          response: guardrailResult.violations[0].message,
          requiresAction: "clarification",
          step: "GUARDRAILS",
        };
      }

      // Step 5: Execute & Fetch Results
      let result;
      try {
        result = await this.executeBusinessService(
          vendorId,
          parsed.intent,
          entities,
        );
      } catch (error) {
        return {
          success: false,
          response: `Error executing operation: ${error.message}`,
          step: "EXECUTION",
        };
      }

      // Step 6: Compose Response
      const response = this.composeResponse(
        parsed.intent,
        result,
        guardrailResult,
      );

      // Store in session
      if (session) {
        session.conversationHistory.push({
          userMessage,
          copilotResponse: response.message,
          intent: parsed.intent,
          timestamp: new Date(),
        });
        session.lastAction = {
          intent: parsed.intent,
          result,
          canUndo: guardrails.supportsUndo(parsed.intent),
        };
      }

      return {
        success: result.success !== false,
        response: response.message,
        data: result,
        requiresConfirmation: guardrailResult.requiresConfirmation,
        step: "COMPLETE",
      };
    } catch (error) {
      console.error("Orchestration error:", error);
      return {
        success: false,
        response: `An error occurred: ${error.message}`,
        step: "ERROR",
      };
    }
  }

  planExecution(intent, entities) {
    const plans = {
      GET_DAILY_REVENUE: {
        services: ["Analytics"],
        operation: "getDailyRevenue",
      },
      GET_MONTHLY_REVENUE: {
        services: ["Analytics"],
        operation: "getMonthlyRevenue",
      },
      GET_REVENUE: { services: ["Analytics"], operation: "getKPIs" },
      LIST_MEMBERSHIPS: {
        services: ["Membership"],
        operation: "listMemberships",
      },
      LIST_EXPIRING_MEMBERSHIPS: {
        services: ["Membership"],
        operation: "listExpiringMemberships",
      },
      EXTEND_MEMBERSHIP: {
        services: ["Membership", "Customer"],
        operation: "extendTrial",
        needsConfirmation: true,
      },
      RENEW_MEMBERSHIP: {
        services: ["Membership"],
        operation: "renewMembership",
        needsConfirmation: true,
      },
      GET_MEMBERSHIP_INFO: {
        services: ["Membership"],
        operation: "getMembership",
      },
      CREATE_BOOKING: {
        services: ["Booking"],
        operation: "createBooking",
        needsConfirmation: true,
      },
      CANCEL_BOOKING: {
        services: ["Booking"],
        operation: "cancelBooking",
        needsConfirmation: true,
      },
      LIST_BOOKINGS: { services: ["Booking"], operation: "listBookings" },
      CHECK_AVAILABILITY: {
        services: ["Booking"],
        operation: "searchAvailability",
      },
      GET_BOOKING_INFO: { services: ["Booking"], operation: "getBooking" },
      LIST_CUSTOMERS: { services: ["Customer"], operation: "listCustomers" },
      GET_CUSTOMER_PROFILE: {
        services: ["Customer"],
        operation: "getCustomerProfile",
      },
      GET_CUSTOMER_INFO: { services: ["Customer"], operation: "getCustomer" },
      GET_COMMUNITY_EVENTS: {
        services: ["Community"],
        operation: "getCommunityEvents",
      },
      GET_EVENT_PARTICIPANTS: {
        services: ["Community"],
        operation: "getEventParticipants",
      },
      GET_COMMUNITY_INFO: {
        services: ["Community"],
        operation: "getCommunity",
      },
      GET_KPIs: { services: ["Analytics"], operation: "getKPIs" },
    };

    return plans[intent] || { services: [], operation: "unknown" };
  }

  async executeBusinessService(vendorId, intent, entities) {
    const today = new Date().toISOString().split("T")[0];

    try {
      switch (intent) {
        case "GET_DAILY_REVENUE":
          const dailyRev = await analyticsService.getDailyRevenue(
            vendorId,
            today,
          );
          return { success: true, revenue: dailyRev, date: today };

        case "GET_MONTHLY_REVENUE":
          const monthlyRev = await analyticsService.getMonthlyRevenue(vendorId);
          return { success: true, revenue: monthlyRev };

        case "GET_KPIs":
          const kpis = await analyticsService.getKPIs(vendorId);
          return { success: true, data: kpis };

        case "LIST_MEMBERSHIPS":
          const memberships = await membershipService.listMemberships(vendorId);
          return { success: true, memberships, count: memberships.length };

        case "LIST_EXPIRING_MEMBERSHIPS":
          const expiring =
            await membershipService.listExpiringMemberships(vendorId);
          return {
            success: true,
            memberships: expiring,
            count: expiring.length,
          };

        case "EXTEND_MEMBERSHIP": {
          // First find the customer
          const customer = await customerService.getCustomerByName(
            vendorId,
            entities.name,
          );
          if (!customer) {
            return {
              success: false,
              error: `Customer "${entities.name}" not found`,
            };
          }

          // Find their trial membership
          const memberships = await membershipService.getMembershipByCustomer(
            customer.id,
            vendorId,
          );
          const trialMembership = memberships.find((m) => m.status === "trial");

          if (!trialMembership) {
            return {
              success: false,
              error: `No active trial membership found for ${customer.name}`,
            };
          }

          const result = await membershipService.extendTrial(
            trialMembership.id,
            vendorId,
            entities.days,
          );
          return {
            success: true,
            message: `Extended trial for ${customer.name} by ${entities.days} days`,
            membershipId: trialMembership.id,
            newTrialEndDate: result.newTrialEndDate,
          };
        }

        case "RENEW_MEMBERSHIP": {
          const customer = await customerService.getCustomerByName(
            vendorId,
            entities.name,
          );
          if (!customer) {
            return {
              success: false,
              error: `Customer "${entities.name}" not found`,
            };
          }

          const memberships = await membershipService.getMembershipByCustomer(
            customer.id,
            vendorId,
          );
          const membership = memberships[0]; // Most recent

          if (!membership) {
            return {
              success: false,
              error: `No membership found for ${customer.name}`,
            };
          }

          const result = await membershipService.renewMembership(
            membership.id,
            vendorId,
          );
          return {
            success: true,
            message: `Renewed membership for ${customer.name}`,
            renewedUntil: result.renewedUntil,
          };
        }

        case "LIST_BOOKINGS":
          const bookings = await bookingService.listBookings(
            vendorId,
            entities.date,
          );
          return { success: true, bookings, count: bookings.length };

        case "CREATE_BOOKING": {
          const customer = await customerService.getCustomerByName(
            vendorId,
            entities.name,
          );
          if (!customer) {
            return {
              success: false,
              error: `Customer "${entities.name}" not found`,
            };
          }

          // Get first facility for demo
          const facilities = await query(
            `SELECT * FROM facilities WHERE vendor_id = ? LIMIT 1`,
            [vendorId],
          );

          if (!facilities || facilities.length === 0) {
            return { success: false, error: "No facilities available" };
          }

          const facilityId = facilities[0].id;
          const startTime = entities.time || "18:00";
          const endTime = entities.time
            ? String(parseInt(entities.time.split(":")[0]) + 1) + ":00"
            : "19:00";

          const result = await bookingService.createBooking(
            vendorId,
            facilityId,
            customer.id,
            entities.date,
            startTime,
            endTime,
          );

          return {
            success: true,
            message: `Booking created for ${customer.name} on ${entities.date} at ${startTime}`,
            bookingId: result.bookingId,
            amount: result.amount,
          };
        }

        case "LIST_CUSTOMERS":
          const customers = await customerService.listCustomers(vendorId);
          return { success: true, customers, count: customers.length };

        case "GET_CUSTOMER_PROFILE": {
          const customer = await customerService.getCustomerByName(
            vendorId,
            entities.name,
          );
          if (!customer) {
            return {
              success: false,
              error: `Customer "${entities.name}" not found`,
            };
          }

          const profile = await customerService.getCustomerProfile(
            customer.id,
            vendorId,
          );
          return { success: true, profile };
        }

        case "GET_COMMUNITY_EVENTS": {
          const communities = await communityService.listCommunities(vendorId);
          if (!communities || communities.length === 0) {
            return {
              success: true,
              message: "No communities found",
              events: [],
            };
          }

          const communityId = communities[0].id;
          const result = await communityService.getCommunityEvents(
            communityId,
            vendorId,
          );
          return { success: true, data: result };
        }

        default:
          return { success: false, error: "Operation not implemented" };
      }
    } catch (error) {
      throw error;
    }
  }

  composeResponse(intent, result, guardrailResult) {
    if (!result.success) {
      return { message: result.error || "Operation failed" };
    }

    const responses = {
      GET_DAILY_REVENUE: () =>
        `Today's revenue is ₹${result.revenue.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`,
      GET_MONTHLY_REVENUE: () =>
        `Monthly revenue is ₹${result.revenue.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`,
      GET_KPIs: () =>
        `📊 Here are your KPIs:\n• Daily Revenue: ₹${result.data.dailyRevenue.toLocaleString("en-IN", { maximumFractionDigits: 2 })}\n• Monthly Revenue: ₹${result.data.monthlyRevenue.toLocaleString("en-IN", { maximumFractionDigits: 2 })}\n• Active Members: ${result.data.activeMembers}\n• Total Customers: ${result.data.totalCustomers}\n• Bookings Today: ${result.data.totalBookingsToday}`,
      LIST_MEMBERSHIPS: () =>
        `Found ${result.count} memberships.\n${result.memberships.map((m) => `• ${m.customer_name}: ${m.plan_name} (${m.status})`).join("\n")}`,
      LIST_EXPIRING_MEMBERSHIPS: () =>
        `${result.count} memberships expiring this week:\n${result.memberships.map((m) => `• ${m.customer_name}: expires ${m.end_date}`).join("\n")}`,
      EXTEND_MEMBERSHIP: () =>
        `✓ Extended ${result.message}. New trial end date: ${result.newTrialEndDate}`,
      RENEW_MEMBERSHIP: () =>
        `✓ Renewed membership. ${result.message}. Valid until: ${result.renewedUntil}`,
      LIST_BOOKINGS: () =>
        `${result.count} bookings scheduled:\n${result.bookings.map((b) => `• ${b.customer_name} - ${b.facility_name} on ${b.booking_date} at ${b.start_time}`).join("\n")}`,
      CREATE_BOOKING: () => `✓ ${result.message} (₹${result.amount})`,
      LIST_CUSTOMERS: () =>
        `Total customers: ${result.count}\n${result.customers.map((c) => `• ${c.name} (${c.status})`).join("\n")}`,
      GET_CUSTOMER_PROFILE: () => {
        const p = result.profile;
        return `📋 ${p.customer.name}\nEmail: ${p.customer.email}\nStatus: ${p.customer.status}\nMemberships: ${p.memberships.length}\nRecent Bookings: ${p.recentBookings.length}`;
      },
      GET_COMMUNITY_EVENTS: () => {
        const d = result.data;
        return `Community: ${d.community.name}\nEvents: ${d.events.length}\n${d.events.map((e) => `• ${e.event_name} on ${e.event_date}`).join("\n")}`;
      },
    };

    const responseFunc = responses[intent];
    const message = responseFunc
      ? responseFunc()
      : result.message || "Operation completed successfully";

    if (guardrailResult.requiresConfirmation) {
      return {
        message: `⚠️ Action requires confirmation:\n\n${message}\n\nPlease confirm to proceed.`,
      };
    }

    return { message };
  }

  clearSession(vendorId) {
    const session = this.getSession(vendorId);
    if (session) {
      // Save to chat history before clearing
      // In production, this would be persisted to database
      console.log(`Session cleared for vendor ${vendorId}`);
    }
    this.sessionMemory.delete(vendorId);
  }
}

export default new Orchestrator();
