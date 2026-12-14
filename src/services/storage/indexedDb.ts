import type { StoredFileRef } from '../../types/lms';
import { createId } from '../../utils/formatters';
import { supabase, SUPABASE_STORAGE_BUCKET } from '../supabaseClient';

const DB_NAME = 'lms_pkbm_ybti_files_db';
const DB_VERSION = 1;
const STORE_NAME = 'files';

interface IndexedDbRecord {
  id: string;
  blob: Blob;
  name: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
}

const objectUrlCache = new Map<string, string>();

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function sanitizeStorageName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80) || 'file';
}

export async function saveFileToIndexedDb(file: File): Promise<StoredFileRef> {
  const id = createId('file');
  const uploadedAt = new Date().toISOString();
  const mimeType = file.type || 'application/octet-stream';

  // Primary: upload to Supabase Storage so files are accessible from all devices
  try {
    const objectPath = `uploads/${id}_${sanitizeStorageName(file.name)}`;
    const { error } = await supabase.storage
      .from(SUPABASE_STORAGE_BUCKET)
      .upload(objectPath, file, {
        contentType: mimeType,
        upsert: true,
      });

    if (!error) {
      const { data } = supabase.storage
        .from(SUPABASE_STORAGE_BUCKET)
        .getPublicUrl(objectPath);

      if (data?.publicUrl) {
        return {
          id,
          name: file.name,
          mimeType,
          size: file.size,
          uploadedAt,
          source: 'url',
          url: data.publicUrl,
        };
      }
    }
  } catch (err) {
    console.warn('Upload ke Supabase Storage gagal, fallback ke IndexedDB lokal:', err);
  }

  // Fallback: local IndexedDB
  const record: IndexedDbRecord = {
    id,
    blob: file,
    name: file.name,
    mimeType,
    size: file.size,
    uploadedAt,
  };

  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();

  const objectUrl = URL.createObjectURL(file);
  objectUrlCache.set(id, objectUrl);

  return {
    id,
    name: file.name,
    mimeType: record.mimeType,
    size: file.size,
    uploadedAt,
    source: 'indexeddb',
  };
}

export async function getFileBlobFromIndexedDb(id: string): Promise<Blob | null> {
  const db = await openDb();
  const record = await new Promise<IndexedDbRecord | undefined>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(id);
    req.onsuccess = () => resolve(req.result as IndexedDbRecord | undefined);
    req.onerror = () => reject(req.error);
  });
  db.close();
  return record?.blob ?? null;
}

export async function deleteFileFromIndexedDb(id: string): Promise<void> {
  const cached = objectUrlCache.get(id);
  if (cached) {
    URL.revokeObjectURL(cached);
    objectUrlCache.delete(id);
  }
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function resolveFileUrl(ref?: StoredFileRef | null): Promise<string | null> {
  if (!ref) return null;
  if (ref.source === 'url') {
    return ref.url || null;
  }
  const cached = objectUrlCache.get(ref.id);
  if (cached) return cached;
  try {
    const blob = await getFileBlobFromIndexedDb(ref.id);
    if (!blob) return null;
    const url = URL.createObjectURL(blob);
    objectUrlCache.set(ref.id, url);
    return url;
  } catch {
    return null;
  }
}

export async function fetchFileBytes(ref: StoredFileRef): Promise<Uint8Array | null> {
  if (ref.source === 'indexeddb') {
    const blob = await getFileBlobFromIndexedDb(ref.id);
    if (!blob) return null;
    const buf = await blob.arrayBuffer();
    return new Uint8Array(buf);
  }
  if (ref.url) {
    const res = await fetch(ref.url);
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    return new Uint8Array(buf);
  }
  return null;
}
