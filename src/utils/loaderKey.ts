const ids = new WeakMap<object, number>();
let nextId = 0;

export function loaderKey(load: object) {
  if (!ids.has(load)) ids.set(load, ++nextId);
  return ids.get(load)!;
}
