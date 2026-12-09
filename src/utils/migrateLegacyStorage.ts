/** Keep settings from installations that share Nocturne's desktop profile. */
export function migrateLegacyStorage() {
  try {
    const storage = window.localStorage;
    const migratedKey = "nocturne.storageMigrated";
    if (storage.getItem(migratedKey) !== null) {
      return;
    }

    const legacyPrefix = /^codexmonitor\./i;
    const legacyKeys = Array.from({ length: storage.length }, (_, index) =>
      storage.key(index),
    );
    for (const key of legacyKeys) {
      if (!key || !legacyPrefix.test(key)) {
        continue;
      }
      const newKey = key.replace(legacyPrefix, "nocturne.");
      const value = storage.getItem(key);
      if (value !== null && storage.getItem(newKey) === null) {
        storage.setItem(newKey, value);
      }
    }
    storage.setItem(migratedKey, "1");
  } catch {
    // Web storage can be unavailable or full. Retry next time.
  }
}
