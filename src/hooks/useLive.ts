// Pembungkus useLiveQuery dengan nilai default (tidak pernah undefined bila default diberikan).
import { useLiveQuery } from 'dexie-react-hooks';

export function useLive<T>(query: () => Promise<T> | T, deps: unknown[], initial: T): T;
export function useLive<T>(query: () => Promise<T> | T, deps?: unknown[]): T | undefined;
export function useLive<T>(query: () => Promise<T> | T, deps: unknown[] = [], initial?: T): T | undefined {
  return useLiveQuery(query, deps, initial as T);
}
