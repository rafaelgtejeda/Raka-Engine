export type Entity = number;
export class World {
  private next = 1;
  private alive = new Set<Entity>();
  private stores = new Map<symbol, Map<Entity, unknown>>();
  create(): Entity { const id = this.next++; this.alive.add(id); return id; }
  destroy(id: Entity): void { this.alive.delete(id); for (const store of this.stores.values()) store.delete(id); }
  set<T>(id: Entity, key: Component<T>, value: T): void {
    if (!this.alive.has(id)) throw new Error("Unknown entity");
    let store = this.stores.get(key.id);
    if (!store) { store = new Map(); this.stores.set(key.id, store); }
    store.set(id, value);
  }
  get<T>(id: Entity, key: Component<T>): T | undefined { return this.stores.get(key.id)?.get(id) as T | undefined; }
  query(...keys: {id: symbol}[]): Entity[] { return [...this.alive].filter(id => keys.every(key => this.stores.get(key.id)?.has(id))); }
}
export class Component<T> { readonly id = Symbol(); declare readonly type: T; }
