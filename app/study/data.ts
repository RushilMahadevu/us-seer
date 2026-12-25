import { useEffect, useState } from "react";

const responses = new Map<string, Promise<unknown>>();
export function get<T>(url: string): Promise<T> {
  if (!responses.has(url)) {
    const result = fetch(url)
      .then((response) => {
        if (!response.ok) throw new Error("Failed to load " + url);
        return response.json();
      })
      .catch((error) => {
        responses.delete(url);
        throw error;
      });
    responses.set(url, result);
    if (responses.size > 40) responses.delete(responses.keys().next().value!);
  }
  return responses.get(url)! as Promise<T>;
}
export function useData<T>(url?: string) {
  const [state, set] = useState<{ url?: string; data?: T; error?: string }>({});
  useEffect(() => {
    if (!url) return;
    let active = true;
    get<T>(url).then(
      (data) => {
        if (active) set({ url, data });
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
