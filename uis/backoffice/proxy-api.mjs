/**
 * Proxy API module for browser-based API calls
 * 
 * This module makes fetch calls to the backoffice /api endpoint,
 * which proxies them to the actual API server. This avoids CORS issues
 * and works in Codespaces where port forwarding is unreliable.
 */

/**
 * Proxy GET request to suppliers API
 */
export async function getSuppliers() {
  console.log("📡 Fetching suppliers via proxy (/api/supply-chain/suppliers)");
  
  try {
    const response = await fetch("/api/supply-chain/suppliers", {
      method: "GET",
      headers: {
        "Accept": "application/json",
        "Content-Type": "application/json"
      }
    });
    
    if (!response.ok) {
      throw new Error(`API error: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json();
    console.log(`✅ Proxied response: ${data.length || '?'} items`);
    return data;
  } catch (error) {
    console.error("❌ Proxy error:", error);
    throw error;
  }
}

/**
 * Proxy POST request to create supplier
 */
export async function createSupplier(supplierData) {
  console.log("📡 Creating supplier via proxy (/api/supply-chain/suppliers)");
  
  try {
    const response = await fetch("/api/supply-chain/suppliers", {
      method: "POST",
      headers: {
        "Accept": "application/json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify(supplierData)
    });
    
    if (!response.ok) {
      throw new Error(`API error: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json();
    console.log("✅ Created supplier:", data.id);
    return data;
  } catch (error) {
    console.error("❌ Proxy error:", error);
    throw error;
  }
}

/**
 * Proxy PUT request to update supplier (full update)
 */
export async function updateSupplier(id, supplierData) {
  console.log(`📡 Updating supplier via proxy (PUT /api/supply-chain/suppliers/${id})`);
  
  try {
    const response = await fetch(`/api/supply-chain/suppliers/${id}`, {
      method: "PUT",
      headers: {
        "Accept": "application/json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify(supplierData)
    });
    
    if (!response.ok) {
      throw new Error(`API error: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json();
    console.log("✅ Updated supplier:", data.id);
    return data;
  } catch (error) {
    console.error("❌ Proxy error:", error);
    throw error;
  }
}

/**
 * Proxy PATCH request to update supplier status
 */
export async function updateSupplierStatus(id, newStatus) {
  console.log(`📡 Updating supplier status via proxy (PATCH /api/supply-chain/suppliers/${id}/status)`);
  
  try {
    const response = await fetch(`/api/supply-chain/suppliers/${id}/status?status_value=${newStatus}`, {
      method: "PATCH",
      headers: {
        "Accept": "application/json",
        "Content-Type": "application/json"
      }
    });
    
    if (!response.ok) {
      throw new Error(`API error: ${response.status} ${response.statusText}`);
    }
    
    const data = await response.json();
    console.log("✅ Updated supplier status:", data.id);
    return data;
  } catch (error) {
    console.error("❌ Proxy error:", error);
    throw error;
  }
}

/**
 * Proxy DELETE request to remove supplier
 */
export async function deleteSupplier(id) {
  console.log(`📡 Deleting supplier via proxy (/api/supply-chain/suppliers/${id})`);
  
  try {
    const response = await fetch(`/api/supply-chain/suppliers/${id}`, {
      method: "DELETE",
      headers: {
        "Accept": "application/json"
      }
    });
    
    if (!response.ok) {
      throw new Error(`API error: ${response.status} ${response.statusText}`);
    }
    
    console.log("✅ Deleted supplier:", id);
  } catch (error) {
    console.error("❌ Proxy error:", error);
    throw error;
  }
}

/**
 * Proxy telemetry event
 */
export async function sendTelemetry(eventData) {
  console.log("📡 Sending telemetry via proxy (/api/telemetry/events)");
  
  try {
    const response = await fetch("/api/telemetry/events", {
      method: "POST",
      headers: {
        "Accept": "application/json",
        "Content-Type": "application/json"
      },
      body: JSON.stringify(eventData)
    });
    
    // Telemetry failures shouldn't block the app
    if (!response.ok) {
      console.warn(`⚠️ Telemetry error: ${response.status}`);
      return null;
    }
    
    console.log("✅ Telemetry sent");
    return response.json();
  } catch (error) {
    console.warn("⚠️ Telemetry proxy error:", error);
    // Don't throw - telemetry is non-critical
    return null;
  }
}
