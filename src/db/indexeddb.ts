const DB_NAME = 'nba-redraft-sim';
const STORE_NAME = 'json-cache';
const DB_VERSION = 1;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB open failed'));
  });
}

export async function putJson(path: string, data: unknown): Promise<void> {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(data, path);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB put failed'));
    });
  } finally {
    db.close();
  }
}

export async function getJson<T = unknown>(path: string): Promise<T> {
  const db = await openDb();
  let cached: T | undefined;
  try {
    cached = await new Promise<T | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const request = tx.objectStore(STORE_NAME).get(path);
      request.onsuccess = () => resolve(request.result as T | undefined);
      request.onerror = () => reject(request.error ?? new Error('IndexedDB get failed'));
    });
  } finally {
    db.close();
  }

  if (cached !== undefined && cached !== null) return cached;

  const url = new URL(`data/${path}`, document.baseURI).toString();
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Failed to fetch ${path}: ${response.status}`);
  const data = (await response.json()) as T;
  await putJson(path, data);
  return data;
}
