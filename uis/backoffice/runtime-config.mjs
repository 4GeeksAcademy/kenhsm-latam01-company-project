let configPromise;

export function loadPublicConfig() {
  if (!configPromise) {
    configPromise = fetch(new URL("./.env.local", import.meta.url), { cache: "no-store" })
      .then(async (response) => {
        console.log("📄 .env.local response status:", response.status);
        if (!response.ok) {
          console.warn("⚠️ .env.local not found or not accessible");
          return getDefaultConfig();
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
        
        // Fix for Codespaces: use proxy or relative paths
        return fixApiUrlsForEnvironment(values);
      })
      .catch((error) => {
        console.error("❌ Error loading .env.local:", error);
        return getDefaultConfig();
      });
  }
  return configPromise;
}

function getDefaultConfig() {
  console.log("🔧 Using default configuration");
  const defaults = {
    NEXT_PUBLIC_ADMIN_API_ENDPOINT: "http://localhost:8000",
    NEXT_PUBLIC_TELEMETRY_ENDPOINT: "http://localhost:8000/telemetry/events"
  };
  return fixApiUrlsForEnvironment(defaults);
}

function fixApiUrlsForEnvironment(config) {
  const currentUrl = window.location.href;
  console.log("🌐 Current URL:", currentUrl);
  
  // Check if running in GitHub Codespaces
  const isCodespaces = currentUrl.includes(".app.github.dev");
  
  if (isCodespaces) {
    console.log("🚀 Detected GitHub Codespaces environment");
    
    // Extract the codespace name and current port
    const urlMatch = currentUrl.match(/https:\/\/([\w-]+)-(\d+)\.app\.github\.dev/);
    if (urlMatch) {
      const [, codespacePrefix] = urlMatch;
      
      // For Codespaces, we need to use a proxy endpoint on the backoffice server
      // since Codespaces doesn't properly forward all ports publicly
      console.log("📡 Using /api/ proxy on backoffice for all API calls");
      
      for (const key in config) {
        if (config[key] && typeof config[key] === 'string') {
          if (key === "NEXT_PUBLIC_ADMIN_API_ENDPOINT") {
            // Use backoffice as proxy - the endpoint should be just the base path without "/api"
            config[key] = "";
            console.log(`  🔗 ${key} → (using proxy at /) (via proxy)`);
          } else if (key === "NEXT_PUBLIC_TELEMETRY_ENDPOINT") {
            // Use backoffice as proxy
            config[key] = "/api/telemetry/events";
            console.log(`  🔗 ${key} → ${config[key]} (via proxy)`);
          }
        }
      }
    }
  } else {
    console.log("💻 Running locally - using localhost URLs");
  }
  
  console.log("✅ Config loaded:", config);
  return config;
}