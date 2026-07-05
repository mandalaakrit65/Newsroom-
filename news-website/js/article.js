// article.js - Article Detail Page Controller

import { getActiveArticle, cleanArticleContent, getTopHeadlines, setActiveArticle, getArticleBySlug, navigateToArticle } from "/news-website/js/api.js";
import { formatLongDate, estimateReadingTime, handleImageError } from "/news-website/js/utils.js";
import { isBookmarked, toggleBookmark } from "/news-website/js/bookmark.js";

// Helper to slugify article titles
function slugify(text) {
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

document.addEventListener("DOMContentLoaded", async () => {
  let article = getActiveArticle();
  
  // Try parsing slug from the URL pathname (e.g., /news-website/article/some-slug)
  const pathParts = window.location.pathname.split("/");
  const articleIndex = pathParts.indexOf("article");
  let slug = null;
  if (articleIndex !== -1 && pathParts[articleIndex + 1]) {
    slug = pathParts[articleIndex + 1];
  }

  // Hydrate from slug if direct deep link or mismatched state
  if (slug) {
    const currentSlug = article ? slugify(article.title) : null;
    if (!article || currentSlug !== slug) {
      console.log("[Article] Hydrating article details from server for slug:", slug);
      const serverArticle = await getArticleBySlug(slug);
      if (serverArticle) {
        article = serverArticle;
        setActiveArticle(article);
      }
    }
  }

  // Mask address bar to clean SEO URL if loaded via legacy state fallback
  if (article && !slug) {
    try {
      const cleanSlug = slugify(article.title);
      window.history.replaceState(null, "", `/news-website/article/${cleanSlug}`);
    } catch (e) {
      console.warn("[Article] Failed to push state to address bar:", e);
    }
  }

  if (!article) {
    console.warn("[Article] No active article in context. Redirecting to home.");
    window.location.replace("/news-website/index.html");
    return;
  }

  // Populate primary article meta
  const titleEl = document.getElementById("article-title");
  const categoryEl = document.getElementById("article-category");
  const authorEl = document.getElementById("article-author");
  const dateEl = document.getElementById("article-date");
  const sourceEl = document.getElementById("article-source");
  const readingTimeEl = document.getElementById("article-reading-time");
  const imageEl = document.getElementById("article-hero-image");
  const bodyEl = document.getElementById("article-body");
  const bookmarkBtn = document.getElementById("article-bookmark-btn");

  // Determine elegant category badge
  const catText = article.category || "General";
  if (categoryEl) {
    categoryEl.textContent = catText.toUpperCase();
    categoryEl.className = `inline-block text-[10px] font-bold tracking-widest uppercase bg-primary/10 text-primary px-3 py-1 rounded-full border border-primary/20`;
  }

  if (titleEl) titleEl.textContent = article.title || "Untitled Story";
  if (authorEl) authorEl.textContent = article.author || "Newsroom Editorial Bureau";
  if (dateEl) dateEl.textContent = formatLongDate(article.publishedAt);
  if (sourceEl) sourceEl.textContent = article.source?.name || "Global Newsdesk";
  
  const articleContent = article.content || article.description || "The original article body remains archived by our syndication publishers. We are retrieving direct terminal logs...";
  if (readingTimeEl) {
    readingTimeEl.textContent = estimateReadingTime(articleContent);
  }

  // Populate hero image
  if (imageEl) {
    if (article.urlToImage) {
      imageEl.src = article.urlToImage;
      imageEl.alt = article.title;
      imageEl.addEventListener("error", () => {
        handleImageError(imageEl, catText);
      });
    } else {
      handleImageError(imageEl, catText);
    }
  }

  // Build high-quality editorial paragraph mockups
  if (bodyEl) {
    const cleanedText = cleanArticleContent(articleContent);
    const paragraphs = [
      cleanedText,
      `According to direct reports dispatched to the Newsroom international headquarters, this story represents a critical shift within the current landscape. Market analysts and field researchers suggest that the immediate effects of this change will cascade into adjacent industries over the following quarters of 2026.`,
      `In a formal commentary, leading researchers emphasized that the core tenets of these findings outline a clear demand for stricter compliance, advanced design methodology, and increased investment. Additional briefings are anticipated from federal agencies and organizational bureaus.`,
      `Our editorial division will continue monitoring this development as additional wires and official documentation are authorized for public releases. Persist bookmarks for direct notifications of follow-ups.`
    ];

    bodyEl.innerHTML = paragraphs
      .map(p => `<p class="font-sans text-neutral-700 dark:text-zinc-300 text-sm leading-relaxed mb-6 first-letter:float-left first-letter:text-4xl first-letter:font-serif first-letter:font-black first-letter:mr-2 first-letter:text-primary first-letter:leading-none" style="text-align: justify;">${p}</p>`)
      .join("")
      .replace(/first-letter:float-left/g, (match, offset) => offset > 0 ? "" : "first-letter:float-left"); // Only apply drop cap to first paragraph
  }

  // Initialize and handle bookmark toggle
  const updateBookmarkState = () => {
    if (!bookmarkBtn) return;
    const isSaved = isBookmarked(article.url);
    const textEl = bookmarkBtn.querySelector("span");
    const iconEl = bookmarkBtn.querySelector("i");

    if (isSaved) {
      if (textEl) textEl.textContent = "Bookmarked";
      bookmarkBtn.classList.remove("text-neutral-700", "dark:text-zinc-300", "bg-neutral-100", "dark:bg-zinc-800");
      bookmarkBtn.classList.add("text-primary", "bg-primary/10", "border", "border-primary/30");
      if (iconEl) iconEl.setAttribute("data-lucide", "check");
    } else {
      if (textEl) textEl.textContent = "Save Article";
      bookmarkBtn.classList.add("text-neutral-700", "dark:text-zinc-300", "bg-neutral-100", "dark:bg-zinc-800");
      bookmarkBtn.classList.remove("text-primary", "bg-primary/10", "border", "border-primary/30");
      if (iconEl) iconEl.setAttribute("data-lucide", "bookmark");
    }
    if (window.lucide) window.lucide.createIcons();
  };

  if (bookmarkBtn) {
    updateBookmarkState();
    bookmarkBtn.addEventListener("click", () => {
      toggleBookmark(article);
      updateBookmarkState();
    });
  }

  // Reading Scroll Progress Indicator
  window.addEventListener("scroll", () => {
    const progressFill = document.getElementById("progress-fill");
    if (!progressFill) return;
    
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const scrollHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const progress = scrollHeight > 0 ? (scrollTop / scrollHeight) * 100 : 0;
    progressFill.style.width = `${progress}%`;
  });

  // Handle Share buttons
  const setupShareBtn = (id, action) => {
    const btn = document.getElementById(id);
    if (!btn) return;
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const articleUrl = encodeURIComponent(article.url);
      const articleTitle = encodeURIComponent(article.title);
      let shareUrl = "";

      if (action === "twitter") {
        shareUrl = `https://twitter.com/intent/tweet?url=${articleUrl}&text=${articleTitle}`;
      } else if (action === "facebook") {
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${articleUrl}`;
      } else if (action === "copy") {
        navigator.clipboard.writeText(article.url);
        
        // Show temporary custom copied badge inside the button
        const span = btn.querySelector("span");
        const originalText = span ? span.textContent : "";
        if (span) span.textContent = "Copied!";
        setTimeout(() => {
          if (span) span.textContent = originalText;
        }, 1500);
        return;
      }

      if (shareUrl) {
        window.open(shareUrl, "_blank", "width=600,height=400");
      }
    });
  };

  setupShareBtn("share-twitter", "twitter");
  setupShareBtn("share-facebook", "facebook");
  setupShareBtn("share-copy", "copy");

  // Load and Render Related Articles
  const loadRelatedArticles = async () => {
    const grid = document.getElementById("related-articles-grid");
    if (!grid) return;

    grid.innerHTML = "";
    
    // Fetch top headlines for relevant category
    const response = await getTopHeadlines({ category: catText.toLowerCase(), pageSize: 4 });
    
    if (response && response.status === "ok") {
      // Filter out current active article
      const related = response.articles
        .filter(a => a.url !== article.url)
        .slice(0, 3);

      if (related.length === 0) {
        grid.innerHTML = `<p class="col-span-full text-xs text-neutral-400 italic">No additional related articles found.</p>`;
        return;
      }

      related.forEach(art => {
        const item = document.createElement("article");
        item.className = "bg-white dark:bg-zinc-900 border border-neutral-100 dark:border-zinc-800/80 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition duration-300 flex flex-col cursor-pointer";
        
        const imageUrl = art.urlToImage || "";
        const fallbackId = `related-img-${Math.random().toString(36).substr(2, 9)}`;

        item.innerHTML = `
          <div class="aspect-[16/10] overflow-hidden bg-neutral-100 relative">
            <img id="${fallbackId}" src="${imageUrl}" alt="${art.title}" class="w-full h-full object-cover group-hover:scale-105 transition duration-500">
          </div>
          <div class="p-4 flex-grow flex flex-col justify-between space-y-2">
            <div class="space-y-1">
              <span class="text-[9px] font-bold tracking-widest text-primary uppercase">${catText}</span>
              <h4 class="font-serif text-sm font-bold text-neutral-900 dark:text-white line-clamp-2 leading-snug">${art.title}</h4>
            </div>
            <span class="font-sans text-[10px] text-neutral-400">${formatLongDate(art.publishedAt)}</span>
          </div>
        `;

        // Attach dynamic visual fallback click handlers
        const img = item.querySelector(`#${fallbackId}`);
        if (!imageUrl) {
          handleImageError(img, catText);
        } else {
          img.addEventListener("error", () => {
            handleImageError(img, catText);
          });
        }

        item.addEventListener("click", () => {
          navigateToArticle(art);
        });

        grid.appendChild(item);
      });
    } else {
      grid.innerHTML = `<p class="col-span-full text-xs text-neutral-400 italic">Failed to synchronize related headlines.</p>`;
    }
  };

  await loadRelatedArticles();
  
  if (window.lucide) {
    window.lucide.createIcons();
  }
});
