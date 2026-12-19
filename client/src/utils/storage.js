/**
 * localStorage can throw in private browsing, when storage is full, or when it is blocked.
 * These helpers return null or false instead of throwing, so the form keeps working in memory.
 */
export function readStorage(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function removeStorage(key) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Nothing else to do: the in-memory draft is still cleared by the caller.
  }
}
