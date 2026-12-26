let configPromise;

export function loadPublicConfig() {
  if (!configPromise) {
    configPromise = fetch(new URL("./.env.local", import.meta.url), { cache: "no-store" })
      .then(async (response) => {
        console.log("📄 .env.local response status:", response.status);
        if (!response.ok) {
          console.warn("⚠️ .env.local not found or not accessible");
          return {};
        }
        const values = {};
        const contents = await response.text();
        console.log("📄 .env.local contents:", contents);
        
        for (const line of contents.split(/\r?\n/)) {
          const match = line.match(/^\s*(NEXT_PUBLIC_[A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
          if (match) {
            let value = match[2].replace(/^(['"])(.*)\1$/, "$2");
            console.log(`  Original ${match[1]} = ${value}`);
            
            // Convert 127.0.0.1 to localhost for browser compatibility
            value = value.replace(/127\.0\.0\.1/g, "localhost");
            
            // Fix ADMIN_API_ENDPOINT to use port 8000 instead of 8001
            if (match[1] === "NEXT_PUBLIC_ADMIN_API_ENDPOINT" && value.includes(":8001")) {
              console.log(`  ⚠️ Fixing port 8001 → 8000`);
              value = value.replace(":8001", ":8000");
            }
            
            console.log(`  → Final ${match[1]} = ${value}`);
            values[match[1]] = value;
          }
        }
        console.log("✅ Config loaded:", values);
        return values;
      })
      .catch((error) => {
        console.error("❌ Error loading .env.local:", error);
        return {};
      });
  }
  return configPromise;
}