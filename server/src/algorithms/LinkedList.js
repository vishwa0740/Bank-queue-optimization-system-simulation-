class Node {
  constructor(value) {
    this.value = value;
    this.next = null;
  }
}

// Singly linked FIFO queue: enqueue and dequeue are O(1).
export class LinkedList {
  constructor() {
    this.head = null;
    this.tail = null;
    this.length = 0;
  }

  enqueue(value) {
    const node = new Node(value);
    if (!this.tail) {
      this.head = node;
      this.tail = node;
    } else {
      this.tail.next = node;
      this.tail = node;
    }
    this.length += 1;
  }

  dequeue() {
    if (!this.head) return null;
    const value = this.head.value;
    this.head = this.head.next;
    this.length -= 1;
    if (!this.head) this.tail = null;
    return value;
  }

  peek() {
    return this.head?.value ?? null;
  }

  isEmpty() {
    return this.length === 0;
  }

  get size() {
    return this.length;
  }

  toArray() {
    const values = [];
    let node = this.head;
    while (node) {
      values.push(node.value);
      node = node.next;
    }
    return values;
  }

  clear() {
    this.head = null;
    this.tail = null;
    this.length = 0;
  }
}
