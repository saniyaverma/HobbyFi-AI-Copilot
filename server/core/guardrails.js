export class Guardrails {
  constructor() {
    this.violations = [];
  }

  reset() {
    this.violations = [];
  }

  // Input validation guardrail
  validateInputs(intent, entities) {
    if (intent === 'EXTEND_MEMBERSHIP') {
      if (!entities.name) {
        this.violations.push({
          type: 'INPUT_VALIDATION',
          severity: 'error',
          message: 'Missing customer name. Please specify which member to update.',
          requiresClarification: true
        });
        return false;
      }
      if (!entities.days) {
        this.violations.push({
          type: 'INPUT_VALIDATION',
          severity: 'error',
          message: 'Please specify how many days to extend the trial (e.g., "extend by 7 days").',
          requiresClarification: true
        });
        return false;
      }
    }

    if (intent === 'CREATE_BOOKING') {
      if (!entities.date) {
        this.violations.push({
          type: 'INPUT_VALIDATION',
          severity: 'error',
          message: 'Please specify the booking date.',
          requiresClarification: true
        });
        return false;
      }
      if (!entities.time) {
        this.violations.push({
          type: 'INPUT_VALIDATION',
          severity: 'error',
          message: 'Please specify the time for the booking.',
          requiresClarification: true
        });
        return false;
      }
    }

    return true;
  }

  // Ambiguity resolution guardrail
  checkAmbiguity(intent, entities, intentConfidence) {
    if (intentConfidence < 0.75) {
      this.violations.push({
        type: 'AMBIGUITY_RESOLUTION',
        severity: 'warning',
        message: 'I\'m not entirely sure what you\'re asking. Could you please clarify?',
        requiresConfirmation: false,
        requiresClarification: true
      });
      return false;
    }
    return true;
  }

  // Safety and data integrity guardrail
  validateBusinessLogic(intent, entities, businessContext) {
    if (intent === 'EXTEND_MEMBERSHIP' && businessContext) {
      const membership = businessContext.membership;
      
      if (membership.status !== 'trial') {
        this.violations.push({
          type: 'SAFETY_CHECK',
          severity: 'error',
          message: 'This membership is not a trial membership. Only trial memberships can be extended.',
          shouldReject: true
        });
        return false;
      }

      if (entities.days > 90) {
        this.violations.push({
          type: 'SAFETY_CHECK',
          severity: 'warning',
          message: `Extending trial by ${entities.days} days exceeds the typical policy. Proceed with caution.`,
          requiresConfirmation: true
        });
      }
    }

    if (intent === 'CANCEL_BOOKING' && businessContext) {
      const booking = businessContext.booking;
      const bookingDate = new Date(booking.booking_date);
      const today = new Date();
      const hoursUntilBooking = (bookingDate - today) / (1000 * 60 * 60);

      if (hoursUntilBooking < 24) {
        this.violations.push({
          type: 'SAFETY_CHECK',
          severity: 'warning',
          message: 'This booking is within 24 hours. Cancellation may have penalties.',
          requiresConfirmation: true
        });
      }
    }

    return true;
  }

  // Write operation confirmation guardrail
  requiresConfirmation(intent, type) {
    const writeOperations = [
      'CREATE_BOOKING',
      'CANCEL_BOOKING',
      'EXTEND_MEMBERSHIP',
      'RENEW_MEMBERSHIP',
      'UPDATE_CUSTOMER_STATUS'
    ];

    if (writeOperations.includes(intent)) {
      this.violations.push({
        type: 'WRITE_CONFIRMATION',
        severity: 'info',
        message: 'This action will modify data. Please confirm before proceeding.',
        requiresConfirmation: true
      });
      return true;
    }
    return false;
  }

  // Recovery guardrail (for undo capabilities)
  supportsUndo(intent) {
    const undoableOperations = [
      'CREATE_BOOKING',
      'CANCEL_BOOKING',
      'EXTEND_MEMBERSHIP',
      'RENEW_MEMBERSHIP'
    ];

    return undoableOperations.includes(intent);
  }

  check(intent, entities, type, businessContext = null, intentConfidence = 0.85) {
    this.reset();

    // 1. Input Validation (highest priority)
    if (!this.validateInputs(intent, entities)) {
      return this.getViolations();
    }

    // 2. Ambiguity Resolution
    if (!this.checkAmbiguity(intent, entities, intentConfidence)) {
      return this.getViolations();
    }

    // 3. Safety and Data Integrity
    if (!this.validateBusinessLogic(intent, entities, businessContext)) {
      return this.getViolations();
    }

    // 4. Write Confirmation
    if (type === 'write') {
      this.requiresConfirmation(intent, type);
    }

    return this.getViolations();
  }

  getViolations() {
    return {
      passed: this.violations.length === 0,
      violations: this.violations,
      requiresConfirmation: this.violations.some(v => v.requiresConfirmation),
      requiresClarification: this.violations.some(v => v.requiresClarification),
      shouldReject: this.violations.some(v => v.shouldReject)
    };
  }
}

export default new Guardrails();
