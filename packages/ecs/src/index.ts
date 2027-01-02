export type Entity = number;
export class World {
  private next = 1;
  private alive = new Set<Entity>();
  private stores = new Map<symbol, Map<Entity, unknown>>();

  get size(): number { return this.alive.size; }
  isAlive(id: Entity): boolean { return this.alive.has(id); }

  /** IDs are monotonic inside this world; destroyed IDs are never reused. */
  create(): Entity {
    if (!Number.isSafeInteger(this.next)) throw new RangeError("Entity ID space exhausted");
    const id = this.next++;
    this.alive.add(id);
    return id;
  }

  destroy(id: Entity): void {
    if (!this.alive.delete(id)) return;
    for (const [key, store] of this.stores) {
      store.delete(id);
      if (store.size === 0) this.stores.delete(key);
    }
  }

  set<T>(id: Entity, key: Component<T>, value: T): void {
    if (!this.alive.has(id)) throw new Error("Unknown entity");
    let store = this.stores.get(key.id);
    if (!store) { store = new Map(); this.stores.set(key.id, store); }
    store.set(id, value);
  }

  get<T>(id: Entity, key: Component<T>): T | undefined {
    return this.stores.get(key.id)?.get(id) as T | undefined;
  }

  /** Presence is independent of value (undefined may itself be a component). */
  has<T>(id: Entity, key: Component<T>): boolean {
    return this.stores.get(key.id)?.has(id) ?? false;
  }

  /** Detach a component without destroying the entity or unrelated components. */
  remove<T>(id: Entity, key: Component<T>): boolean {
    const store = this.stores.get(key.id);
    if (!store || !store.delete(id)) return false;
    if (store.size === 0) this.stores.delete(key.id);
    return true;
  }

  /**
   * Detached snapshot in creation/ID order, independent of component attachment
   * order. Start from the smallest requested store, not the entire world.
   * An empty query retains the all-live-entities behavior.
   */
  query(...keys: {id: symbol}[]): Entity[] {
    if (!keys.length) return [...this.alive];
    const stores: Map<Entity, unknown>[] = [];
    for (const key of keys) {
      const store = this.stores.get(key.id);
      if (!store) return [];
      stores.push(store);
    }
    let smallest = stores[0]!;
    for (const store of stores) if (store.size < smallest.size) smallest = store;
    const result: Entity[] = [];
    for (const id of smallest.keys()) {
      if (stores.every(store => store === smallest || store.has(id))) result.push(id);
    }
    return result.sort((a,b) => a-b);
  }
}
export class Component<T> { readonly id = Symbol(); declare readonly type: T; }
