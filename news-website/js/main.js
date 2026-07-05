// main.js - Core Page Orchestrator & State Controller

import { getTopHeadlines, setActiveArticle, navigateToArticle } from "/news-website/js/api.js";
import { formatLongDate, formatRelativeTime, getSkeletonCardHTML, handleImageError, estimateReadingTime, initLiveClock, initWeatherWidget } from "/news-website/js/utils.js";
import { toggleBookmark, isBookmarked } from "/news-website/js/bookmark.js";

document.addEventListener("DOMContentLoaded", () => {
  // Common UI Layout components
  initGlobalComponents();

  // Route to page-specific routines based on DOM targets
  if (document.getElementById("news-feed-grid")) {
    initHomePage();
  } else if (document.getElementById("category-news-grid")) {
    initCategoriesPage();
  } else if (document.getElementById("bookmarks-grid")) {
    initBookmarksPage();
  }
});

/* ==========================================================================
   GLOBAL COMMON UI HANDLING (Theme, Drawer, Badges, Weather, Clock)
   ========================================================================== */
function initGlobalComponents() {
  const menuToggle = document.getElementById("menu-toggle");
  const sideDrawer = document.getElementById("side-drawer");
  const drawerOverlay = document.getElementById("drawer-overlay");
  const drawerClose = document.getElementById("drawer-close");

  // Toggle drawer menu
  const openDrawer = () => {
    if (!sideDrawer || !drawerOverlay) return;
    sideDrawer.classList.add("active");
    drawerOverlay.classList.remove("hidden");
    setTimeout(() => {
      drawerOverlay.classList.add("active");
    }, 10);
  };

  const closeDrawer = () => {
    if (!sideDrawer || !drawerOverlay) return;
    sideDrawer.classList.remove("active");
    drawerOverlay.classList.remove("active");
    setTimeout(() => {
      drawerOverlay.classList.add("hidden");
    }, 300);
  };

  if (menuToggle) menuToggle.addEventListener("click", openDrawer);
  if (drawerClose) drawerClose.addEventListener("click", closeDrawer);
  if (drawerOverlay) drawerOverlay.addEventListener("click", closeDrawer);

  // Initialize clock and weather widget
  initLiveClock("header-clock");
  initWeatherWidget("header-weather");

  if (window.lucide) {
    window.lucide.createIcons();
  }
}


/* ==========================================================================
   HOME PAGE HANDLER (index.html)
   ========================================================================== */
async function initHomePage() {
  console.log("[Main] Initializing Home Page controllers.");
  
  // Initialize top date with real formatted date
  const currentLongDate = document.getElementById("current-long-date");
  if (currentLongDate) {
    currentLongDate.textContent = formatLongDate(new Date().toISOString());
  }
  
  const breakingTicker = document.getElementById("breaking-ticker");
  const heroArticleContainer = document.getElementById("hero-article-container");
  const trendingList = document.getElementById("trending-list");
  const editorsChoiceGrid = document.getElementById("editors-choice-grid");
  const newsFeedGrid = document.getElementById("news-feed-grid");
  const feedLoader = document.getElementById("feed-loader");
  const feedEndLabel = document.getElementById("feed-end");
  const homeStatusIndicator = document.getElementById("home-status-indicator");

  let feedPage = 1;
  let feedLoading = false;
  let feedEnded = false;
  let currentCategory = "all";

  // Category chip clicks
  const categoryChips = document.querySelectorAll(".category-chip");
  categoryChips.forEach(chip => {
    chip.addEventListener("click", async () => {
      const cat = chip.getAttribute("data-category");
      
      // Synchronize active classes on both mobile and desktop pills
      categoryChips.forEach(c => {
        if (c.getAttribute("data-category") === cat) {
          c.classList.add("active");
        } else {
          c.classList.remove("active");
        }
      });
      
      currentCategory = cat;
      feedPage = 1;
      feedEnded = false;
      if (feedEndLabel) feedEndLabel.classList.add("hidden");
      if (feedLoader) feedLoader.classList.remove("hidden");

      // Reload both editorial layout and news stream concurrently
      await Promise.all([
        loadHomeLayouts(cat),
        loadNewsFeed(true)
      ]);
    });
  });

  // Step 1: Load Breaking News Ticker (10 headlines)
  const loadTicker = async () => {
    if (!breakingTicker) return;
    const response = await getTopHeadlines({ pageSize: 8 });
    if (response && response.status === "ok") {
      const articles = response.articles || [];
      if (articles.length === 0) {
        breakingTicker.innerHTML = `<span class="px-6 font-sans text-xs">Awaiting live global telegraph cables...</span>`;
        return;
      }
      
      const tickerContent = articles
        .map(art => `
          <span class="inline-flex items-center space-x-2 px-6 font-sans text-xs font-bold text-neutral-800 dark:text-zinc-200 cursor-pointer hover:text-primary transition" data-article='${JSON.stringify(art).replace(/'/g, "&apos;")}' style="white-space: nowrap;">
            <span class="w-1.5 h-1.5 rounded-full bg-primary shrink-0"></span>
            <span>${art.title}</span>
          </span>
        `)
        .join("");
      
      // Infinite ticker repetition for seamless animations
      breakingTicker.innerHTML = tickerContent + tickerContent;

      // Attach click handlers to ticker items
      breakingTicker.querySelectorAll("span[data-article]").forEach(span => {
        span.addEventListener("click", () => {
          try {
            const artData = JSON.parse(span.getAttribute("data-article"));
            navigateToArticle(artData);
          } catch (e) {
            console.error(e);
          }
        });
      });
    }
  };

  // Step 2: Load Hero and Sidebar (Trending) & Editor Choice
  const loadHomeLayouts = async (cat = "all") => {
    // Show skeletons first
    if (heroArticleContainer) {
      heroArticleContainer.innerHTML = `
        <div class="bg-white dark:bg-zinc-900 border border-neutral-100 dark:border-zinc-800/60 rounded-[32px] overflow-hidden shadow-sm flex flex-col lg:flex-row min-h-[420px] animate-shimmer">
          <div class="w-full lg:w-3/5 bg-neutral-200 dark:bg-zinc-800 shimmer-bg aspect-[16/10] lg:aspect-auto"></div>
          <div class="w-full lg:w-2/5 p-6 sm:p-10 flex flex-col justify-between space-y-6">
            <div class="space-y-4">
              <div class="w-24 h-4 bg-neutral-200 dark:bg-zinc-800 rounded shimmer-bg"></div>
              <div class="w-full h-8 bg-neutral-200 dark:bg-zinc-800 rounded shimmer-bg"></div>
              <div class="w-5/6 h-8 bg-neutral-200 dark:bg-zinc-800 rounded shimmer-bg"></div>
              <div class="w-full h-4 bg-neutral-200 dark:bg-zinc-800 rounded shimmer-bg mt-6"></div>
              <div class="w-2/3 h-4 bg-neutral-200 dark:bg-zinc-800 rounded shimmer-bg"></div>
            </div>
          </div>
        </div>
      `;
    }
    if (trendingList) {
      trendingList.innerHTML = Array(4)
        .fill(0)
        .map((_, i) => `
          <div class="flex items-start space-x-4 pb-4 border-b border-neutral-100 dark:border-zinc-800/80 animate-shimmer">
            <div class="font-serif text-3xl font-black text-neutral-200 dark:text-zinc-800">0${i+1}</div>
            <div class="space-y-2 flex-grow">
              <div class="w-1/4 h-3 bg-neutral-200 dark:bg-zinc-800 rounded shimmer-bg"></div>
              <div class="w-full h-5 bg-neutral-200 dark:bg-zinc-800 rounded shimmer-bg"></div>
              <div class="w-2/3 h-4 bg-neutral-200 dark:bg-zinc-800 rounded shimmer-bg"></div>
            </div>
          </div>
        `)
        .join("");
    }
    if (editorsChoiceGrid) {
      editorsChoiceGrid.innerHTML = Array(4)
        .fill(getSkeletonCardHTML())
        .join("");
    }

    const response = await getTopHeadlines({
      category: cat === "all" ? "general" : cat,
      pageSize: 12
    });
    
    if (response && response.status === "ok") {
      let articles = response.articles || [];
      if (articles.length === 0) return;

      // If we have fewer than 10 articles (common in mock mode for specific categories),
      // let's pad the list with general articles to keep the layout beautiful and rich.
      if (articles.length < 10) {
        const fallbackResponse = await getTopHeadlines({ category: "general", pageSize: 12 });
        if (fallbackResponse && fallbackResponse.status === "ok") {
          const fallbackArticles = fallbackResponse.articles || [];
          for (const fbArt of fallbackArticles) {
            if (!articles.some(a => a.url === fbArt.url)) {
              articles.push(fbArt);
            }
            if (articles.length >= 12) break;
          }
        }
      }

      // Update backend status badge (Mock/Live)
      if (homeStatusIndicator) {
        const isMock = response.isMock || response.source === "mock";
        homeStatusIndicator.innerHTML = isMock
          ? `<span class="bg-amber-100 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 font-bold text-[9px] px-2 py-1 rounded border border-amber-200 dark:border-amber-950/40 uppercase tracking-wider">Mock Database Connection</span>`
          : `<span class="bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 font-bold text-[9px] px-2 py-1 rounded border border-emerald-200 dark:border-emerald-950/40 uppercase tracking-wider">Live Feed Active</span>`;
      }

      // Render Hero Card
      const hero = articles[0];
      if (hero && heroArticleContainer) {
        const fallbackId = `hero-img-${Math.random().toString(36).substr(2, 9)}`;
        const cat = hero.category || "General";
        const isSaved = isBookmarked(hero.url);
        const bookmarkClass = isSaved ? "text-primary fill-primary" : "text-neutral-400 hover:text-neutral-600 dark:hover:text-zinc-200";

        heroArticleContainer.innerHTML = `
          <div class="relative w-full h-full flex flex-col justify-end p-6 sm:p-8 select-none group cursor-pointer">
            <div class="absolute inset-0 bg-neutral-900 overflow-hidden">
              <img id="${fallbackId}" src="${hero.urlToImage || ''}" alt="${hero.title}" class="w-full h-full object-cover opacity-70 group-hover:scale-105 transition duration-1000">
              <div class="absolute inset-0 bg-gradient-to-t from-neutral-950 via-neutral-900/40 to-transparent"></div>
            </div>
            
            <div class="relative space-y-4 max-w-2xl z-10 animate-fade-in text-white">
              <div class="flex items-center space-x-3">
                <span class="bg-primary text-neutral-950 font-sans text-[9px] font-extrabold tracking-widest uppercase px-2.5 py-1 rounded">${cat.toUpperCase()}</span>
                <span class="font-sans text-[10px] text-zinc-300 font-bold uppercase tracking-wider">${formatRelativeTime(hero.publishedAt)}</span>
              </div>
              <h3 class="font-serif text-2xl sm:text-4xl font-black leading-tight tracking-tight hover:text-primary transition duration-300 line-clamp-3">${hero.title}</h3>
              <p class="font-sans text-xs sm:text-sm text-zinc-300 line-clamp-2 leading-relaxed">${hero.description || ""}</p>
              
              <div class="flex items-center justify-between border-t border-white/10 pt-4 text-xs text-zinc-400">
                <div class="flex items-center space-x-3">
                  <span class="font-bold text-white">By ${hero.author || "Editorial Board"}</span>
                  <span>•</span>
                  <span>${estimateReadingTime(hero.content || hero.description)}</span>
                </div>
                <button class="hero-bookmark p-1.5 bg-white/10 hover:bg-white/20 rounded-full border border-white/20 transition hover:scale-110 active:scale-95" aria-label="Save Hero Article">
                  <i data-lucide="bookmark" class="w-4 h-4 ${bookmarkClass}"></i>
                </button>
              </div>
            </div>
          </div>
        `;

        // Handle image loading error
        const img = heroArticleContainer.querySelector(`#${fallbackId}`);
        if (!hero.urlToImage) {
          handleImageError(img, cat);
        } else {
          img.addEventListener("error", () => {
            handleImageError(img, cat);
          });
        }

        // Bookmark button
        const bmk = heroArticleContainer.querySelector(".hero-bookmark");
        bmk.addEventListener("click", (e) => {
          e.stopPropagation();
          const saved = toggleBookmark(hero);
          const icon = bmk.querySelector("i");
          if (saved) {
            icon.className = "w-4 h-4 text-primary fill-primary";
          } else {
            icon.className = "w-4 h-4 text-neutral-400 hover:text-neutral-600 dark:hover:text-zinc-200";
          }
          if (window.lucide) window.lucide.createIcons();
        });

        // Navigate click
        heroArticleContainer.querySelector(".relative").addEventListener("click", () => {
          navigateToArticle(hero);
        });
      }

      // Render Trending Sidebar (indices 1 to 4)
      if (trendingList) {
        trendingList.innerHTML = "";
        const trending = articles.slice(1, 5);
        trending.forEach((art, index) => {
          const item = document.createElement("div");
          item.className = "flex items-start space-x-4 pb-4 border-b border-neutral-100 dark:border-zinc-800/80 cursor-pointer select-none group";
          item.innerHTML = `
            <div class="font-serif text-3xl font-black text-neutral-300 dark:text-zinc-700 leading-none group-hover:text-primary transition duration-300">0${index + 1}</div>
            <div class="space-y-1">
              <span class="font-sans text-[8px] font-bold tracking-wider text-primary uppercase">${(art.category || "General").toUpperCase()}</span>
              <h4 class="font-serif text-sm font-bold text-neutral-900 dark:text-white line-clamp-2 leading-snug group-hover:underline">${art.title}</h4>
              <div class="flex items-center space-x-2 text-[10px] text-neutral-400 font-sans">
                <span>By ${art.author || "Staff Writer"}</span>
                <span>•</span>
                <span>${formatRelativeTime(art.publishedAt)}</span>
              </div>
            </div>
          `;
          item.addEventListener("click", () => {
            navigateToArticle(art);
          });
          trendingList.appendChild(item);
        });
      }

      // Render Editor's Choice Slider (indices 5 to 8)
      if (editorsChoiceGrid) {
        editorsChoiceGrid.innerHTML = "";
        const choice = articles.slice(5, 9);
        choice.forEach(art => {
          const item = document.createElement("article");
          item.className = "bg-white dark:bg-zinc-900 border border-neutral-100 dark:border-zinc-800/80 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition duration-300 flex flex-col justify-between cursor-pointer";
          
          const cat = art.category || "General";
          const fallbackId = `choice-img-${Math.random().toString(36).substr(2, 9)}`;
          const isSaved = isBookmarked(art.url);
          const bookmarkClass = isSaved ? "text-primary fill-primary" : "text-neutral-400 hover:text-neutral-600 dark:hover:text-zinc-200";

          item.innerHTML = `
            <div>
              <div class="aspect-[16/10] overflow-hidden bg-neutral-100 relative group">
                <img id="${fallbackId}" src="${art.urlToImage || ''}" alt="${art.title}" class="w-full h-full object-cover group-hover:scale-105 transition duration-500">
                <span class="absolute top-3 left-3 bg-white/90 dark:bg-zinc-950/90 text-neutral-800 dark:text-zinc-100 font-sans text-[8px] font-bold tracking-widest uppercase px-2 py-1 rounded backdrop-blur-sm border border-neutral-200/50 dark:border-zinc-800/50">${cat}</span>
                <button class="choice-bookmark absolute top-3 right-3 p-1.5 bg-white/90 dark:bg-zinc-950/90 rounded-full border border-neutral-200/50 dark:border-zinc-800/50 backdrop-blur-sm shadow-sm transition hover:scale-110 active:scale-95" aria-label="Toggle Bookmark">
                  <i data-lucide="bookmark" class="w-4 h-4 ${bookmarkClass}"></i>
                </button>
              </div>
              <div class="p-5 space-y-2">
                <div class="flex items-center space-x-2 text-[10px] text-neutral-400 font-sans">
                  <span class="font-medium">${art.source?.name || "Global Newsdesk"}</span>
                  <span>•</span>
                  <span>${estimateReadingTime(art.content || art.description)}</span>
                </div>
                <h3 class="font-serif text-sm font-bold text-neutral-900 dark:text-white line-clamp-2 leading-snug">${art.title}</h3>
                <p class="font-sans text-xs text-neutral-500 dark:text-zinc-400 line-clamp-2 leading-relaxed">${art.description || ""}</p>
              </div>
            </div>
            <div class="px-5 pb-5 pt-3 border-t border-neutral-50 dark:border-zinc-800/40 flex items-center justify-between text-[11px] text-neutral-400">
              <span>By ${art.author || "Staff Writer"}</span>
              <span class="font-mono text-[10px]">${formatLongDate(art.publishedAt)}</span>
            </div>
          `;

          const img = item.querySelector(`#${fallbackId}`);
          if (!art.urlToImage) {
            handleImageError(img, cat);
          } else {
            img.addEventListener("error", () => {
              handleImageError(img, cat);
            });
          }

          const bmk = item.querySelector(".choice-bookmark");
          bmk.addEventListener("click", (e) => {
            e.stopPropagation();
            const saved = toggleBookmark(art);
            const icon = bmk.querySelector("i");
            if (saved) {
              icon.className = "w-4 h-4 text-primary fill-primary";
            } else {
              icon.className = "w-4 h-4 text-neutral-400 hover:text-neutral-600 dark:hover:text-zinc-200";
            }
            if (window.lucide) window.lucide.createIcons();
          });

          item.addEventListener("click", () => {
            navigateToArticle(art);
          });

          editorsChoiceGrid.appendChild(item);
        });
      }
    }
    if (window.lucide) window.lucide.createIcons();
  };

  // Step 3: Load Main Infinite News Feed
  const loadNewsFeed = async (clearFirst = false) => {
    if (feedLoading || feedEnded) return;
    feedLoading = true;

    if (clearFirst) {
      newsFeedGrid.innerHTML = "";
    }

    // append initial skeleton placeholders
    const tempGrid = document.createElement("div");
    tempGrid.className = "contents temp-skeletons";
    tempGrid.innerHTML = Array(3).fill(getSkeletonCardHTML()).join("");
    newsFeedGrid.appendChild(tempGrid);

    const response = await getTopHeadlines({
      category: currentCategory === "all" ? "general" : currentCategory,
      page: feedPage,
      pageSize: 6
    });

    // Remove skeletons
    const skeletons = newsFeedGrid.querySelector(".temp-skeletons");
    if (skeletons) skeletons.remove();

    if (response && response.status === "ok") {
      const articles = response.articles || [];
      
      if (articles.length === 0) {
        feedEnded = true;
        if (feedLoader) feedLoader.classList.add("hidden");
        if (feedEndLabel) feedEndLabel.classList.remove("hidden");
        feedLoading = false;
        return;
      }

      articles.forEach(art => {
        const item = document.createElement("article");
        item.className = "bg-white dark:bg-zinc-900 border border-neutral-100 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition duration-300 flex flex-col justify-between cursor-pointer";
        
        const cat = art.category || currentCategory;
        const fallbackId = `feed-img-${Math.random().toString(36).substr(2, 9)}`;
        const isSaved = isBookmarked(art.url);
        const bookmarkClass = isSaved ? "text-primary fill-primary" : "text-neutral-400 hover:text-neutral-600 dark:hover:text-zinc-200";

        item.innerHTML = `
          <div>
            <div class="aspect-[16/10] overflow-hidden bg-neutral-100 relative group">
              <img id="${fallbackId}" src="${art.urlToImage || ''}" alt="${art.title}" class="w-full h-full object-cover group-hover:scale-105 transition duration-500">
              <span class="absolute top-3 left-3 bg-white/90 dark:bg-zinc-950/90 text-neutral-800 dark:text-zinc-100 font-sans text-[8px] font-bold tracking-widest uppercase px-2 py-1 rounded backdrop-blur-sm border border-neutral-200/50 dark:border-zinc-800/50">${cat}</span>
              <button class="feed-bookmark absolute top-3 right-3 p-1.5 bg-white/90 dark:bg-zinc-950/90 rounded-full border border-neutral-200/50 dark:border-zinc-800/50 backdrop-blur-sm shadow-sm transition hover:scale-110 active:scale-95" aria-label="Toggle Bookmark">
                <i data-lucide="bookmark" class="w-4 h-4 ${bookmarkClass}"></i>
              </button>
            </div>
            <div class="p-5 space-y-2">
              <div class="flex items-center space-x-2 text-[10px] text-neutral-400 font-sans">
                <span class="font-medium">${art.source?.name || "Global Newsdesk"}</span>
                <span>•</span>
                <span>${estimateReadingTime(art.content || art.description)}</span>
              </div>
              <h3 class="font-serif text-sm font-bold text-neutral-900 dark:text-white line-clamp-2 leading-snug">${art.title}</h3>
              <p class="font-sans text-xs text-neutral-500 dark:text-zinc-400 line-clamp-2 leading-relaxed">${art.description || ""}</p>
            </div>
          </div>
          <div class="px-5 pb-5 pt-3 border-t border-neutral-50 dark:border-zinc-800/40 flex items-center justify-between text-[11px] text-neutral-400">
            <span>By ${art.author || "Staff Writer"}</span>
            <span class="font-mono text-[10px]">${formatLongDate(art.publishedAt)}</span>
          </div>
        `;

        const img = item.querySelector(`#${fallbackId}`);
        if (!art.urlToImage) {
          handleImageError(img, cat);
        } else {
          img.addEventListener("error", () => {
            handleImageError(img, cat);
          });
        }

        const bmk = item.querySelector(".feed-bookmark");
        bmk.addEventListener("click", (e) => {
          e.stopPropagation();
          const saved = toggleBookmark(art);
          const icon = bmk.querySelector("i");
          if (saved) {
            icon.className = "w-4 h-4 text-primary fill-primary";
          } else {
            icon.className = "w-4 h-4 text-neutral-400 hover:text-neutral-600 dark:hover:text-zinc-200";
          }
          if (window.lucide) window.lucide.createIcons();
        });

        item.addEventListener("click", () => {
          navigateToArticle(art);
        });

        newsFeedGrid.appendChild(item);
      });

      feedPage++;
    } else {
      console.error("[Feed] Failed to parse API feed.");
    }

    feedLoading = false;
    if (window.lucide) window.lucide.createIcons();
  };

  // Infinite Scroll Trigger
  window.addEventListener("scroll", () => {
    if (feedEnded || feedLoading) return;
    const threshold = 150; // pixels from bottom
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - threshold) {
      loadNewsFeed();
    }
  });

  // Launch parallel tasks
  await Promise.all([
    loadTicker(),
    loadHomeLayouts()
  ]);

  // Load first page of infinite feed
  await loadNewsFeed();
}


/* ==========================================================================
   CATEGORIES CATALOG PAGE HANDLER (categories.html)
   ========================================================================== */
function initCategoriesPage() {
  console.log("[Main] Initializing Categories Page controllers.");

  const categoryNewsGrid = document.getElementById("category-news-grid");
  const catalogFeedLoader = document.getElementById("catalog-feed-loader");
  const catalogFeedEnd = document.getElementById("catalog-feed-end");
  const catalogHeaderBadge = document.getElementById("catalog-header-badge");
  const catalogStateIndicator = document.getElementById("catalog-state-indicator");

  const countryFilter = document.getElementById("country-filter");
  const languageFilter = document.getElementById("language-filter");
  const sortFilter = document.getElementById("sort-filter");

  let catalogPage = 1;
  let catalogLoading = false;
  let catalogEnded = false;
  let catalogCategory = "all";

  // Parse category parameter from URL query string if present
  const urlParams = new URLSearchParams(window.location.search);
  const requestedCat = urlParams.get("category");
  if (requestedCat) {
    catalogCategory = requestedCat.toLowerCase();
  }

  // Set initial active category chip style
  const chips = document.querySelectorAll(".category-chip");
  chips.forEach(chip => {
    const val = chip.getAttribute("data-category");
    if (val === catalogCategory) {
      chips.forEach(c => c.classList.remove("active"));
      chip.classList.add("active");
    }

    chip.addEventListener("click", () => {
      chips.forEach(c => c.classList.remove("active"));
      chip.classList.add("active");
      
      catalogCategory = val;
      catalogPage = 1;
      catalogEnded = false;
      if (catalogFeedEnd) catalogFeedEnd.classList.add("hidden");
      if (catalogFeedLoader) catalogFeedLoader.classList.remove("hidden");
      
      if (catalogHeaderBadge) {
        catalogHeaderBadge.textContent = `Catalog Stream — ${catalogCategory.toUpperCase()}`;
      }

      loadCatalogNews(true);
    });
  });

  // Attach change triggers to filter selectors
  [countryFilter, languageFilter, sortFilter].forEach(filter => {
    if (filter) {
      filter.addEventListener("change", () => {
        catalogPage = 1;
        catalogEnded = false;
        if (catalogFeedEnd) catalogFeedEnd.classList.add("hidden");
        if (catalogFeedLoader) catalogFeedLoader.classList.remove("hidden");
        loadCatalogNews(true);
      });
    }
  });

  // Render Catalog stream
  const loadCatalogNews = async (clearFirst = false) => {
    if (catalogLoading || catalogEnded) return;
    catalogLoading = true;

    if (clearFirst) {
      categoryNewsGrid.innerHTML = "";
    }

    // Append skeleton items
    const tempContainer = document.createElement("div");
    tempContainer.className = "contents temp-catalog-skeletons";
    tempContainer.innerHTML = Array(3).fill(getSkeletonCardHTML()).join("");
    categoryNewsGrid.appendChild(tempContainer);

    // Build parameter filters
    const options = {
      category: catalogCategory === "all" ? "general" : catalogCategory,
      country: countryFilter ? countryFilter.value : "us",
      language: languageFilter ? languageFilter.value : "en",
      sortBy: sortFilter ? sortFilter.value : "publishedAt",
      page: catalogPage,
      pageSize: 6
    };

    const response = await getTopHeadlines(options);

    // Delete skeletons
    const skels = categoryNewsGrid.querySelector(".temp-catalog-skeletons");
    if (skels) skels.remove();

    if (response && response.status === "ok") {
      const articles = response.articles || [];

      // Update mock/live badge
      if (catalogStateIndicator) {
        const isMock = response.isMock || response.source === "mock";
        catalogStateIndicator.innerHTML = isMock
          ? `<span class="bg-amber-100 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 font-bold text-[9px] px-2 py-1 rounded border border-amber-200 dark:border-amber-950/40 uppercase tracking-wider">Fallback DB</span>`
          : `<span class="bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 font-bold text-[9px] px-2 py-1 rounded border border-emerald-200 dark:border-emerald-950/40 uppercase tracking-wider">Live Active</span>`;
      }

      if (articles.length === 0) {
        catalogEnded = true;
        if (catalogFeedLoader) catalogFeedLoader.classList.add("hidden");
        if (catalogFeedEnd) catalogFeedEnd.classList.remove("hidden");
        catalogLoading = false;
        return;
      }

      articles.forEach(art => {
        const item = document.createElement("article");
        item.className = "bg-white dark:bg-zinc-900 border border-neutral-100 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition duration-300 flex flex-col justify-between cursor-pointer animate-fade-in";
        
        const cat = art.category || catalogCategory;
        const fallbackId = `catalog-img-${Math.random().toString(36).substr(2, 9)}`;
        const isSaved = isBookmarked(art.url);
        const bookmarkClass = isSaved ? "text-primary fill-primary" : "text-neutral-400 hover:text-neutral-600 dark:hover:text-zinc-200";

        item.innerHTML = `
          <div>
            <div class="aspect-[16/10] overflow-hidden bg-neutral-100 relative group">
              <img id="${fallbackId}" src="${art.urlToImage || ''}" alt="${art.title}" class="w-full h-full object-cover group-hover:scale-105 transition duration-500">
              <span class="absolute top-3 left-3 bg-white/90 dark:bg-zinc-950/90 text-neutral-800 dark:text-zinc-100 font-sans text-[8px] font-bold tracking-widest uppercase px-2 py-1 rounded backdrop-blur-sm border border-neutral-200/50 dark:border-zinc-800/50">${cat}</span>
              <button class="catalog-bookmark absolute top-3 right-3 p-1.5 bg-white/90 dark:bg-zinc-950/90 rounded-full border border-neutral-200/50 dark:border-zinc-800/50 backdrop-blur-sm shadow-sm transition hover:scale-110 active:scale-95" aria-label="Toggle Bookmark">
                <i data-lucide="bookmark" class="w-4 h-4 ${bookmarkClass}"></i>
              </button>
            </div>
            <div class="p-5 space-y-2">
              <div class="flex items-center space-x-2 text-[10px] text-neutral-400 font-sans">
                <span class="font-medium">${art.source?.name || "Global Newsdesk"}</span>
                <span>•</span>
                <span>${estimateReadingTime(art.content || art.description)}</span>
              </div>
              <h3 class="font-serif text-sm font-bold text-neutral-900 dark:text-white line-clamp-2 leading-snug">${art.title}</h3>
              <p class="font-sans text-xs text-neutral-500 dark:text-zinc-400 line-clamp-2 leading-relaxed">${art.description || ""}</p>
            </div>
          </div>
          <div class="px-5 pb-5 pt-3 border-t border-neutral-50 dark:border-zinc-800/40 flex items-center justify-between text-[11px] text-neutral-400">
            <span>By ${art.author || "Staff Writer"}</span>
            <span class="font-mono text-[10px]">${formatLongDate(art.publishedAt)}</span>
          </div>
        `;

        const img = item.querySelector(`#${fallbackId}`);
        if (!art.urlToImage) {
          handleImageError(img, cat);
        } else {
          img.addEventListener("error", () => {
            handleImageError(img, cat);
          });
        }

        const bmk = item.querySelector(".catalog-bookmark");
        bmk.addEventListener("click", (e) => {
          e.stopPropagation();
          const saved = toggleBookmark(art);
          const icon = bmk.querySelector("i");
          if (saved) {
            icon.className = "w-4 h-4 text-primary fill-primary";
          } else {
            icon.className = "w-4 h-4 text-neutral-400 hover:text-neutral-600 dark:hover:text-zinc-200";
          }
          if (window.lucide) window.lucide.createIcons();
        });

        item.addEventListener("click", () => {
          navigateToArticle(art);
        });

        categoryNewsGrid.appendChild(item);
      });

      catalogPage++;
    }

    catalogLoading = false;
    if (window.lucide) window.lucide.createIcons();
  };

  // Infinite Scroll Listener for Categories
  window.addEventListener("scroll", () => {
    if (catalogEnded || catalogLoading) return;
    const threshold = 150;
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - threshold) {
      loadCatalogNews();
    }
  });

  // Initial catalog load
  if (catalogHeaderBadge) {
    catalogHeaderBadge.textContent = `Catalog Stream — ${catalogCategory.toUpperCase()}`;
  }
  loadCatalogNews();
}


/* ==========================================================================
   BOOKMARKS PAGE SPECIFIC RENDERER (bookmarks.html)
   ========================================================================== */
import { getBookmarks, clearAllBookmarks, removeBookmark } from "/news-website/js/bookmark.js";

function initBookmarksPage() {
  console.log("[Main] Initializing Bookmarks Page renderers.");
  
  const bookmarksGrid = document.getElementById("bookmarks-grid");
  const clearAllBtn = document.getElementById("clear-all-btn");

  const renderBookmarks = () => {
    if (!bookmarksGrid) return;
    const list = getBookmarks();

    if (list.length === 0) {
      if (clearAllBtn) clearAllBtn.classList.add("hidden");
      bookmarksGrid.innerHTML = `
        <div class="col-span-full flex flex-col items-center justify-center py-24 text-center select-none animate-fade-in">
          <div class="p-4 bg-neutral-100 dark:bg-zinc-900 rounded-full text-neutral-400 mb-4 animate-bounce">
            <i data-lucide="bookmark" class="w-8 h-8"></i>
          </div>
          <p class="font-serif text-lg font-bold text-neutral-800 dark:text-zinc-200">Your reading list is empty</p>
          <p class="font-sans text-xs text-neutral-500 dark:text-zinc-400 max-w-sm mt-1">Tap the bookmark icons on articles while browsing the home page or category streams to build your offline dashboard.</p>
          <a href="/news-website/index.html" class="mt-6 bg-primary hover:bg-primary-dark text-neutral-900 font-bold text-xs uppercase tracking-wider py-3.5 px-6 rounded-2xl transition duration-300 shadow-md">Browse Headlines</a>
        </div>
      `;
      if (window.lucide) window.lucide.createIcons();
      return;
    }

    if (clearAllBtn) clearAllBtn.classList.remove("hidden");
    bookmarksGrid.innerHTML = "";

    list.forEach((art, index) => {
      const card = document.createElement("article");
      card.className = "bg-white dark:bg-zinc-900 border border-neutral-100 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition duration-300 flex flex-col justify-between cursor-pointer slide-in-bottom";
      card.style.animationDelay = `${index * 50}ms`;

      const cat = art.category || "General";
      const fallbackId = `bookmark-img-${Math.random().toString(36).substr(2, 9)}`;

      card.innerHTML = `
        <div>
          <div class="aspect-[16/10] overflow-hidden bg-neutral-100 relative group">
            <img id="${fallbackId}" src="${art.urlToImage || ''}" alt="${art.title}" class="w-full h-full object-cover group-hover:scale-105 transition duration-500">
            <span class="absolute top-3 left-3 bg-white/90 dark:bg-zinc-950/90 text-neutral-800 dark:text-zinc-100 font-sans text-[8px] font-bold tracking-widest uppercase px-2 py-1 rounded backdrop-blur-sm border border-neutral-200/50 dark:border-zinc-800/50">${cat}</span>
            <button class="remove-bookmark-trigger absolute top-3 right-3 p-1.5 bg-red-50 hover:bg-red-100 text-red-500 rounded-full border border-red-200/50 backdrop-blur-sm shadow-sm transition hover:scale-110 active:scale-95" aria-label="Delete Bookmark">
              <i data-lucide="trash-2" class="w-4 h-4"></i>
            </button>
          </div>
          <div class="p-5 space-y-2">
            <div class="flex items-center space-x-2 text-[10px] text-neutral-400 font-sans">
              <span class="font-medium">${art.source?.name || "Global Newsdesk"}</span>
              <span>•</span>
              <span>${estimateReadingTime(art.content || art.description)}</span>
            </div>
            <h3 class="font-serif text-sm font-bold text-neutral-900 dark:text-white line-clamp-2 leading-snug">${art.title}</h3>
            <p class="font-sans text-xs text-neutral-500 dark:text-zinc-400 line-clamp-2 leading-relaxed">${art.description || ""}</p>
          </div>
        </div>
        <div class="px-5 pb-5 pt-3 border-t border-neutral-50 dark:border-zinc-800/40 flex items-center justify-between text-[11px] text-neutral-400">
          <span>By ${art.author || "Staff Writer"}</span>
          <span class="font-mono text-[10px]">${formatLongDate(art.publishedAt)}</span>
        </div>
      `;

      const img = card.querySelector(`#${fallbackId}`);
      if (!art.urlToImage) {
        handleImageError(img, cat);
      } else {
        img.addEventListener("error", () => {
          handleImageError(img, cat);
        });
      }

      // Deletion listener
      const delBtn = card.querySelector(".remove-bookmark-trigger");
      delBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        
        // Add smooth item exit animation before removal
        card.classList.add("scale-95", "opacity-0");
        setTimeout(() => {
          removeBookmark(art.url);
          renderBookmarks();
        }, 200);
      });

      // Navigation listener
      card.addEventListener("click", () => {
        navigateToArticle(art);
      });

      bookmarksGrid.appendChild(card);
    });

    if (window.lucide) window.lucide.createIcons();
  };

  if (clearAllBtn) {
    clearAllBtn.addEventListener("click", () => {
      if (confirm("Are you sure you want to purge all saved bookmarks? This action is permanent and cannot be undone.")) {
        clearAllBookmarks();
        renderBookmarks();
      }
    });
  }

  // Bind bookmarks list trigger
  renderBookmarks();
  window.addEventListener("bookmarksUpdated", renderBookmarks);
}
