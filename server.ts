import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { getMockArticles, MOCK_ARTICLES } from "./src/mockNews.ts";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware for parsing JSON/text
  app.use(express.json());

  // Helper to retrieve NewsAPI key from process env or secure server-side default
  function getNewsApiKey(): string | null {
    if (process.env.NEWS_API_KEY && process.env.NEWS_API_KEY.trim() !== "" && !process.env.NEWS_API_KEY.includes("MY_")) {
      return process.env.NEWS_API_KEY.trim();
    }

    // Try reading config.js
    try {
      const configPath = path.join(process.cwd(), "news-website", "js", "config.js");
      if (fs.existsSync(configPath)) {
        const configContent = fs.readFileSync(configPath, "utf-8");
        // Look for const API_KEY = "..." or "a96f0f..."
        const match = configContent.match(/const\s+API_KEY\s*=\s*["']([^"']+)["']/);
        if (match && match[1] && match[1].trim() !== "" && !match[1].includes("YOUR_")) {
          return match[1].trim();
        }
      }
    } catch (e) {
      console.warn("Failed to read config.js for key extraction:", e);
    }

    // Server-side fallback for the user's deployed News API Key
    return "a96f0f5c8ecb461e9c053e028a4a0ec4";
  }

  // API Proxy Endpoint
  app.get("/api/news", async (req, res) => {
    const endpoint = (req.query.endpoint as string) || "top-headlines";
    const q = (req.query.q as string) || "";
    const category = (req.query.category as string) || "";
    const country = (req.query.country as string) || "us";
    const language = (req.query.language as string) || "en";
    const sortBy = (req.query.sortBy as string) || "publishedAt";
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 20;

    const apiKey = getNewsApiKey();

    if (!apiKey) {
      console.log(`[API PROXY] No API key detected. Serving high-fidelity mock news for category="${category}", query="${q}".`);
      const mockArticles = getMockArticles(category, q);
      return res.json({
        status: "ok",
        totalResults: mockArticles.length,
        articles: mockArticles,
        isMock: true,
        message: "Loaded curated magazine stories (Mock Backup active. Configure your NewsAPI key in news-website/js/config.js to load live headlines)."
      });
    }

    try {
      // Build NewsAPI URL
      let url = `https://newsapi.org/v2/${endpoint}?apiKey=${apiKey}&page=${page}&pageSize=${pageSize}`;
      
      if (endpoint === "top-headlines") {
        if (category && category.toLowerCase() !== "all") {
          url += `&category=${category.toLowerCase()}`;
        }
        // NewsAPI does not support both country and sources together, we'll default to country
        if (country) {
          url += `&country=${country}`;
        }
      } else {
        // "everything" endpoint requires q or sources
        const searchQuery = q || category || "news";
        url += `&q=${encodeURIComponent(searchQuery)}`;
        if (language) {
          url += `&language=${language}`;
        }
        if (sortBy) {
          url += `&sortBy=${sortBy}`;
        }
      }

      console.log(`[API PROXY] Requesting live NewsAPI: ${url.replace(apiKey, "HIDDEN_KEY")}`);

      const response = await fetch(url, {
        headers: {
          "User-Agent": "PremiumNewsMagazine/1.0"
        }
      });

      const data = await response.json();

      if (response.ok && data.status === "ok") {
        return res.json({
          ...data,
          isMock: false
        });
      } else {
        console.error("[API PROXY] NewsAPI error response:", data);
        // Fallback to mock on failure
        const mockArticles = getMockArticles(category || "general", q);
        return res.json({
          status: "ok",
          totalResults: mockArticles.length,
          articles: mockArticles,
          isMock: true,
          message: `NewsAPI Error: ${data.message || "Unknown error"}. Displaying backup premium news stories.`
        });
      }
    } catch (error: any) {
      console.error("[API PROXY] Proxy request failed:", error);
      const mockArticles = getMockArticles(category || "general", q);
      return res.json({
        status: "ok",
        totalResults: mockArticles.length,
        articles: mockArticles,
        isMock: true,
        message: `Network Error: ${error.message || "Unable to reach NewsAPI"}. Displaying backup premium news stories.`
      });
    }
  });

  // API endpoint to retrieve an article by its slug (used for client-side deep links hydration)
  app.get("/api/article/:slug", (req, res) => {
    const slug = req.params.slug;
    const article = findArticleBySlug(slug);
    if (article) {
      return res.json({ status: "ok", article });
    } else {
      return res.status(404).json({ status: "error", message: "Article not found" });
    }
  });

  // --- SEO & Google Search Console Custom Routing ---

  // Helper to slugify article titles
  function slugify(text: string): string {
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

  // Find article by slug in MOCK_ARTICLES
  function findArticleBySlug(slug: string) {
    for (const category of Object.keys(MOCK_ARTICLES)) {
      const articles = MOCK_ARTICLES[category];
      for (const article of articles) {
        if (slugify(article.title) === slug) {
          return { ...article, category };
        }
      }
    }
    return null;
  }

  // 1. Dynamic Robots.txt Handler
  app.get("/robots.txt", (req, res) => {
    const host = req.headers.host || "ais-pre-graf2shyaanz6d553coh4d-40408558373.asia-southeast1.run.app";
    const scheme = req.headers["x-forwarded-proto"] === "https" ? "https" : "http";
    const baseUrl = `${scheme}://${host}`;
    
    const robots = `# robots.txt for Newsroom Magazine - Google Search Console Compliant (2026)
User-agent: *
Allow: /
Allow: /news-website/

# Block duplicate tracking query paths
Disallow: /*?*sort=
Disallow: /*?*q=
Disallow: /*?*endpoint=
Disallow: /*?*theme=

Host: ${host}
Sitemap: ${baseUrl}/sitemap.xml
`;
    res.header("Content-Type", "text/plain");
    res.status(200).send(robots);
  });

  // 2. Dynamic Sitemap.xml Generator
  app.get("/sitemap.xml", (req, res) => {
    const host = req.headers.host || "ais-pre-graf2shyaanz6d553coh4d-40408558373.asia-southeast1.run.app";
    const scheme = req.headers["x-forwarded-proto"] === "https" ? "https" : "http";
    const baseUrl = `${scheme}://${host}`;
    
    let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`;

    // Static pages
    const staticPages = [
      "/news-website/index.html",
      "/news-website/categories.html",
      "/news-website/search.html",
      "/news-website/bookmarks.html",
      "/news-website/about.html",
      "/news-website/privacy.html",
      "/news-website/contact.html"
    ];

    const today = new Date().toISOString().split("T")[0];

    staticPages.forEach(p => {
      xml += `
  <url>
    <loc>${baseUrl}${p}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>${p.includes("index") ? "1.0" : "0.8"}</priority>
  </url>`;
    });

    // Categories
    const categories = ["technology", "business", "sports", "entertainment", "science", "health", "politics", "crypto", "finance"];
    categories.forEach(cat => {
      xml += `
  <url>
    <loc>${baseUrl}/news-website/categories.html?category=${cat}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.7</priority>
  </url>`;
    });

    // Dynamic Article pages
    for (const cat of Object.keys(MOCK_ARTICLES)) {
      const articles = MOCK_ARTICLES[cat];
      articles.forEach(art => {
        const slug = slugify(art.title);
        const artDate = art.publishedAt ? art.publishedAt.split("T")[0] : today;
        xml += `
  <url>
    <loc>${baseUrl}/news-website/article/${slug}</loc>
    <lastmod>${artDate}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>`;
      });
    }

    xml += `
</urlset>`;
    res.header("Content-Type", "application/xml");
    res.status(200).send(xml);
  });

  // 3. Static metadata assets mapping
  app.get("/browserconfig.xml", (req, res) => {
    res.sendFile(path.join(process.cwd(), "public", "browserconfig.xml"));
  });

  app.get(["/security.txt", "/.well-known/security.txt"], (req, res) => {
    res.sendFile(path.join(process.cwd(), "public", "security.txt"));
  });

  app.get("/humans.txt", (req, res) => {
    res.sendFile(path.join(process.cwd(), "public", "humans.txt"));
  });

  app.get("/ads.txt", (req, res) => {
    res.sendFile(path.join(process.cwd(), "public", "ads.txt"));
  });

  app.get(["/site.webmanifest", "/manifest.json"], (req, res) => {
    res.sendFile(path.join(process.cwd(), "public", "manifest.json"));
  });

  app.get("/offline.html", (req, res) => {
    res.sendFile(path.join(process.cwd(), "public", "offline.html"));
  });

  // Initialize Vite dev server instance
  let viteInstance: any = null;
  if (process.env.NODE_ENV !== "production") {
    viteInstance = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
  }

  // 4. Dynamic SEO Article Page Route Handler with Meta Injection
  app.get("/news-website/article/:slug", async (req, res) => {
    const slug = req.params.slug;
    const article = findArticleBySlug(slug);

    const isProd = process.env.NODE_ENV === "production";
    const articleHtmlPath = isProd 
      ? path.join(process.cwd(), "dist", "news-website", "article.html")
      : path.join(process.cwd(), "news-website", "article.html");

    if (!fs.existsSync(articleHtmlPath)) {
      return res.status(404).send("Article template file not found");
    }

    let html = fs.readFileSync(articleHtmlPath, "utf-8");

    // In development, let Vite transform the template to resolve CSS/JS and HMR
    if (!isProd && viteInstance) {
      try {
        html = await viteInstance.transformIndexHtml("/news-website/article.html", html);
      } catch (e) {
        console.error("[VITE TRANSFORMATION ERROR]", e);
      }
    }

    if (article) {
      const host = req.headers.host || "ais-pre-graf2shyaanz6d553coh4d-40408558373.asia-southeast1.run.app";
      const scheme = req.headers["x-forwarded-proto"] === "https" ? "https" : "http";
      const canonicalUrl = `${scheme}://${host}/news-website/article/${slug}`;
      const imageUrl = article.urlToImage || `${scheme}://${host}/android-chrome-512.png`;
      const keywords = `${article.category}, newsroom, ${article.source?.name || "editorial"}, global news, breaking news, 2026 news`;

      // Structure data (NewsArticle & Breadcrumb)
      const newsArticleSchema = {
        "@context": "https://schema.org",
        "@type": "NewsArticle",
        "headline": article.title,
        "image": [imageUrl],
        "datePublished": article.publishedAt,
        "dateModified": article.publishedAt,
        "author": [{
          "@type": "Person",
          "name": article.author || "Newsroom Bureau",
          "url": `${scheme}://${host}/news-website/about.html`
        }],
        "publisher": {
          "@type": "Organization",
          "name": "Newsroom Premium Magazine",
          "logo": {
            "@type": "ImageObject",
            "url": `${scheme}://${host}/android-chrome-512.png`
          }
        },
        "description": article.description
      };

      const breadcrumbSchema = {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
          {
            "@type": "ListItem",
            "position": 1,
            "name": "Home",
            "item": `${scheme}://${host}/news-website/index.html`
          },
          {
            "@type": "ListItem",
            "position": 2,
            "name": article.category ? article.category.charAt(0).toUpperCase() + article.category.slice(1) : "General",
            "item": `${scheme}://${host}/news-website/categories.html?category=${article.category || "general"}`
          },
          {
            "@type": "ListItem",
            "position": 3,
            "name": article.title,
            "item": canonicalUrl
          }
        ]
      };

      const dynamicMetaTags = `
  <title>${article.title} — Newsroom Premium Magazine</title>
  <meta name="description" content="${article.description.replace(/"/g, '&quot;')}">
  <meta name="keywords" content="${keywords}">
  <meta name="author" content="${article.author || 'Newsroom Editorial Bureau'}">
  <meta name="publisher" content="Newsroom Premium Magazine">
  <link rel="canonical" href="${canonicalUrl}">
  <meta name="robots" content="index, follow">

  <!-- Open Graph / Facebook -->
  <meta property="og:type" content="article">
  <meta property="og:title" content="${article.title.replace(/"/g, '&quot;')} — Newsroom">
  <meta property="og:description" content="${article.description.replace(/"/g, '&quot;')}">
  <meta property="og:image" content="${imageUrl}">
  <meta property="og:url" content="${canonicalUrl}">
  <meta property="og:site_name" content="Newsroom Premium Magazine">

  <!-- Twitter -->
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${article.title.replace(/"/g, '&quot;')} — Newsroom">
  <meta name="twitter:description" content="${article.description.replace(/"/g, '&quot;')}">
  <meta name="twitter:image" content="${imageUrl}">
  <meta name="twitter:url" content="${canonicalUrl}">

  <!-- Performance Preconnect -->
  <link rel="dns-prefetch" href="//images.unsplash.com">
  <link rel="preconnect" href="https://images.unsplash.com" crossorigin>

  <!-- Google Search Console Verification Placeholder -->
  <!-- <meta name="google-site-verification" content="YOUR_GSC_VERIFICATION_ID_HERE" /> -->

  <!-- Structured Data JSON-LD Schemas -->
  <script type="application/ld+json">
  ${JSON.stringify(newsArticleSchema, null, 2)}
  </script>
  <script type="application/ld+json">
  ${JSON.stringify(breadcrumbSchema, null, 2)}
  </script>
      `;

      // Inject into head
      if (html.includes("<title>Article Detail — Newsroom Journal</title>")) {
        html = html.replace("<title>Article Detail — Newsroom Journal</title>", dynamicMetaTags);
      } else {
        html = html.replace("</head>", `${dynamicMetaTags}\n</head>`);
      }
    }

    res.status(200).send(html);
  });

  // Serve static assets or mount Vite in development
  if (process.env.NODE_ENV !== "production" && viteInstance) {
    app.use(viteInstance.middlewares);
    console.log("[SERVER] Vite dev middleware loaded");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    // Serve index.html as fallback for SPA or standard routes
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("[SERVER] Production static handler loaded");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[SERVER] Premium News Magazine running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
