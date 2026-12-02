import { EventEmitter } from "node:events";
import { QueueManager } from "../algorithms/QueueManager.js";
import { Customer, CustomerType } from "./Customer.js";
import { Teller } from "./Teller.js";
import SimulationSession from "../models/SimulationSession.js";
import CustomerRecord from "../models/CustomerRecord.js";

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export class Simulation extends EventEmitter {
  constructor() {
    super();
    this.interval = null;
    this.persistenceInterval = null;
    this.sessionId = null;
    this.resetState();
  }

  resetState() {
    this.queueManager = new QueueManager();

    this.tellers = [
      new Teller("teller-1", "Teller 1 · Standard Desk", 1.0),
      new Teller("teller-2", "Teller 2 · Express Desk", 0.6),
      new Teller("teller-3", "Teller 3 · VIP Specialist", 0.8)
    ];

    this.mode = "PRIORITY";
    this.regularRate = 30;
    this.vipRate = 15;

    this.paused = false;
    this.autoArrivalsEnabled = true;

    this.tickCount = 0;
    this.customerCounter = 1;
    this.sequence = 1;
    this.servedCount = 0;

    this.regularTimer = (60 / this.regularRate) * 1000;
    this.vipTimer = (60 / this.vipRate) * 1000;
    this.serviceAccumulator = 0;

    // Keeps the latest 30 customer journeys for the dashboard.
    this.customerJourneys = [];
  }

  async createSession() {
    try {
      const session = await SimulationSession.create({
        mode: this.mode,
        arrivalRates: {
          regular: this.regularRate,
          vip: this.vipRate
        }
      });

      this.sessionId = session._id;
    } catch (error) {
      console.error("Could not create MongoDB session:", error.message);
    }
  }

  start() {
    if (this.interval) return;

    this.createSession();
    this.interval = setInterval(() => this.advance(100), 100);
    this.persistenceInterval = setInterval(() => this.persistSession(), 5000);
  }

  stop() {
    if (this.interval) clearInterval(this.interval);
    if (this.persistenceInterval) clearInterval(this.persistenceInterval);

    this.interval = null;
    this.persistenceInterval = null;
  }

  async persistSession() {
    if (!this.sessionId) return;

    try {
      const state = this.getState();

      await SimulationSession.findByIdAndUpdate(this.sessionId, {
        status: this.paused ? "PAUSED" : "RUNNING",
        mode: this.mode,
        arrivalRates: {
          regular: this.regularRate,
          vip: this.vipRate
        },
        metrics: {
          tick: this.tickCount,
          queueLength: state.queueLength,
          servedCount: this.servedCount,
          averageWaitEstimate: state.averageWaitEstimate
        },
        tellerStats: state.tellers.map(({ id, label, processed, busyTicks }) => ({
          id,
          label,
          processed,
          busyTicks
        }))
      });
    } catch (error) {
      console.error("Session persistence failed:", error.message);
    }
  }

  advance(deltaMs) {
    if (!this.paused) {
      // Automatic arrivals can be disabled independently.
      if (this.autoArrivalsEnabled) {
        this.regularTimer -= deltaMs;
        this.vipTimer -= deltaMs;

        if (this.regularTimer <= 0) {
          this.spawnCustomer(CustomerType.REGULAR);
          this.regularTimer =
            (60 / this.regularRate) * 1000 * (0.8 + Math.random() * 0.4);
        }

        if (this.vipTimer <= 0) {
          this.spawnCustomer(CustomerType.VIP);
          this.vipTimer =
            (60 / this.vipRate) * 1000 * (0.8 + Math.random() * 0.4);
        }
      }

      // Teller processing continues even when automatic arrivals are disabled.
      this.serviceAccumulator += deltaMs;

      while (this.serviceAccumulator >= 1000) {
        this.serviceAccumulator -= 1000;
        this.processServiceTick();
      }
    }

    this.emit("state", this.getState());
  }

  createCustomer({ name, type }) {
    const now = Date.now();
    const id = `C${this.customerCounter++}`;

    return new Customer({
      id,
      name,
      type,
      entryTime: now,
      transactionTime: Math.floor(Math.random() * 4) + 3,
      sequence: this.sequence++
    });
  }

  addJourney(customer) {
    const journey = {
      id: customer.id,
      name: customer.name,
      type: customer.type,
      queue: customer.type === "VIP"
        ? "VIP MinHeap"
        : "Regular LinkedList",
      isNext: Boolean(customer.isNext),
      tellerId: null,
      status: "WAITING",
      entryTime: customer.entryTime,
      updatedAt: Date.now()
    };

    this.customerJourneys.unshift(journey);

    if (this.customerJourneys.length > 30) {
      this.customerJourneys.length = 30;
    }
  }

  updateJourney(customerId, updates) {
    const journey = this.customerJourneys.find(item => item.id === customerId);

    if (!journey) return;

    Object.assign(journey, updates, {
      updatedAt: Date.now()
    });
  }

  spawnCustomer(type) {
    const customer = this.createCustomer({
      name: `Customer ${this.customerCounter}`,
      type
    });

    this.queueManager.addCustomer(customer);
    this.addJourney(customer);

    this.emit("customer-arrived", {
      id: customer.id,
      name: customer.name,
      type
    });
  }

  addManualCustomer(name, type, { next = false } = {}) {
    const cleanName = String(name || "").trim();

    if (!cleanName || cleanName.length > 60) {
      throw new Error("Customer name must contain 1–60 characters.");
    }

    if (![CustomerType.VIP, CustomerType.REGULAR].includes(type)) {
      throw new Error("Customer type must be VIP or REGULAR.");
    }

    const customer = this.createCustomer({
      name: cleanName,
      type
    });

    this.queueManager.addCustomer(customer, { next });
    this.addJourney(customer);

    this.emit("customer-arrived", {
      id: customer.id,
      name: customer.name,
      type: customer.type,
      manual: true,
      next
    });

    this.emit("state", this.getState());

    return customer;
  }

  processServiceTick() {
    this.tickCount += 1;

    for (const teller of this.tellers) {
      const completed = teller.tick();

      if (completed) {
        this.completeCustomer(completed, teller);
      }
    }

    this.dispatchAvailableTellers();
  }

  dispatchAvailableTellers() {
    while (!this.queueManager.isEmpty()) {
      const idleTellers = this.tellers.filter(teller => teller.isIdle());

      if (idleTellers.length === 0) break;

      const customer = this.queueManager.nextCustomer(this.mode);

      if (!customer) break;

      const preferred = customer.type === "VIP"
        ? idleTellers.find(teller => teller.id === "teller-3")
        : null;

      const teller = preferred || idleTellers[0];

      teller.assignCustomer(customer);

      this.updateJourney(customer.id, {
        status: "SERVING",
        tellerId: teller.id,
        isNext: false
      });

      this.emit("customer-dispatched", {
        customerId: customer.id,
        customerName: customer.name,
        tellerId: teller.id
      });
    }
  }

  async completeCustomer(customer, teller) {
    this.servedCount += 1;
    customer.state = "COMPLETED";

    const completedAt = Date.now();
    const serviceStartedAt = customer.serviceStartedAt ?? completedAt;

    const waitingSeconds = Math.max(
      0,
      (serviceStartedAt - customer.entryTime) / 1000
    );

    this.updateJourney(customer.id, {
      status: "COMPLETED",
      tellerId: teller.id,
      completedAt
    });

    this.emit("customer-completed", {
      customerId: customer.id,
      customerName: customer.name,
      tellerId: teller.id
    });

    if (!this.sessionId) return;

    try {
      await CustomerRecord.create({
        sessionId: this.sessionId,
        customerId: customer.id,
        name: customer.name,
        type: customer.type,
        entryTime: new Date(customer.entryTime),
        serviceStartedAt: new Date(serviceStartedAt),
        completedAt: new Date(completedAt),
        tellerId: teller.id,
        waitingTimeSeconds: Number(waitingSeconds.toFixed(2)),
        serviceTimeSeconds: customer.serviceTime
      });
    } catch (error) {
      console.error("Could not save completed customer:", error.message);
    }
  }

  setMode(mode) {
    if (!["FIFO", "PRIORITY"].includes(mode)) {
      throw new Error("Mode must be FIFO or PRIORITY");
    }

    this.mode = mode;
    this.emit("state", this.getState());
  }

  setRates(regular, vip) {
    this.regularRate = clamp(Number(regular), 10, 60);
    this.vipRate = clamp(Number(vip), 5, 40);

    this.emit("state", this.getState());
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
    this.emit("state", this.getState());
  }

  setAutoArrivalsEnabled(enabled) {
    this.autoArrivalsEnabled = Boolean(enabled);
    this.emit("state", this.getState());
  }

  async reset() {
    this.stop();

    if (this.sessionId) {
      await SimulationSession.findByIdAndUpdate(this.sessionId, {
        status: "COMPLETED",
        endedAt: new Date()
      }).catch(() => { });
    }

    this.sessionId = null;
    this.resetState();

    await this.createSession();
    this.startTimersOnly();

    this.emit("state", this.getState());
  }

  startTimersOnly() {
    this.interval = setInterval(() => this.advance(100), 100);
    this.persistenceInterval = setInterval(() => this.persistSession(), 5000);
  }

  getState() {
    const waiting = this.queueManager.getWaitingCustomers(this.mode);

    const inService = this.tellers
      .filter(teller => teller.currentCustomer)
      .map(teller => teller.currentCustomer);

    const customers = [...waiting, ...inService].map(customer => ({
      id: customer.id,
      name: customer.name,
      type: customer.type,
      entryTime: customer.entryTime,
      state: customer.state,
      tellerId: customer.tellerId
    }));

    const vipCount = this.queueManager.getVipQueueSize();
    const regularCount = this.queueManager.getRegularQueueSize();
    const queueLength = vipCount + regularCount;

    const averageWaitEstimate = Number(
      ((vipCount * 1.8) + (regularCount * 3.8)).toFixed(1)
    );

    return {
      tick: this.tickCount,
      mode: this.mode,
      paused: this.paused,
      autoArrivalsEnabled: this.autoArrivalsEnabled,
      regularRate: this.regularRate,
      vipRate: this.vipRate,
      vipQueue: vipCount,
      regQueue: regularCount,
      queueLength,
      servedCount: this.servedCount,
      averageWaitEstimate,
      customers,
      customerJourneys: this.customerJourneys,
      tellers: this.tellers.map(teller => ({
        id: teller.id,
        label: teller.label,
        speed: teller.speedFactor,
        status: teller.isIdle() ? "IDLE" : "BUSY",
        timeLeft: teller.remainingTime,
        totalTime: teller.totalTime,
        processed: teller.totalCustomersProcessed,
        busyTicks: teller.totalBusyTicks,
        currentCustomerId: teller.currentCustomer?.id ?? null,
        currentCustomerName: teller.currentCustomer?.name ?? null,
        currentCustomerType: teller.currentCustomer?.type ?? null
      })),
      updatedAt: Date.now()
    };
  }
}