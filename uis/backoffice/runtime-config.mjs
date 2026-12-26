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
        
        // Fix localhost URLs to use Codespaces public URL if running there
        return fixLocalhostForCodespaces(values);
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
  return fixLocalhostForCodespaces(defaults);
}

function fixLocalhostForCodespaces(config) {
  // Detect if running in GitHub Codespaces
  const currentUrl = window.location.href;
  console.log("🌐 Current URL:", currentUrl);
  
  // Codespaces URLs look like: https://name-port.app.github.dev/
  const codespaceMatch = currentUrl.match(/https:\/\/([\w-]+)-(\d+)\.app\.github\.dev/);
  
  if (codespaceMatch) {
    console.log("🚀 Detected GitHub Codespaces environment");
    const [fullMatch, namePrefix] = codespaceMatch;
    
    // For each localhost URL, replace with Codespaces public URL
    for (const key in config) {
      if (config[key] && typeof config[key] === 'string' && config[key].includes("localhost")) {
        const localUrl = new URL(config[key]);
        const port = localUrl.port || (localUrl.protocol === "https:" ? 443 : 80);
        
        // Build Codespaces public URL
        const codespaceUrl = `https://${namePrefix}-${port}.app.github.dev`;
        console.log(`  🔗 Converting: ${config[key]}`);
        console.log(`     → to: ${codespaceUrl}`);
        
        config[key] = codespaceUrl;
      }
    }
  } else {
    console.log("💻 Running locally (not in Codespaces)");
  }
  
  console.log("✅ Config loaded:", config);
  return config;
}