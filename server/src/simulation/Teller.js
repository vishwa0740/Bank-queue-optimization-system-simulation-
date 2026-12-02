export class Teller {
  constructor(id, label, speedFactor) {
    this.id = id;
    this.label = label;
    this.speedFactor = speedFactor;
    this.currentCustomer = null;
    this.remainingTime = 0;
    this.totalTime = 0;
    this.totalCustomersProcessed = 0;
    this.totalBusyTicks = 0;
  }

  isIdle() {
    return this.currentCustomer === null;
  }

  getEstimatedWaitTime() {
    return this.remainingTime;
  }

  assignCustomer(customer, now = Date.now()) {
    this.currentCustomer = customer;
    // Match the original Java backend: integer conversion truncates decimals.
    this.totalTime = Math.max(1, Math.trunc(customer.transactionTime * this.speedFactor));
    this.remainingTime = this.totalTime;
    customer.tellerId = this.id;
    customer.serviceStartedAt = now;
    customer.serviceTime = this.totalTime;
    customer.state = "FLYING_TO_TELLER";
  }

  tick() {
    if (!this.currentCustomer) return null;

    this.totalBusyTicks += 1;
    this.remainingTime -= 1;

    if (this.remainingTime <= 0) {
      const completed = this.currentCustomer;
      this.currentCustomer = null;
      this.totalCustomersProcessed += 1;
      this.remainingTime = 0;
      return completed;
    }
    return null;
  }

  getCurrentCustomerStatus() {
    return this.isIdle()
      ? "IDLE"
      : `BUSY (${this.currentCustomer.id} - ${this.remainingTime}s left)`;
  }
}
