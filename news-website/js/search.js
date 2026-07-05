// search.js - Advanced Search Center Controller

import { searchEverything, setActiveArticle, navigateToArticle } from "/news-website/js/api.js";
import { formatLongDate, getSkeletonCardHTML, handleImageError, estimateReadingTime } from "/news-website/js/utils.js";
import { toggleBookmark, isBookmarked } from "/news-website/js/bookmark.js";

const RECENT_SEARCHES_KEY = "news_magazine_recent_searches";

document.addEventListener("DOMContentLoaded", () => {
  const searchInput = document.getElementById("search-input");
  const searchClearBtn = document.getElementById("search-clear-btn");
  const searchSubmitBtn = document.getElementById("search-submit-btn");
  
  const filterCountry = document.getElementById("filter-country");
  const filterLanguage = document.getElementById("filter-language");
  const filterDate = document.getElementById("filter-date");
  const filterSort = document.getElementById("filter-sort");
  const resetFiltersBtn = document.getElementById("reset-filters-btn");
  
  const recentChipsContainer = document.getElementById("recent-search-chips");
  const resultsCountLabel = document.getElementById("results-count-label");
  const searchResultsGrid = document.getElementById("search-results-grid");
  const resultsSourceIndicator = document.getElementById("results-source-indicator");

  let activePage = 1;

  // Manage Recent Searches list
  const getRecentSearches = () => {
    try {
      const data = localStorage.getItem(RECENT_SEARCHES_KEY);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      return [];
    }
  };

  const saveRecentSearch = (query) => {
    if (!query || !query.trim()) return;
    let list = getRecentSearches();
    list = list.filter(item => item.toLowerCase() !== query.toLowerCase());
    list.unshift(query.trim());
    list = list.slice(0, 6); // Keep last 6 searches
    localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(list));
    renderRecentSearchChips();
  };

  const renderRecentSearchChips = () => {
    if (!recentChipsContainer) return;
    const list = getRecentSearches();
    if (list.length === 0) {
      recentChipsContainer.innerHTML = `<span class="text-xs text-neutral-400 dark:text-zinc-500 italic">No recent searches</span>`;
      return;
    }
    recentChipsContainer.innerHTML = list
      .map(query => `
        <button class="bg-neutral-100 hover:bg-neutral-200 dark:bg-zinc-800 text-neutral-700 dark:text-zinc-300 text-xs px-2.5 py-1 rounded-full transition border border-neutral-200/50 dark:border-zinc-700/50" data-query="${query}">
          ${query}
        </button>
      `)
      .join("");

    // Attach listeners to chips
    recentChipsContainer.querySelectorAll("button").forEach(btn => {
      btn.addEventListener("click", () => {
        const query = btn.getAttribute("data-query");
        if (searchInput) {
          searchInput.value = query;
          toggleClearBtn();
          performSearch();
        }
      });
    });
  };

  // Helper to trigger clear button state
  const toggleClearBtn = () => {
    if (!searchClearBtn || !searchInput) return;
    if (searchInput.value.trim().length > 0) {
      searchClearBtn.classList.remove("hidden");
    } else {
      searchClearBtn.classList.add("hidden");
    }
  };

  if (searchInput) {
    searchInput.addEventListener("input", toggleClearBtn);
    searchInput.addEventListener("keypress", (e) => {
      if (e.key === "Enter") performSearch();
    });
  }

  if (searchClearBtn) {
    searchClearBtn.addEventListener("click", () => {
      searchInput.value = "";
      toggleClearBtn();
      searchInput.focus();
    });
  }

  if (searchSubmitBtn) {
    searchSubmitBtn.addEventListener("click", () => performSearch());
  }

  if (resetFiltersBtn) {
    resetFiltersBtn.addEventListener("click", () => {
      if (filterCountry) filterCountry.value = "us";
      if (filterLanguage) filterLanguage.value = "en";
      if (filterDate) filterDate.value = "all";
      if (filterSort) filterSort.value = "publishedAt";
      if (searchInput) {
        searchInput.value = "";
        toggleClearBtn();
      }
      performSearch();
    });
  }

  // Highlights matched query keywords within a text block
  const highlightKeywords = (text, query) => {
    if (!query || !query.trim() || !text) return text;
    const words = query.trim().split(/\s+/).filter(w => w.length > 2);
    if (words.length === 0) return text;

    let highlighted = text;
    words.forEach(word => {
      const regex = new RegExp(`(${word})`, "gi");
      highlighted = highlighted.replace(regex, `<mark class="bg-primary/25 text-neutral-900 rounded px-0.5">$1</mark>`);
    });
    return highlighted;
  };

  // Perform search fetch query
  const performSearch = async () => {
    const query = searchInput ? searchInput.value.trim() : "";
    if (!query) {
      searchResultsGrid.innerHTML = `
        <div class="col-span-full flex flex-col items-center justify-center py-20 text-center select-none animate-fade-in">
          <div class="p-4 bg-neutral-100 dark:bg-zinc-900 rounded-full text-neutral-400 mb-4">
            <i data-lucide="search" class="w-8 h-8"></i>
          </div>
          <p class="font-serif text-lg font-bold text-neutral-800 dark:text-zinc-200">Start exploring headlines</p>
          <p class="font-sans text-xs text-neutral-500 dark:text-zinc-400 max-w-sm mt-1">Type keywords in the bar above and filter with advanced params to query the news index.</p>
        </div>
      `;
      if (resultsCountLabel) resultsCountLabel.textContent = "Search Results (0)";
      if (resultsSourceIndicator) resultsSourceIndicator.innerHTML = "";
      if (window.lucide) window.lucide.createIcons();
      return;
    }

    saveRecentSearch(query);

    // Show skeletons
    searchResultsGrid.innerHTML = Array(6)
      .fill(getSkeletonCardHTML())
      .join("");

    if (resultsCountLabel) resultsCountLabel.textContent = `Searching for "${query}"...`;

    // Process parameters
    const params = {
      q: query,
      sortBy: filterSort ? filterSort.value : "publishedAt",
      language: filterLanguage ? filterLanguage.value : "en",
      page: activePage,
      pageSize: 15
    };

    // Date calculations to pass as NewsAPI parameters if possible
    if (filterDate && filterDate.value !== "all") {
      const now = new Date();
      if (filterDate.value === "24h") {
        now.setDate(now.getDate() - 1);
      } else if (filterDate.value === "week") {
        now.setDate(now.getDate() - 7);
      } else if (filterDate.value === "month") {
        now.setMonth(now.getMonth() - 1);
      }
      params.from = now.toISOString().split("T")[0];
    }

    const response = await searchEverything(params);

    if (response && response.status === "ok") {
      const articles = response.articles || [];
      const totalResults = articles.length;

      if (resultsCountLabel) {
        resultsCountLabel.textContent = `Search Results (${totalResults})`;
      }

      // Display live vs mock fallback indicator
      if (resultsSourceIndicator) {
        const isMock = response.source === "mock";
        resultsSourceIndicator.innerHTML = isMock
          ? `<span class="bg-amber-100 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 font-bold text-[9px] px-2 py-1 rounded border border-amber-200 dark:border-amber-950/40 uppercase tracking-wider">Mock Fallback Database</span>`
          : `<span class="bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 font-bold text-[9px] px-2 py-1 rounded border border-emerald-200 dark:border-emerald-950/40 uppercase tracking-wider">Live Feed Connected</span>`;
      }

      if (totalResults === 0) {
        searchResultsGrid.innerHTML = `
          <div class="col-span-full flex flex-col items-center justify-center py-20 text-center select-none animate-fade-in">
            <div class="p-4 bg-neutral-100 dark:bg-zinc-900 rounded-full text-neutral-400 mb-4">
              <i data-lucide="frown" class="w-8 h-8"></i>
            </div>
            <p class="font-serif text-lg font-bold text-neutral-800 dark:text-zinc-200">No matches found</p>
            <p class="font-sans text-xs text-neutral-500 dark:text-zinc-400 max-w-sm mt-1">We couldn't locate articles containing your exact phrase "${query}". Try adjusting filters or expanding terms.</p>
          </div>
        `;
        if (window.lucide) window.lucide.createIcons();
        return;
      }

      searchResultsGrid.innerHTML = "";

      articles.forEach((art, index) => {
        const card = document.createElement("article");
        card.className = "bg-white dark:bg-zinc-900 border border-neutral-100 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition duration-300 flex flex-col justify-between cursor-pointer card-animation-delay";
        card.style.animationDelay = `${index * 50}ms`;

        const isSaved = isBookmarked(art.url);
        const bookmarkClass = isSaved ? "text-primary fill-primary" : "text-neutral-400 hover:text-neutral-600 dark:hover:text-zinc-200";
        const cat = art.category || "General";
        const fallbackId = `search-img-${Math.random().toString(36).substr(2, 9)}`;

        const highlightedTitle = highlightKeywords(art.title, query);
        const highlightedDesc = highlightKeywords(art.description || "", query);

        card.innerHTML = `
          <div>
            <div class="aspect-[16/10] overflow-hidden bg-neutral-100 relative group">
              <img id="${fallbackId}" src="${art.urlToImage || ''}" alt="${art.title}" class="w-full h-full object-cover group-hover:scale-105 transition duration-500">
              <span class="absolute top-3 left-3 bg-white/90 dark:bg-zinc-950/90 text-neutral-800 dark:text-zinc-100 font-sans text-[8px] font-bold tracking-widest uppercase px-2 py-1 rounded backdrop-blur-sm border border-neutral-200/50 dark:border-zinc-800/50">${cat}</span>
              <button class="bookmark-trigger absolute top-3 right-3 p-1.5 bg-white/90 dark:bg-zinc-950/90 rounded-full border border-neutral-200/50 dark:border-zinc-800/50 backdrop-blur-sm shadow-sm transition hover:scale-110 active:scale-95" aria-label="Toggle Bookmark">
                <i data-lucide="bookmark" class="w-4 h-4 ${bookmarkClass}"></i>
              </button>
            </div>
            <div class="p-5 space-y-2">
              <div class="flex items-center space-x-2 text-[10px] text-neutral-400 font-sans">
                <span class="font-medium">${art.source?.name || "Global Newsdesk"}</span>
                <span>•</span>
                <span>${estimateReadingTime(art.content || art.description)}</span>
              </div>
              <h3 class="font-serif text-base font-bold text-neutral-900 dark:text-white line-clamp-2 leading-snug">${highlightedTitle}</h3>
              <p class="font-sans text-xs text-neutral-500 dark:text-zinc-400 line-clamp-3 leading-relaxed">${highlightedDesc}</p>
            </div>
          </div>
          <div class="px-5 pb-5 pt-3 border-t border-neutral-50 dark:border-zinc-800/40 flex items-center justify-between text-[11px] text-neutral-400">
            <span>By ${art.author || "Staff Writer"}</span>
            <span class="font-mono text-[10px]">${formatLongDate(art.publishedAt)}</span>
          </div>
        `;

        // Attach image fallback
        const img = card.querySelector(`#${fallbackId}`);
        if (!art.urlToImage) {
          handleImageError(img, cat);
        } else {
          img.addEventListener("error", () => {
            handleImageError(img, cat);
          });
        }

        // Bookmark Trigger listener
        const bookmarkBtn = card.querySelector(".bookmark-trigger");
        bookmarkBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          const saved = toggleBookmark(art);
          const icon = bookmarkBtn.querySelector("i");
          if (saved) {
            icon.className = "w-4 h-4 text-primary fill-primary";
          } else {
            icon.className = "w-4 h-4 text-neutral-400 hover:text-neutral-600 dark:hover:text-zinc-200";
          }
          if (window.lucide) window.lucide.createIcons();
        });

        // Navigate to article listener
        card.addEventListener("click", () => {
          navigateToArticle(art);
        });

        searchResultsGrid.appendChild(card);
      });

    } else {
      searchResultsGrid.innerHTML = `
        <div class="col-span-full flex flex-col items-center justify-center py-20 text-center select-none animate-fade-in">
          <div class="p-4 bg-red-50 dark:bg-red-950/20 rounded-full text-red-500 mb-4 border border-red-100 dark:border-red-950/30">
            <i data-lucide="alert-triangle" class="w-8 h-8"></i>
          </div>
          <p class="font-serif text-lg font-bold text-neutral-800 dark:text-zinc-200">Synchronization failure</p>
          <p class="font-sans text-xs text-neutral-500 dark:text-zinc-400 max-w-sm mt-1">We experienced difficulties processing this search request. Please verify server integrity or try again.</p>
        </div>
      `;
    }

    if (window.lucide) {
      window.lucide.createIcons();
    }
  };

  // Initial runs
  renderRecentSearchChips();
  performSearch();
});
