// Binary Min-Heap. The supplied comparator defines which item has priority.
export class MinHeap {
  constructor(compare) {
    this.items = [];
    this.compare = compare;
  }

  get size() {
    return this.items.length;
  }

  isEmpty() {
    return this.items.length === 0;
  }

  peek() {
    return this.items[0] ?? null;
  }

  insert(value) {
    this.items.push(value);
    let index = this.items.length - 1;

    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);
      if (this.compare(this.items[index], this.items[parent]) >= 0) break;
      [this.items[index], this.items[parent]] = [this.items[parent], this.items[index]];
      index = parent;
    }
  }

  extractMin() {
    if (this.isEmpty()) return null;
    if (this.items.length === 1) return this.items.pop();

    const minimum = this.items[0];
    this.items[0] = this.items.pop();
    this.heapifyDown(0);
    return minimum;
  }

  heapifyDown(index) {
    const length = this.items.length;

    while (true) {
      let smallest = index;
      const left = index * 2 + 1;
      const right = index * 2 + 2;

      if (left < length && this.compare(this.items[left], this.items[smallest]) < 0) {
        smallest = left;
      }
      if (right < length && this.compare(this.items[right], this.items[smallest]) < 0) {
        smallest = right;
      }
      if (smallest === index) break;

      [this.items[index], this.items[smallest]] = [this.items[smallest], this.items[index]];
      index = smallest;
    }
  }

  toArray() {
    return [...this.items].sort(this.compare);
  }

  clear() {
    this.items = [];
  }
}
