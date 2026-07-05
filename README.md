# Newsroom — Premium Magazine & Global News

Newsroom is a high-performance, responsive, and search-optimized (SEO) premium magazine and global news platform. It features an elegant modern visual identity with both dark and light modes, customizable categories, offline bookmarked articles support, an advanced search filters hub, and custom real-time editorial gadgets (such as a live clock and location-based weather forecasts).

The application is powered by an **Express + Vite Node.js server** that provides live dynamic data fetching proxy support for NewsAPI with automatic fallback gracefully resolving to high-fidelity, hand-curated premium mock news data. 

---

## 🚀 Key Features

*   **Dynamic Live & Mock News Engine**: Pulls real-time stories from around the globe using a customizable `NewsAPI` key. Features an immediate, clean, mock-data fallback if no key is configured or API limits are reached.
*   **Fully-Featured SEO Architecture**: Includes Google Search Console compliant configuration, featuring:
    *   **Dynamic `robots.txt`**: Optimizes search crawler indexation pathways.
    *   **Automated `sitemap.xml`**: Lists static core pages, interactive category portals, and dynamically slugified article detail deep-links.
    *   **Dynamic Server-Side Meta Injection**: Server-side parsing and injection of `og:title`, `og:description`, `canonical`, and OpenGraph images inside article deep links before delivering HTML to crawlers, allowing rich social preview embedding and crawler readability.
    *   **JSON-LD Structured Data**: High-fidelity Schema.org markup declaring `WebSite` and `Organization` metadata for high-quality rich snippet integration in SERPs (Search Engine Results Pages).
*   **Next-Gen Progressive Web App (PWA)**:
    *   Optimized web manifests, icons, and asset pipelines.
    *   Custom native **offline fallback mode** featuring a visual PWA offline indicator.
*   **Advanced Newsroom Dashboard**: Includes trending lists, editors' picks, custom-sorted category columns, a robust search canvas, and client-side bookmark persistence.

---

## 🛠️ Google Search Indexing Guide

If you have deployed this website and want users to find it on Google when searching for related keywords (e.g. *"Newsroom Premium Magazine"*, *"global analytical news"*), follow these structured steps:

### 1. Register with Google Search Console (GSC)
Google cannot index what it doesn't know exists. Register your deployed domain in Google Search Console:
1. Go to the [Google Search Console](https://search.google.com/search-console/about).
2. Add a new **URL Prefix** property using your deployed domain URL (e.g., `https://your-app-domain.run.app`).
3. Verify ownership. The most straightforward method is by downloading the GSC HTML verification file and placing it inside the `/public` directory of your project, or by adding a Google Site Verification `<meta>` tag to `index.html`.

### 2. Submit the Automated XML Sitemap
Once verified, submit the sitemap to tell Google's bots where to find your content:
1. In Google Search Console, navigate to the **Sitemaps** section under **Indexing**.
2. Under "Add a new sitemap", type `sitemap.xml` (the full URL will look like `https://your-app-domain.run.app/sitemap.xml`).
3. Click **Submit**. Google's crawlers will parse your core pages, category portals, and all current dynamic premium news articles.

### 3. Verify Crawl-Friendliness
The Express server is pre-configured with industry-standard compliance files that Google looks for:
*   **`robots.txt`**: Serves dynamically at `/robots.txt`. It instructs search bots to crawl the whole site while preventing crawling of tracking/query parameters that lead to duplicate content flags.
*   **Sitemap Location**: Declared explicitly inside the dynamic `robots.txt` for automatic search bot discovery.
*   **Canonical Tags**: Present on all static and dynamic pages (`index.html`, `categories.html`, etc.) to declare the primary indexing URL.

### 4. Trigger Instant Indexing for Specific Pages
If you want a specific page or newly written article indexed immediately rather than waiting for Google's standard schedule:
1. Copy the full link to the page (e.g., `https://your-app-domain.run.app/news-website/article/some-cool-slug`).
2. Paste the URL into the search bar at the top of Google Search Console (**URL Inspection**).
3. If it states the URL is not on Google, click **Request Indexing**.

---

## 📁 Technical Architecture & File Directory

The project follows a clean separation of concerns, splitting custom middleware backends from the highly responsive front-end pages:

```bash
├── public/                    # Static assets & Compliance Files
│   ├── manifest.json          # PWA configuration manifest
│   ├── robots.txt             # Primary crawler guidelines
│   ├── offline.html           # Elegant custom offline landing page
│   ├── ads.txt                # Publisher network authorization
│   ├── security.txt           # Standardized security reporting endpoints
│   └── humans.txt             # Credits & human-readable contributors
│
├── news-website/              # Frontend Web Application (Static HTML + CSS + Vanilla Modules)
│   ├── index.html             # Landing Portal
│   ├── categories.html        # Interactive news categories
│   ├── article.html           # Dynamic article detail viewport
│   ├── search.html            # Global search & advanced filters hub
│   ├── bookmarks.html         # Saved offline reading list
│   ├── about.html             # Editorial bureau background
│   ├── privacy.html           # Data protection & GDPR regulatory compliance
│   ├── contact.html           # Media inquiries & feedback portal
│   │
│   ├── css/
│   │   ├── style.css          # Main stylesheet featuring responsive layout foundations
│   │   └── responsive.css     # Extra micro-breakpoint tuning declarations
│   │
│   └── js/
│       ├── api.js             # Client interface proxy hooks
│       ├── main.js            # Home feed state manager
│       ├── article.js         # Single article hydrate controller
│       ├── search.js          # Search hub controller
│       ├── bookmark.js        # Web storage persistence manager
│       ├── config.js          # Client-side configuration templates
│       └── utils.js           # Shared utilities (dates, loading skeletons, gauges)
│
├── src/                       # TypeScript Modules & Data Models
│   └── mockNews.ts            # Dynamic Mock database & query-matching engine
│
├── server.ts                  # High-Performance Node Express application server
├── package.json               # Package manifests and scripts
└── tsconfig.json              # TypeScript compilation rules
```

---

## 💻 Local Development Setup

To run the full-stack server on your local machine:

1.  **Install Dependencies**:
    ```bash
    npm install
    ```

2.  **Environment Variables**:
    Create a `.env` file in the root directory and configure your NewsAPI key if you want live coverage (otherwise, the system falls back seamlessly to curating local data):
    ```env
    NEWS_API_KEY=your_actual_newsapi_key_here
    ```

3.  **Boot Dev Mode**:
    Starts the Express server with live TypeScript file-execution.
    ```bash
    npm run dev
    ```
    Open `http://localhost:3000` to preview the system.

4.  **Production Build**:
    Builds the client bundle and packs the server using esbuild:
    ```bash
    npm run build
    npm start
    ```

---

## 📜 Compliance and Standards

*   **Semantic Layout Elements**: Leverages complete `main`, `nav`, `aside`, and `article` markup blocks along with ARIA designations.
*   **Color Contrast / Web Accessibility (A11Y)**: Integrated high-visibility focus states, explicit color variables, and high-contrast styling conforming to WCAG standards.
*   **Performance Metrics**: Optimizes resource paths, utilizes Google Font preconnections, and leverages asynchronous, non-blocking network modules.
