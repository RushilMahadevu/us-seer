import { useEffect, useState } from "react";

type Entry = { request: Promise<unknown>; data?: unknown };
const responses = new Map<string, Entry>();

export function get<T>(url: string): Promise<T> {
  let entry = responses.get(url);
  if (!entry) {
    const request = fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error("Failed to load " + url);
        return response.json();
      })
      .then((data) => {
        const current = responses.get(url);
        if (current?.request === request) current.data = data;
        return data;
      })
      .catch((error) => {
        if (responses.get(url)?.request === request) responses.delete(url);
        throw error;
      });
    entry = { request };
    responses.set(url, entry);
    if (responses.size > 40) responses.delete(responses.keys().next().value!);
  }
  return entry.request as Promise<T>;
}

export function useData<T>(url?: string) {
  // Returning to a view should paint already loaded datasets on its first frame.
  const [state, set] = useState<{ url?: string; data?: T; error?: string }>(
    () => ({
      url,
      data: url ? (responses.get(url)?.data as T | undefined) : undefined,
    }),
  );
  useEffect(() => {
    if (!url) return;
    let active = true;
    get<T>(url).then(
      (data) => {
        if (active)
          set((old) =>
            old.url === url && old.data === data ? old : { url, data },
          );
      },
      () => {
        if (active) set({ url, error: "Unable to load " + url });
      },
    );
    return () => {
      active = false;
    };
  }, [url]);
  return state.url === url ? state : {};
}
