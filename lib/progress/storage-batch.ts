export function writeStorageBatch(changes: ReadonlyMap<string, string | null>): void {
  const storage = window.localStorage;
  const previous = new Map<string, string | null>();
  const written: string[] = [];
  const write = (key: string, value: string | null) => {
    if (value === null) storage.removeItem(key);
    else storage.setItem(key, value);
  };
  try {
    for (const [key, value] of changes) {
      const current = storage.getItem(key);
      if (current === value) continue;
      previous.set(key, current);
      write(key, value);
      written.push(key);
    }
  } catch (error) {
    try {
      for (const key of written.reverse()) write(key, previous.get(key)!);
    } catch {
      throw new Error("Browser storage rejected both the write and its rollback.", { cause: error });
    }
    throw error;
  }
}
