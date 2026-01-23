/**
 * Utility functions for Supabase cookie management
 * Handles both production (supabase.co) and local development URLs
 */

/**
 * Extracts project reference from Supabase URL for cookie naming
 * 
 * For production: https://xxx.supabase.co -> returns "xxx"
 * For local dev: http://127.0.0.1:54321 or http://localhost:54321 -> returns "local"
 * 
 * @param supabaseUrl - Supabase project URL
 * @returns Project reference or "local" for local development
 */
export function getSupabaseProjectRef(supabaseUrl: string | undefined): string {
  if (!supabaseUrl) {
    return "local";
  }

  // Try production pattern first: https://xxx.supabase.co
  const productionMatch = supabaseUrl.match(/https?:\/\/([^.]+)\.supabase\.co/);
  if (productionMatch && productionMatch[1]) {
    return productionMatch[1];
  }

  // Check if it's local development (127.0.0.1 or localhost)
  const isLocal = supabaseUrl.includes("127.0.0.1") || 
                  supabaseUrl.includes("localhost") ||
                  supabaseUrl.includes("0.0.0.0");
  
  if (isLocal) {
    return "local";
  }

  // Fallback: try to extract from any URL pattern
  // For custom domains or other patterns
  try {
    const url = new URL(supabaseUrl);
    const hostname = url.hostname;
    
    // If it's an IP address or localhost, use "local"
    if (hostname === "localhost" || hostname === "127.0.0.1" || hostname === "0.0.0.0") {
      return "local";
    }
    
    // Try to extract subdomain or use hostname as fallback
    const parts = hostname.split(".");
    if (parts.length > 1) {
      return parts[0]; // Use first part as project ref
    }
    
    return hostname.replace(/[^a-zA-Z0-9]/g, "-"); // Sanitize hostname
  } catch {
    // If URL parsing fails, use "local" as safe fallback
    return "local";
  }
}

/**
 * Gets the cookie key for Supabase auth token
 * 
 * @param supabaseUrl - Supabase project URL (optional, will read from env if not provided)
 * @returns Cookie key string (e.g., "sb-xxx-auth-token" or "sb-local-auth-token")
 */
export function getSupabaseAuthCookieKey(supabaseUrl?: string): string {
  const url = supabaseUrl || import.meta.env.SUPABASE_URL;
  const projectRef = getSupabaseProjectRef(url);
  return `sb-${projectRef}-auth-token`;
}

/**
 * Gets the cookie key for Supabase auth code verifier
 * 
 * @param supabaseUrl - Supabase project URL (optional, will read from env if not provided)
 * @returns Cookie key string (e.g., "sb-xxx-auth-token-code-verifier" or "sb-local-auth-token-code-verifier")
 */
export function getSupabaseCodeVerifierCookieKey(supabaseUrl?: string): string {
  const url = supabaseUrl || import.meta.env.SUPABASE_URL;
  const projectRef = getSupabaseProjectRef(url);
  return `sb-${projectRef}-auth-token-code-verifier`;
}
