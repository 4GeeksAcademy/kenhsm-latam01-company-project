/**
 * Proxy API module for Codespaces compatibility
 * 
 * This module provides proxy endpoints that forward requests from the backoffice
 * to the actual API services. This is necessary in Codespaces where port forwarding
 * is unreliable for cross-origin requests.
 */

const API_BASE = "http://localhost:8000";

/**
 * Proxy GET request to suppliers API
 */
export async function getSuppliers() {
  console.log("📡 Proxying request to /suppliers");
  
  try {
    const response = await fetch(`${API_BASE}/suppliers`, {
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
  console.log("📡 Proxying POST to /suppliers");
  
  try {
    const response = await fetch(`${API_BASE}/suppliers`, {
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
 * Proxy PUT request to update supplier
 */
export async function updateSupplier(id, supplierData) {
  console.log(`📡 Proxying PUT to /suppliers/${id}`);
  
  try {
    const response = await fetch(`${API_BASE}/suppliers/${id}`, {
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
 * Proxy DELETE request to remove supplier
 */
export async function deleteSupplier(id) {
  console.log(`📡 Proxying DELETE to /suppliers/${id}`);
  
  try {
    const response = await fetch(`${API_BASE}/suppliers/${id}`, {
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
  console.log("📡 Proxying telemetry event");
  
  try {
    const response = await fetch(`${API_BASE}/telemetry/events`, {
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
