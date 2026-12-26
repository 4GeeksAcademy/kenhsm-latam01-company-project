let configPromise;

export function loadPublicConfig() {
  if (!configPromise) {
    configPromise = fetch(new URL("./.env.local", import.meta.url), { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) return {};
        const values = {};
        const contents = await response.text();
        for (const line of contents.split(/\r?\n/)) {
          const match = line.match(/^\s*(NEXT_PUBLIC_[A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
          if (match) {
            let value = match[2].replace(/^(['"])(.*)\1$/, "$2");
            // Convert 127.0.0.1 to localhost for browser compatibility
            value = value.replace(/127\.0\.0\.1/g, "localhost");
            
            // Fix ADMIN_API_ENDPOINT to use port 8000 instead of 8001
            if (match[1] === "NEXT_PUBLIC_ADMIN_API_ENDPOINT" && value.includes(":8001")) {
              value = value.replace(":8001", ":8000");
            }
            
            values[match[1]] = value;
          }
        }
        return values;
      })
      .catch(() => ({}));
  }
  return configPromise;
}