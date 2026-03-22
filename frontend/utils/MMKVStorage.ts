import { createMMKV, type MMKV } from 'react-native-mmkv';

class MMKVStorage {
  private static storage: MMKV = createMMKV();

  // ── Setters ──────────────────────────────────────────────

  static setString(key: string, value: string): void {
    try {
      this.storage.set(key, value);
    } catch (error) {
      console.warn(`[MMKVStorage] setString failed for key "${key}":`, error);
    }
  }

  static setNumber(key: string, value: number): void {
    try {
      this.storage.set(key, value);
    } catch (error) {
      console.warn(`[MMKVStorage] setNumber failed for key "${key}":`, error);
    }
  }

  static setBoolean(key: string, value: boolean): void {
    try {
      this.storage.set(key, value);
    } catch (error) {
      console.warn(`[MMKVStorage] setBoolean failed for key "${key}":`, error);
    }
  }

  static setObject<T>(key: string, value: T): void {
    try {
      this.storage.set(key, JSON.stringify(value));
    } catch (error) {
      console.warn(`[MMKVStorage] setObject failed for key "${key}":`, error);
    }
  }

  // ── Getters ──────────────────────────────────────────────

  static getString(key: string): string | undefined {
    return this.storage.getString(key);
  }

  static getNumber(key: string): number | undefined {
    return this.storage.getNumber(key);
  }

  static getBoolean(key: string): boolean | undefined {
    return this.storage.getBoolean(key);
  }

  static getObject<T>(key: string): T | undefined {
    const json = this.storage.getString(key);
    if (json === undefined) return undefined;
    try {
      return JSON.parse(json) as T;
    } catch {
      return undefined;
    }
  }

  static getBuffer(key: string): ArrayBuffer | undefined {
    return this.storage.getBuffer(key);
  }

  // ── Deletion / Keys ──────────────────────────────────────

  static remove(key: string): boolean {
    return this.storage.remove(key);
  }

  static clearAll(): void {
    this.storage.clearAll();
  }

  static contains(key: string): boolean {
    return this.storage.contains(key);
  }

  static getAllKeys(): string[] {
    return this.storage.getAllKeys();
  }
}

export default MMKVStorage;
