// api.js - NewsAPI Proxy Interface & State Controller

const API_CACHE = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes cache

// Custom fetch with automatic caching
async function fetchNews(params = {}) {
  // Generate cache key
  const cacheKey = JSON.stringify(params);
  const cached = API_CACHE.get(cacheKey);
  
  if (cached && (Date.now() - cached.timestamp < CACHE_TTL_MS)) {
    console.log("[API] Returning cached response for:", params);
    return cached.data;
  }

  // Build query parameters
  const query = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== null && val !== "") {
      query.append(key, String(val));
    }
  }

  const endpointUrl = `/api/news?${query.toString()}`;
  console.log("[API] Fetching:", endpointUrl);

  try {
    const response = await fetch(endpointUrl);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    
    // Cache the successful response
    if (data && data.status === "ok") {
      API_CACHE.set(cacheKey, {
        timestamp: Date.now(),
        data: data
      });
    }
    return data;
  } catch (error) {
    console.error("[API] Fetch failed:", error);
    return {
      status: "error",
      articles: [],
      message: error.message || "Failed to connect to the server."
    };
  }
}

// Get top headlines
export async function getTopHeadlines(options = {}) {
  const { category = "general", country = "us", page = 1, pageSize = 12 } = options;
  return fetchNews({
    endpoint: "top-headlines",
    category,
    country,
    page,
    pageSize
  });
}

// Search everything
export async function searchEverything(options = {}) {
  const { q = "", sortBy = "publishedAt", language = "en", page = 1, pageSize = 12 } = options;
  return fetchNews({
    endpoint: "everything",
    q,
    sortBy,
    language,
    page,
    pageSize
  });
}

// Active article management for multi-page viewing
const ACTIVE_ARTICLE_KEY = "news_magazine_active_article";

export function setActiveArticle(article) {
  try {
    localStorage.setItem(ACTIVE_ARTICLE_KEY, JSON.stringify(article));
  } catch (e) {
    console.error("[API] Failed to store active article:", e);
  }
}

export function getActiveArticle() {
  try {
    const data = localStorage.getItem(ACTIVE_ARTICLE_KEY);
    return data ? JSON.parse(data) : null;
  } catch (e) {
    console.error("[API] Failed to retrieve active article:", e);
    return null;
  }
}

// Fetch article by its URL slug (used for handling deep links)
export async function getArticleBySlug(slug) {
  try {
    const response = await fetch(`/api/article/${slug}`);
    if (response.ok) {
      const data = await response.json();
      if (data && data.status === "ok") {
        return data.article;
      }
    }
  } catch (e) {
    console.error("[API] Failed to fetch article by slug:", e);
  }
  return null;
}

// Helper to sanitize text content (remove characters like [+2342 chars])
export function cleanArticleContent(content) {
  if (!content) return "";
  return content.replace(/\[\+\d+\s+chars\]/g, "").trim();
}

// Helper to slugify article titles
export function slugify(text) {
  if (!text) return "";
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\w\-]+/g, '')
    .replace(/\-\-+/g, '-')
    .replace(/^-+/, '')
    .replace(/-+$/, '');
}

// Shared dynamic navigation helper for clean SEO-friendly URLs
export function navigateToArticle(article) {
  if (!article) return;
  setActiveArticle(article);
  window.location.href = "/news-website/article/" + slugify(article.title);
}
