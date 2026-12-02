export const CustomerType = Object.freeze({
  REGULAR: "REGULAR",
  VIP: "VIP"
});

export class Customer {
  constructor({ id, name, type, entryTime, transactionTime, sequence }) {
    this.id = id;
    this.name = name || id;
    this.type = type;
    this.entryTime = entryTime;
    this.transactionTime = transactionTime;
    this.sequence = sequence;
    this.state = "QUEUED";
    this.tellerId = null;
    this.serviceStartedAt = null;
    this.serviceTime = 0;
  }
}