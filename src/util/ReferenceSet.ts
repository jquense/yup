import type { SchemaRefDescription } from '../schema';
import Reference from '../Reference';
import isDate from './isDate';

function sameDate(item: unknown, value: Date) {
  return isDate(item) && item.getTime() === value.getTime();
}

export default class ReferenceSet extends Set<unknown | Reference> {
  static includes(resolved: unknown[], value: unknown) {
    return (
      resolved.includes(value) ||
      (isDate(value) && resolved.some((item) => sameDate(item, value)))
    );
  }

  delete(value: unknown) {
    let removed = super.delete(value);
    // Chaining and concatenation must remove every matching date.
    if (isDate(value)) {
      for (const item of this) {
        if (sameDate(item, value)) {
          super.delete(item);
          removed = true;
        }
      }
    }
    return removed;
  }

  describe() {
    const description = [] as Array<unknown | SchemaRefDescription>;

    for (const item of this.values()) {
      description.push(Reference.isRef(item) ? item.describe() : item);
    }
    return description;
  }

  resolveAll(resolve: (v: unknown | Reference) => unknown) {
    let result = [] as unknown[];
    for (const item of this.values()) {
      result.push(resolve(item));
    }
    return result;
  }

  clone() {
    return new ReferenceSet(this.values());
  }

  merge(newItems: ReferenceSet, removeItems: ReferenceSet) {
    const next = this.clone();

    newItems.forEach((value) => next.add(value));
    removeItems.forEach((value) => next.delete(value));
    return next;
  }
}
