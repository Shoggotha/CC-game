// The scrapbook: colored pages saved on the iPad in IndexedDB, in the order
// they were saved. If the browser offers no storage, pages are kept for as
// long as the game stays open.

const DB = 'cece-game';
const STORE = 'scrapbook';
const memory = [];
let dbPromise = null;

function openDb() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB, 1);
        req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }
  return dbPromise;
}

/** Save one page image (a data URL) with the page it was colored on. */
export async function savePage(url, page) {
  const entry = { url, page, savedAt: Date.now() };
  const db = await openDb();
  if (!db) {
    memory.push(entry);
    return;
  }
  await new Promise((resolve) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).add(entry);
    tx.oncomplete = resolve;
    tx.onerror = () => {
      memory.push(entry);
      resolve();
    };
  });
}

/** Every saved page, oldest first. */
export async function listPages() {
  const db = await openDb();
  if (!db) return memory.slice();
  return new Promise((resolve) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).getAll();
    req.onsuccess = () => resolve([...req.result, ...memory]);
    req.onerror = () => resolve(memory.slice());
  });
}
