export const STORED_CHAT_ART_IMAGE = "indexeddb:custom-png";

async function openImageStore() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("nocturne-chat-art", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("images");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveChatArtImage(image: Blob) {
  const database = await openImageStore();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction("images", "readwrite");
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error);
      transaction.objectStore("images").put(image, STORED_CHAT_ART_IMAGE);
    });
    window.dispatchEvent(new Event(STORED_CHAT_ART_IMAGE));
  } finally {
    database.close();
  }
}

export async function readChatArtImage() {
  const database = await openImageStore();
  try {
    return await new Promise<Blob | undefined>((resolve, reject) => {
      const request = database.transaction("images").objectStore("images").get(STORED_CHAT_ART_IMAGE);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally {
    database.close();
  }
}
