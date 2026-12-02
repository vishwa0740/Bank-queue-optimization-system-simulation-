import { MinHeap } from "./MinHeap.js";
import { LinkedList } from "./LinkedList.js";

export class QueueManager {
  constructor() {
    this.vipQueue = new MinHeap((a, b) =>
      a.entryTime - b.entryTime || a.sequence - b.sequence
    );

    this.regularQueue = new LinkedList();

    // Customers manually marked as NEXT.
    this.nextCustomers = [];
  }

  addCustomer(customer, { next = false } = {}) {
    customer.isNext = next;

    if (next) {
      this.nextCustomers.push(customer);
    } else if (customer.type === "VIP") {
      this.vipQueue.insert(customer);
    } else {
      this.regularQueue.enqueue(customer);
    }
  }

  isEmpty() {
    return (
      this.nextCustomers.length === 0 &&
      this.vipQueue.isEmpty() &&
      this.regularQueue.isEmpty()
    );
  }

  nextCustomer(mode = "PRIORITY") {
    if (this.isEmpty()) return null;

    // Explicit next-customer override comes before normal queue logic.
    if (this.nextCustomers.length > 0) {
      const customer = this.nextCustomers.shift();
      customer.isNext = false;
      return customer;
    }

    if (mode === "FIFO") {
      const vip = this.vipQueue.peek();
      const regular = this.regularQueue.peek();

      if (!vip) return this.regularQueue.dequeue();
      if (!regular) return this.vipQueue.extractMin();

      if (vip.entryTime < regular.entryTime) return this.vipQueue.extractMin();
      if (regular.entryTime < vip.entryTime) return this.regularQueue.dequeue();

      return vip.sequence <= regular.sequence
        ? this.vipQueue.extractMin()
        : this.regularQueue.dequeue();
    }

    return !this.vipQueue.isEmpty()
      ? this.vipQueue.extractMin()
      : this.regularQueue.dequeue();
  }

  getVipQueueSize() {
    return (
      this.vipQueue.size +
      this.nextCustomers.filter(c => c.type === "VIP").length
    );
  }

  getRegularQueueSize() {
    return (
      this.regularQueue.size +
      this.nextCustomers.filter(c => c.type === "REGULAR").length
    );
  }

  getWaitingCustomers(mode = "PRIORITY") {
    const vip = this.vipQueue.toArray();
    const regular = this.regularQueue.toArray();

    const normalQueue = mode === "FIFO"
      ? [...vip, ...regular].sort((a, b) =>
        a.entryTime - b.entryTime || a.sequence - b.sequence
      )
      : [...vip, ...regular].sort((a, b) =>
        (a.type === b.type ? 0 : a.type === "VIP" ? -1 : 1) ||
        a.entryTime - b.entryTime ||
        a.sequence - b.sequence
      );

    // Always display manually prioritized customers first.
    return [...this.nextCustomers, ...normalQueue];
  }

  clear() {
    this.vipQueue.clear();
    this.regularQueue.clear();
    this.nextCustomers = [];
  }
}