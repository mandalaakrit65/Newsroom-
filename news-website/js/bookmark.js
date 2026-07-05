// bookmark.js - Persistent Bookmark Storage Manager

const BOOKMARKS_KEY = "news_magazine_bookmarks";

// Get all bookmarked articles
export function getBookmarks() {
  try {
    const data = localStorage.getItem(BOOKMARKS_KEY);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    console.error("[Bookmarks] Failed to load bookmarks:", e);
    return [];
  }
}

// Check if an article is already bookmarked
export function isBookmarked(url) {
  if (!url) return false;
  const bookmarks = getBookmarks();
  return bookmarks.some(b => b.url === url);
}

// Add a bookmark
export function addBookmark(article) {
  if (!article || !article.url) return false;
  
  const bookmarks = getBookmarks();
  if (isBookmarked(article.url)) return true; // Already bookmarked
  
  // Add metadata for saved date
  const bookmarkedArticle = {
    ...article,
    bookmarkedAt: new Date().toISOString()
  };

  bookmarks.unshift(bookmarkedArticle);
  localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarks));
  
  // Dispatch custom event to notify other scripts
  window.dispatchEvent(new CustomEvent("bookmarksUpdated", { detail: { count: bookmarks.length } }));
  return true;
}

// Remove a bookmark
export function removeBookmark(url) {
  if (!url) return false;
  
  const bookmarks = getBookmarks();
  const filtered = bookmarks.filter(b => b.url !== url);
  localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(filtered));
  
  // Dispatch custom event
  window.dispatchEvent(new CustomEvent("bookmarksUpdated", { detail: { count: filtered.length } }));
  return true;
}

// Toggle bookmark state
export function toggleBookmark(article) {
  if (!article || !article.url) return false;
  
  if (isBookmarked(article.url)) {
    removeBookmark(article.url);
    return false; // Removed
  } else {
    addBookmark(article);
    return true; // Added
  }
}

// Clear all bookmarks
export function clearAllBookmarks() {
  localStorage.setItem(BOOKMARKS_KEY, JSON.stringify([]));
  window.dispatchEvent(new CustomEvent("bookmarksUpdated", { detail: { count: 0 } }));
}

// Update DOM elements representing bookmark status (e.g. headers or count badges)
export function updateBookmarkBadges() {
  const badges = document.querySelectorAll(".bookmark-count-badge");
  const count = getBookmarks().length;
  
  badges.forEach(badge => {
    badge.textContent = count;
    if (count === 0) {
      badge.classList.add("hidden");
    } else {
      badge.classList.remove("hidden");
    }
  });
}

// Initialize badges on page load
document.addEventListener("DOMContentLoaded", () => {
  updateBookmarkBadges();
  window.addEventListener("bookmarksUpdated", updateBookmarkBadges);
});
