// theme.js - Premium Dark & Light Mode Controller
(function () {
  const THEME_KEY = "news_magazine_theme";
  const FONT_SIZE_KEY = "news_magazine_font_size";

  // Apply theme class to document
  function applyTheme(theme) {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
      root.setAttribute("data-theme", "dark");
    } else if (theme === "light") {
      root.classList.remove("dark");
      root.setAttribute("data-theme", "light");
    } else {
      // System Sync
      const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      if (systemDark) {
        root.classList.add("dark");
        root.setAttribute("data-theme", "dark");
      } else {
        root.classList.remove("dark");
        root.setAttribute("data-theme", "light");
      }
    }
  }

  // Get current stored theme
  function getStoredTheme() {
    return localStorage.getItem(THEME_KEY) || "system";
  }

  // Set theme
  function setTheme(theme) {
    localStorage.setItem(THEME_KEY, theme);
    applyTheme(theme);
    // Dispatch event for buttons to update their icons/states
    window.dispatchEvent(new CustomEvent("themeChanged", { detail: { theme } }));
  }

  // Apply Font Size to document
  function applyFontSize(size) {
    const root = document.documentElement;
    if (size === "sm") {
      root.style.fontSize = "15px";
    } else if (size === "lg") {
      root.style.fontSize = "18px";
    } else {
      root.style.fontSize = "16px";
    }
  }

  function getStoredFontSize() {
    return localStorage.getItem(FONT_SIZE_KEY) || "base";
  }

  function setFontSize(size) {
    localStorage.setItem(FONT_SIZE_KEY, size);
    applyFontSize(size);
    // Dispatch event for typography controllers
    window.dispatchEvent(new CustomEvent("fontSizeChanged", { detail: { size } }));
  }

  // Initialize values instantly before body renders to avoid flashing
  const currentTheme = getStoredTheme();
  applyTheme(currentTheme);

  const currentFontSize = getStoredFontSize();
  applyFontSize(currentFontSize);

  // Listen to system media changes
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
    if (getStoredTheme() === "system") {
      applyTheme("system");
    }
  });

  // Export globally
  window.ThemeManager = {
    getTheme: getStoredTheme,
    setTheme: setTheme,
    toggleTheme: function () {
      const current = getStoredTheme();
      if (current === "light") {
        setTheme("dark");
      } else if (current === "dark") {
        setTheme("system");
      } else {
        setTheme("light");
      }
    },
    getFontSize: getStoredFontSize,
    setFontSize: setFontSize
  };

  // Bind UI components once DOM is loaded
  document.addEventListener("DOMContentLoaded", () => {
    // Setup Header Toggle Buttons (which are on all pages)
    const headerToggleBtn = document.getElementById("theme-toggle-btn");
    if (headerToggleBtn) {
      headerToggleBtn.addEventListener("click", () => {
        window.ThemeManager.toggleTheme();
      });
    }

    // Setup Side Drawer (makes it functional on ALL pages)
    const menuToggle = document.getElementById("menu-toggle");
    const sideDrawer = document.getElementById("side-drawer");
    const drawerOverlay = document.getElementById("drawer-overlay");
    const drawerClose = document.getElementById("drawer-close");

    if (menuToggle && sideDrawer && !sideDrawer.dataset.drawerBound) {
      sideDrawer.dataset.drawerBound = "true";
      
      const openDrawer = () => {
        sideDrawer.classList.add("active");
        if (drawerOverlay) {
          drawerOverlay.classList.remove("hidden");
          setTimeout(() => {
            drawerOverlay.classList.add("active");
          }, 10);
        }
      };

      const closeDrawer = () => {
        sideDrawer.classList.remove("active");
        if (drawerOverlay) {
          drawerOverlay.classList.remove("active");
          setTimeout(() => {
            drawerOverlay.classList.add("hidden");
          }, 300);
        }
      };

      menuToggle.addEventListener("click", openDrawer);
      if (drawerClose) drawerClose.addEventListener("click", closeDrawer);
      if (drawerOverlay) drawerOverlay.addEventListener("click", closeDrawer);
    }

    // Sync button UI states immediately on load and when theme changes
    function syncThemeUI(theme) {
      // Update drawer label if present
      const drawerLabel = document.getElementById("drawer-current-theme-label");
      if (drawerLabel) {
        drawerLabel.textContent = theme;
      }

      // Update button active state classes in drawer / settings
      const buttons = document.querySelectorAll("[onclick^='ThemeManager.setTheme']");
      buttons.forEach(btn => {
        const onclickAttr = btn.getAttribute("onclick") || "";
        const btnTheme = onclickAttr.match(/'([^']+)'/)?.[1];
        if (btnTheme === theme) {
          // Highlight active theme button
          btn.classList.add("ring-2", "ring-primary", "border-primary");
          btn.classList.remove("border-neutral-200", "dark:border-zinc-800");
        } else {
          btn.classList.remove("ring-2", "ring-primary", "border-primary");
          btn.classList.add("border-neutral-200", "dark:border-zinc-800");
        }
      });
    }

    // Sync font size UI button active states
    function syncFontSizeUI(size) {
      const label = document.getElementById("drawer-font-size-label");
      if (label) {
        if (size === "sm") label.textContent = "Compact";
        else if (size === "lg") label.textContent = "Large";
        else label.textContent = "Normal";
      }

      const sizes = ["sm", "base", "lg"];
      sizes.forEach(sz => {
        const btn = document.getElementById(`font-size-btn-${sz}`);
        if (btn) {
          if (sz === size) {
            btn.classList.add("bg-white", "dark:bg-zinc-900", "border-neutral-200/40", "dark:border-zinc-800/60", "shadow-sm", "text-primary");
            btn.classList.remove("hover:bg-white", "dark:hover:bg-zinc-900", "border-transparent", "text-neutral-500", "dark:text-zinc-400");
          } else {
            btn.classList.remove("bg-white", "dark:bg-zinc-900", "border-neutral-200/40", "dark:border-zinc-800/60", "shadow-sm", "text-primary");
            btn.classList.add("hover:bg-white", "dark:hover:bg-zinc-900", "border-transparent", "text-neutral-500", "dark:text-zinc-400");
          }
        }
      });
    }

    // Initialize UI on load
    syncThemeUI(getStoredTheme());
    syncFontSizeUI(getStoredFontSize());

    // Listen to changes
    window.addEventListener("themeChanged", (e) => {
      syncThemeUI(e.detail.theme);
    });

    window.addEventListener("fontSizeChanged", (e) => {
      syncFontSizeUI(e.detail.size);
    });

    // Reading Streak logic
    function initReadingStreak() {
      const streakCountEl = document.getElementById("drawer-streak-count");
      const streakMotivEl = document.getElementById("drawer-streak-motivational");
      if (!streakCountEl) return;

      const STREAK_COUNT_KEY = "news_magazine_streak_count";
      const STREAK_DATE_KEY = "news_magazine_streak_date";

      const today = new Date();
      const todayStr = today.getFullYear() + "-" + String(today.getMonth() + 1).padStart(2, '0') + "-" + String(today.getDate()).padStart(2, '0');

      let streakCount = parseInt(localStorage.getItem(STREAK_COUNT_KEY) || "0", 10);
      const lastVisitDate = localStorage.getItem(STREAK_DATE_KEY);

      if (!lastVisitDate) {
        // First visit
        streakCount = 1;
        localStorage.setItem(STREAK_COUNT_KEY, "1");
        localStorage.setItem(STREAK_DATE_KEY, todayStr);
      } else if (lastVisitDate !== todayStr) {
        // Different day
        const lastVisit = new Date(lastVisitDate + "T00:00:00");
        const diffTime = today.getTime() - lastVisit.getTime();
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays === 1) {
          // Consecutive day
          streakCount += 1;
        } else if (diffDays > 1) {
          // Streak broken
          streakCount = 1;
        }
        localStorage.setItem(STREAK_COUNT_KEY, String(streakCount));
        localStorage.setItem(STREAK_DATE_KEY, todayStr);
      }

      // Render streak
      streakCountEl.textContent = `${streakCount} Day${streakCount > 1 ? 's' : ''}`;
      if (streakMotivEl) {
        if (streakCount === 1) {
          streakMotivEl.textContent = "Start your reading journey today!";
        } else if (streakCount < 3) {
          streakMotivEl.textContent = "Great job! Keep reading to maintain your streak.";
        } else if (streakCount < 7) {
          streakMotivEl.textContent = "You're on fire! 🔥 An elite regular reader.";
        } else {
          streakMotivEl.textContent = "Incredible dedication! A journalism scholar! 🏆";
        }
      }
    }

    initReadingStreak();
  });
})();
