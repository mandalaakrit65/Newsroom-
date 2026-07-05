// utils.js - Core UI Utilities & Fallbacks

// Format date into elegant format: e.g., "August 23, 2026"
export function formatLongDate(dateString) {
  if (!dateString) return "";
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric"
    });
  } catch (e) {
    return dateString;
  }
}

// Format date relative: e.g. "2 hours ago"
export function formatRelativeTime(dateString) {
  if (!dateString) return "";
  try {
    const now = new Date();
    const published = new Date(dateString);
    const diffMs = now.getTime() - published.getTime();
    
    // Fallback if future date
    if (diffMs < 0) return "Just now";

    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 60) return `${diffMins}m ago`;

    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;

    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return "Yesterday";
    return `${diffDays}d ago`;
  } catch (e) {
    return dateString;
  }
}

// Debounce for live search
export function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// Estimate reading time in minutes (based on 200 words per minute)
export function estimateReadingTime(content) {
  if (!content) return "2 min read";
  const words = content.trim().split(/\s+/).length;
  const time = Math.ceil(words / 200);
  return `${Math.max(2, time)} min read`;
}

// Category fallback abstract gradients
const CATEGORY_GRADIENTS = {
  technology: "linear-gradient(135deg, #2E3192 0%, #1BFFFF 100%)",
  business: "linear-gradient(135deg, #662D8C 0%, #ED1E79 100%)",
  sports: "linear-gradient(135deg, #11998e 0%, #38ef7d 100%)",
  entertainment: "linear-gradient(135deg, #FF416C 0%, #FF4B2B 100%)",
  science: "linear-gradient(135deg, #fc00ff 0%, #00dbde 100%)",
  health: "linear-gradient(135deg, #0575E6 0%, #00F260 100%)",
  default: "linear-gradient(135deg, #434343 0%, #000000 100%)"
};

// Handle broken image fallbacks with beautiful placeholders
export function handleImageError(imageElement, category = "default") {
  const normalizedCategory = category.toLowerCase();
  const gradient = CATEGORY_GRADIENTS[normalizedCategory] || CATEGORY_GRADIENTS.default;
  
  // Replace image with a beautiful stylized abstract CSS card
  const container = document.createElement("div");
  container.className = "w-full h-full flex flex-col items-center justify-center text-white p-6 relative select-none overflow-hidden";
  container.style.background = gradient;
  
  // Add some aesthetic geometrical mesh inside
  const mesh = document.createElement("div");
  mesh.className = "absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]";
  container.appendChild(mesh);

  // Add category text
  const label = document.createElement("div");
  label.className = "font-sans uppercase tracking-widest text-xs font-semibold opacity-70 mb-2";
  label.textContent = category;
  container.appendChild(label);

  const titleText = document.createElement("div");
  titleText.className = "font-serif text-sm text-center font-bold max-w-xs leading-tight opacity-90";
  titleText.textContent = "NEWS STORY IMAGE";
  container.appendChild(titleText);

  imageElement.parentNode.replaceChild(container, imageElement);
}

// Generate shimmer skeleton loading HTML templates
export function getSkeletonCardHTML() {
  return `
    <div class="bg-white dark:bg-zinc-900 border border-neutral-100 dark:border-zinc-800 rounded-2xl overflow-hidden p-5 flex flex-col space-y-4 animate-shimmer shadow-sm">
      <div class="w-full aspect-[16/10] bg-neutral-200 dark:bg-zinc-800 rounded-xl shimmer-bg"></div>
      <div class="flex items-center justify-between">
        <div class="w-1/4 h-4 bg-neutral-200 dark:bg-zinc-800 rounded shimmer-bg"></div>
        <div class="w-1/5 h-4 bg-neutral-200 dark:bg-zinc-800 rounded shimmer-bg"></div>
      </div>
      <div class="w-full h-6 bg-neutral-200 dark:bg-zinc-800 rounded shimmer-bg"></div>
      <div class="w-5/6 h-6 bg-neutral-200 dark:bg-zinc-800 rounded shimmer-bg"></div>
      <div class="w-full h-4 bg-neutral-200 dark:bg-zinc-800 rounded shimmer-bg mt-2"></div>
      <div class="w-2/3 h-4 bg-neutral-200 dark:bg-zinc-800 rounded shimmer-bg"></div>
      <div class="flex items-center justify-between pt-4 border-t border-neutral-50 dark:border-zinc-800">
        <div class="flex items-center space-x-2">
          <div class="w-8 h-8 rounded-full bg-neutral-200 dark:bg-zinc-800 shimmer-bg"></div>
          <div class="w-16 h-4 bg-neutral-200 dark:bg-zinc-800 rounded shimmer-bg"></div>
        </div>
        <div class="w-8 h-8 rounded-full bg-neutral-200 dark:bg-zinc-800 shimmer-bg"></div>
      </div>
    </div>
  `;
}

// Live Weather Utility
export async function initWeatherWidget(elementId) {
  const container = document.getElementById(elementId);
  if (!container) return;

  // Render a premium weather widget mockup
  const weatherIcons = {
    sunny: `<svg class="w-6 h-6 text-yellow-500 animate-spin-slow" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m12.728 12.728l.707-.707M12 8a4 4 0 100 8 4 4 0 000-8z"></path></svg>`,
    cloudy: `<svg class="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z"></path></svg>`,
    rainy: `<svg class="w-6 h-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364-6.364l-.707.707M6.343 17.657l-.707.707m0-12.728l.707.707m12.728 12.728l.707-.707M12 8a4 4 0 100 8 4 4 0 000-8zM19 19l-1 2m-4-2l-1 2m-4-2l-1 2"></path></svg>`
  };

  // Mock weather conditions based on user hour
  const hour = new Date().getHours();
  let temp = 22;
  let text = "Sunny";
  let icon = weatherIcons.sunny;

  if (hour > 18 || hour < 6) {
    temp = 16;
    text = "Clear Sky";
    icon = `<svg class="w-6 h-6 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"></path></svg>`;
  } else if (hour >= 12 && hour <= 16) {
    temp = 28;
    text = "Mostly Sunny";
    icon = weatherIcons.sunny;
  } else if (hour > 16 && hour <= 18) {
    temp = 20;
    text = "Partly Cloudy";
    icon = weatherIcons.cloudy;
  }

  container.innerHTML = `
    <div class="flex items-center space-x-3 bg-neutral-100 dark:bg-zinc-800/80 px-4 py-2 rounded-full border border-neutral-200/50 dark:border-zinc-700/50 select-none backdrop-blur-sm shadow-sm transition-all hover:scale-[1.02] duration-300">
      <div class="flex items-center justify-center">${icon}</div>
      <div class="flex flex-col text-left">
        <span class="font-sans font-bold text-sm text-neutral-900 dark:text-zinc-50 leading-none">${temp}°C</span>
        <span class="font-sans text-[10px] text-neutral-500 dark:text-zinc-400 font-medium tracking-wide leading-none mt-1">${text}</span>
      </div>
    </div>
  `;
}

// Live Clock & Breaking News Ticker Manager
export function initLiveClock(elementId) {
  const clockEl = document.getElementById(elementId);
  if (!clockEl) return;

  function updateClock() {
    const now = new Date();
    clockEl.textContent = now.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true
    });
  }

  updateClock();
  setInterval(updateClock, 1000);
}
