const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:5000";

/** Resolve a backend-relative asset path against the API base URL. */
export const assetUrl = (path?: string | null): string | undefined => {
  if (!path) {
    return undefined;
  }

  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }

  return `${API_URL}${path.startsWith("/") ? "" : "/"}${path}`;
};
