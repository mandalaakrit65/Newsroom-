// News Website Configuration
// Replace the API_KEY value with your real NewsAPI.org API key.
// The Express server will read this key automatically to perform secure, CORS-free requests.
const API_KEY = "a96f0f5c8ecb461e9c053e028a4a0ec4";

// Export for ES Module usage (safely fallbacks on client)
if (typeof module !== "undefined" && module.exports) {
  module.exports = { API_KEY };
}
