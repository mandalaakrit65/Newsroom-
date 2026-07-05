// api.js - NewsAPI Proxy Interface & State Controller

const API_CACHE = new Map();
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes cache

// Hardcoded safe fallback key for direct-to-newsapi queries if proxy is not hosted
const CLIENT_NEWS_API_KEY = "a96f0f5c8ecb461e9c053e028a4a0ec4";

// High-fidelity client-side fallback mock database
const MOCK_ARTICLES = {
  general: [
    {
      source: { id: "guardian", name: "The Guardian" },
      author: "Helena Vance",
      title: "Global Summit Agrees on Historic Biodiversity Protection Compact",
      description: "In an unprecedented diplomatic breakthrough, representatives from over 140 nations have signed the Green Horizon Accords, pledging 30% of land and oceans to protection.",
      url: "https://example.com/summit-biodiversity",
      urlToImage: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?q=80&w=1200&auto=format&fit=crop",
      publishedAt: "2026-07-05T10:30:00Z",
      content: "Delegates at the UN Biodiversity Conference erupted into cheers late last night as the final gavel fell on the Green Horizon Accords. The treaty, which has been in negotiation for more than four years, commits signatory nations to protecting 30% of their terrestrial and marine territories by the year 2030. Economists estimate the transition will unlock $4.2 trillion in green financing and sustainable tourism opportunities over the next decade."
    },
    {
      source: { id: "reuters", name: "Reuters" },
      author: "Marcus Vance",
      title: "Urban Architecture shifts toward Subterranean Infrastructure to Combat Heatwaves",
      description: "As record temperatures continue to challenge metropolitan areas, city planners are looking downward, designing elegant underground cooling plazas and retail walkaways.",
      url: "https://example.com/urban-cooling-subterranean",
      urlToImage: "https://images.unsplash.com/photo-1519501025264-65ba15a82390?q=80&w=1200&auto=format&fit=crop",
      publishedAt: "2026-07-04T15:45:00Z",
      content: "Metropolises across Southern Europe and Central Asia are breaking ground on the 'Under-City Movement'. Instead of traditional skyscrapers which absorb and amplify solar radiation, new designs incorporate deep underground gardens, natural ventilation corridors, and geothermal cooling sinks. Early test cases in Madrid and Tokyo show a remarkable 12°C temperature drop compared to surface levels."
    },
    {
      source: { id: "bbc", name: "BBC News" },
      author: "Edward Thorne",
      title: "Archeologists Unearth Intact Bronze Age Library in the Aegean Sea",
      description: "In what is being hailed as the discovery of the century, a team of marine archeologists has found an underwater archive containing clay tablets with unknown script.",
      url: "https://example.com/bronze-age-library-aegean",
      urlToImage: "https://images.unsplash.com/photo-1447069387593-a5de0862481e?q=80&w=1200&auto=format&fit=crop",
      publishedAt: "2026-07-04T08:15:00Z",
      content: "The Aegean Deep Sea Expedition has stunned the historic community with images of an incredibly preserved Bronze Age structure submerged off the coast of Naxos. The chambers contain hundreds of neatly categorized clay tablets, sealed in volcanic ash. Initial analyses indicate the tablets may contain commercial ledgers, poetry, and diplomatic correspondence predating the Homeric eras."
    }
  ],
  technology: [
    {
      source: { id: "techcrunch", name: "TechCrunch" },
      author: "Elena Rostova",
      title: "The Next Frontier: Quantum Silicon Reaches Room-Temperature Coherence",
      description: "A breakthrough in solid-state quantum computing has demonstrated stable qubit coherence inside standard silicon chips at room temperature, making standard desktop integration possible.",
      url: "https://example.com/quantum-coherence-silicon",
      urlToImage: "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?q=80&w=1200&auto=format&fit=crop",
      publishedAt: "2026-07-05T12:00:00Z",
      content: "Researchers at the Palo Alto Quantum Consortium have shattered a major engineering barrier. By doping standard silicon wafers with a specific crystalline isotope of carbon, they achieved room-temperature quantum coherence in silicon qubits for over 45 minutes. This marks the transition of quantum computing from massive liquid-helium labs into consumer electronics manufacturing facilities."
    },
    {
      source: { id: "the-verge", name: "The Verge" },
      author: "Liam Chen",
      title: "Vivid Reality releases HoloGlasses Air, Blurring Physical and Virtual Canvas",
      description: "With a minimalist frame weighing just 42 grams, the new HoloGlasses Air promise true optical waveguide holographic overlays that look identical to physical objects.",
      url: "https://example.com/holo-glasses-air-review",
      urlToImage: "https://images.unsplash.com/photo-1478416876547-98ec9c0d85b9?q=80&w=1200&auto=format&fit=crop",
      publishedAt: "2026-07-05T07:20:00Z",
      content: "For years, smart glasses have been plagued by bulkiness and low battery life. Vivid Reality's new HoloGlasses Air completely change the paradigm. Driven by an ultra-low power neuromorphic co-processor, the glasses projection is entirely ambient, adjusting to real-time ambient lighting and creating three-dimensional tactile interfaces that lock directly onto physical tabletops."
    },
    {
      source: { id: "wired", name: "Wired" },
      author: "Gemma Foster",
      title: "The Silent Evolution of Localized AI Models Running on Micro-Watt Batteries",
      description: "As cloud server bandwidth fees rise, a quiet movement towards ultra-efficient on-device generative AI models is transforming smart appliances and IoT sensors.",
      url: "https://example.com/localized-ai-microwatt-sensors",
      urlToImage: "https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=1200&auto=format&fit=crop",
      publishedAt: "2026-07-03T14:10:00Z",
      content: "The future of artificial intelligence isn't just massive server farms in the Arctic. It is tiny, localized networks running on standard lithium coin-cell batteries for decades. The latest 'TinyML' frameworks allow smart soil sensors, health monitors, and even home security systems to perform advanced analytical tasks without transferring a single byte of personal data into the cloud."
    }
  ],
  business: [
    {
      source: { id: "bloomberg", name: "Bloomberg" },
      author: "Samantha Sterling",
      title: "Green Capital Outflows Outpace Traditional Fossil Investments for First Time",
      description: "Global capital markets have officially tipped. Sustainable energy infrastructure and electric heavy transit initiatives attracted $1.8 trillion in venture capital and sovereign debt.",
      url: "https://example.com/green-capital-outflow-record",
      urlToImage: "https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?q=80&w=1200&auto=format&fit=crop",
      publishedAt: "2026-07-05T09:00:00Z",
      content: "According to Bloomberg's annual Capital Allocation Indices, the green energy, carbon-capture, and circular agriculture sectors represented 56% of all institutional capital flows in the last fiscal year. Major pension funds in Norway, Canada, and Japan have systematically unwound their remaining carbon-heavy portfolios, driving valuation multiples for renewable materials to historic highs."
    },
    {
      source: { id: "wsj", name: "Wall Street Journal" },
      author: "Jonathan Pierce",
      title: "The Rise of Micro-Conglomerates: Five-Person Startups with Billion-Dollar Valuations",
      description: "Leveraging custom autonomous agent workflows, small expert teams are executing complex engineering, logistics, and marketing tasks that once required thousands of workers.",
      url: "https://example.com/micro-conglomerates-billion-dollar-startups",
      urlToImage: "https://images.unsplash.com/photo-1556761175-5973dc0f32e7?q=80&w=1200&auto=format&fit=crop",
      publishedAt: "2026-07-04T11:50:00Z",
      content: "A seismic shift is occurring in corporate valuations. Traditional economies of scale are being upended by agile micro-conglomerates. Driven by robust AI toolchains, a single product engineer, one designer, and three business specialists can manage global supply chains, target multi-region audiences, and generate nine-figure profits with virtually zero traditional operating overhead."
    },
    {
      source: { id: "ft", name: "Financial Times" },
      author: "Alistair Macleod",
      title: "Sovereign Bonds Face New Yield Realities Amid De-dollarization Trends",
      description: "Central banks are adjusting reserve assets as regional trade alliances establish alternative digital settlement standards for commodities like lithium, copper, and hydrogen.",
      url: "https://example.com/sovereign-bonds-reserve-currencies",
      urlToImage: "https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?q=80&w=1200&auto=format&fit=crop",
      publishedAt: "2026-07-03T16:00:00Z",
      content: "The landscape of international reserves is undergoing a structural transition. Emerging economies are increasingly denominating bilateral contracts in local digital currencies. In response, sovereign bond yields are exhibiting higher volatility, prompting institutional treasury houses to shift towards commodity-backed indices and digital settlement certificates."
    }
  ],
  sports: [
    {
      source: { id: "espn", name: "ESPN" },
      author: "Rohan Patel",
      title: "Apex Athletics League Unveils Fully Kinetic Eco-Stadium in Munich",
      description: "The newly constructed Allianz Green Arena produces 120% of its required electricity entirely from spectator footwork, kinetic seats, and overhead thermal capturing glass.",
      url: "https://example.com/eco-stadium-munich",
      urlToImage: "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?q=80&w=1200&auto=format&fit=crop",
      publishedAt: "2026-07-05T06:15:00Z",
      content: "Sports and engineering have merged to create a masterpiece. Allianz Green Arena in Munich opened its doors today for the European Athletics Championship. Every tile in the concourse is a piezoelectric harvester, collecting energy as fans walk, jump, and celebrate. The arena also pipes excess heat from the crowd into geothermal cells that heat local municipal buildings during winter."
    },
    {
      source: { id: "the-athletic", name: "The Athletic" },
      author: "Chloe Henderson",
      title: "Formula-E Champions Transition Fully to Bio-Synthesized Fuel Cells",
      description: "The International Racing Federation has confirmed that from the upcoming season, all electric-hybrid classes will rely on sustainable plant-derived algae fuel blocks.",
      url: "https://example.com/formula-e-algae-fuel-cells",
      urlToImage: "https://images.unsplash.com/photo-1511919884226-fd3cad34687c?q=80&w=1200&auto=format&fit=crop",
      publishedAt: "2026-07-04T18:30:00Z",
      content: "Formula motorsport is speeding into a carbon-negative future. In a press briefing in London, racing officials demonstrated a proprietary bio-synthesized fuel cell derived from marine algae that outputs zero greenhouse gases. Tests indicate the engines are not only cleaner but deliver a 15% boost in acceleration and instant torque, exciting racing enthusiasts worldwide."
    }
  ],
  entertainment: [
    {
      source: { id: "variety", name: "Variety" },
      author: "Julianne Moore",
      title: "Immersive Neural Theatre 'The Dream Weaver' Sweeps the Venice Biennale",
      description: "Combining real-time biometric loops with live symphonic composition, the interactive theatrical piece changes its narrative dynamically based on the audience's collective heart rate.",
      url: "https://example.com/neural-theatre-venice-biennale",
      urlToImage: "https://images.unsplash.com/photo-1514306191717-452ec28c7814?q=80&w=1200&auto=format&fit=crop",
      publishedAt: "2026-07-05T11:00:00Z",
      content: "Venice witnessed the birth of a new artistic medium last night. In 'The Dream Weaver', theatre-goers wear lightweight, woven wristbands that measure pulse, skin conductance, and breathing rate. The central orchestral synthesizer adjusts its key, tempo, and lighting cues in real time, shifting the actors' choreography and storyline to evoke deeper resonance based on collective emotional flow."
    },
    {
      source: { id: "hollywood-reporter", name: "Hollywood Reporter" },
      author: "Damien Thorne",
      title: "Indie Filmmaker Uses Neurally Guided Sound Design for Award-Winning Horror 'Shatter'",
      description: "By integrating ultrasonic frequencies that trigger evolutionary fear responses directly into the audio mix, the film has achieved unprecedented immersion in theatres.",
      url: "https://example.com/shatter-horror-ultrasonic-sound-design",
      urlToImage: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=1200&auto=format&fit=crop",
      publishedAt: "2026-07-04T14:20:00Z",
      content: "Sound is 50% of the cinema, but 'Shatter' makes it the main protagonist. The sound designers of this psychological horror used specialized speakers to project infrasound—vibrations below the human threshold of hearing. While the audience can't consciously detect the sound, it induces a physical sensation of coldness, heightened focus, and slight apprehension, making it an intensely physiological cinematic trip."
    }
  ],
  science: [
    {
      source: { id: "nasa", name: "NASA Science" },
      author: "Dr. Arthur Pendelton",
      title: "James Webb Telescope Detects Strong Biomarkers in Atmosphere of Earth-Sized Exoplanet",
      description: "Observations of exoplanet Kepler-186f have revealed clear spectral absorption peaks corresponding to atmospheric dimethyl sulfide and complex water vapor bands.",
      url: "https://example.com/exoplanet-biomarkers-jwst",
      urlToImage: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=1200&auto=format&fit=crop",
      publishedAt: "2026-07-05T08:00:00Z",
      content: "In a discovery that could answer the age-old question of whether we are alone, astrophysicists have discovered a high concentration of dimethyl sulfide (DMS) in the atmosphere of Kepler-186f, an Earth-sized planet orbiting in the habitable zone of an M-dwarf star. On Earth, DMS is only produced by living marine organisms, specifically phytoplankton. Follow-up deep spectrographic scans are already being scheduled."
    },
    {
      source: { id: "nature", name: "Nature Journal" },
      author: "Dr. Clara Oswald",
      title: "Geneticists Successfully Rewind Cellular Age in Mammalian Tissue by 40%",
      description: "Using a modified Yamanaka-factor protocol delivered via targeted lipid nanoparticles, researchers have restored biological vigor and repaired cognitive elasticity in test subjects.",
      url: "https://example.com/mammalian-cellular-age-reversal",
      urlToImage: "https://images.unsplash.com/photo-1532187863486-abf9d39d66e8?q=80&w=1200&auto=format&fit=crop",
      publishedAt: "2026-07-04T10:15:00Z",
      content: "A landmark paper published in Nature outlines a safe, non-toxic protocol for turning back the biological clock. Rather than changing the DNA sequence, the therapy resets the epigenetic markers that degrade with age. In test subjects, liver, muscular, and cardiovascular tissue returned to their optimal youthful functions, and damaged visual nerves were completely regenerated within three weeks."
    }
  ],
  health: [
    {
      source: { id: "nih", name: "National Institutes of Health" },
      author: "Dr. Fiona Gallagher",
      title: "Targeted Cancer Nanobots Clear Stage IV Metastases in Clinical Trials",
      description: "A clinical trial involving magnetic DNA nanobots has shown a 94% success rate in seeking out, isolating, and starving blood supply to solid tumors without damaging healthy cells.",
      url: "https://example.com/cancer-nanobots-clinical-trials",
      urlToImage: "https://images.unsplash.com/photo-1530026405186-ed1ea0ac7a63?q=80&w=1200&auto=format&fit=crop",
      publishedAt: "2026-07-05T05:00:00Z",
      content: "The war on cancer has entered the nanoscale. Researchers announced the results of Phase II clinical trials of DNA origami nanorobots. These programmed structures travel through the bloodstream, locate specific tumor cell proteins, and release a highly concentrated localized coagulant. This starves the tumor of oxygen and nutrients, leading to rapid tumor death within 48 hours, with zero systemic chemotherapy side effects."
    }
  ],
  politics: [
    {
      source: { id: "politico", name: "Politico" },
      author: "Daniel Ryle",
      title: "Coalition of States Launches 'Digital Democracy' Blockchain Voting Pilot",
      description: "To combat voter suppression and secure absolute tally integrity, three European nations are launching decentralized voter registry pilots for national referendums.",
      url: "https://example.com/digital-democracy-blockchain-voting",
      urlToImage: "https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?q=80&w=1200&auto=format&fit=crop",
      publishedAt: "2026-07-05T13:45:00Z",
      content: "Decentralization is moving into the legislative halls. A new coalition has announced a cryptographically secure, open-source voter ledger. The system assigns a unique, non-custodial digital credential to registered citizens. This allows secure voting from mobile devices with zero danger of database tampering, foreign intervention, or double-counting, redefining modern democratic accessibility."
    }
  ],
  crypto: [
    {
      source: { id: "coindesk", name: "CoinDesk" },
      author: "Vitaly Nakamoto",
      title: "Global Liquidity Index Hits Record Highs as Ethereum Gasless L3s Scale",
      description: "With zero-knowledge rollups reducing transactions costs to fractions of a cent, decentralized commerce volume has reached parity with traditional merchant card schemes.",
      url: "https://example.com/global-liquidity-gasless-layer3s",
      urlToImage: "https://images.unsplash.com/photo-1621761191319-c6fb62004040?q=80&w=1200&auto=format&fit=crop",
      publishedAt: "2026-07-05T09:30:00Z",
      content: "Blockchain scalability has achieved its end-state. The introduction of unified gasless Layer-3 coordination layers has merged isolated liquidity pools. Real-time shopping, streaming micropayments, and international remittance are now fully settled in seconds with negligible computational fees, pushing crypto from speculative investment into everyday utility infrastructure."
    }
  ],
  finance: [
    {
      source: { id: "bloomberg", name: "Bloomberg" },
      author: "Reginald Price",
      title: "Autonomous Central Bank Reserves Outperform Traditional Portfolios",
      description: "Sovereign investment funds driven by algorithmic risk-mitigation layers have weathered global trade frictions, yielding an average 14.8% annualized net return.",
      url: "https://example.com/autonomous-sovereign-wealth-reserves",
      urlToImage: "https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?q=80&w=1200&auto=format&fit=crop",
      publishedAt: "2026-07-05T11:45:00Z",
      content: "Traditional asset management is being systematically outpaced by machine intelligence. A report by the IMF reveals that sovereign wealth funds utilizing machine learning frameworks for real-time hedging, sector rotations, and geopolitical sentiment indexing have generated double-digit yields, significantly outpacing classical active human funds over a five-year period."
    }
  ]
};

// Local mock retriever mirroring server-side mockNews logic
function getMockArticles(category = "general", query = "") {
  const normCategory = category.toLowerCase().trim();
  let articles = [];

  if (normCategory === "all" || normCategory === "" || normCategory === "general") {
    // Combine general, tech, and business
    articles = [...MOCK_ARTICLES.general, ...MOCK_ARTICLES.technology, ...MOCK_ARTICLES.business];
  } else if (MOCK_ARTICLES[normCategory]) {
    articles = MOCK_ARTICLES[normCategory];
  } else {
    articles = MOCK_ARTICLES.general;
  }

  if (query) {
    const q = query.toLowerCase();
    articles = articles.filter(a =>
      a.title.toLowerCase().includes(q) ||
      a.description.toLowerCase().includes(q) ||
      a.content.toLowerCase().includes(q)
    );
  }

  return {
    status: "ok",
    articles: articles
  };
}

// Custom fetch with automatic caching and 3-tier fallback architecture:
// Tier 1: Express Server Secure proxy (/api/news)
// Tier 2: Direct client-side fetch to NewsAPI (if hosted on a static provider like Netlify with custom key/CORS support)
// Tier 3: Pure offline/static mock news database fallback (always succeeds)
async function fetchNews(params = {}) {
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

  // TIER 1: Try local Express proxy first
  const endpointUrl = `/api/news?${query.toString()}`;
  console.log("[API TIER-1] Fetching from Express proxy:", endpointUrl);

  try {
    const response = await fetch(endpointUrl);
    if (!response.ok) {
      throw new Error(`Proxy returned status ${response.status}`);
    }
    const data = await response.json();
    if (data && data.status === "ok") {
      API_CACHE.set(cacheKey, { timestamp: Date.now(), data: data });
      return data;
    }
    throw new Error(data.message || "Proxy response status not ok");
  } catch (proxyError) {
    console.warn("[API TIER-1] Proxy fetch failed. Attempting Tier-2 (Direct NewsAPI Client Call)...", proxyError);
    
    // TIER 2: Try direct NewsAPI call from the client using the active API Key
    try {
      const endpoint = params.endpoint || "top-headlines";
      const directParams = new URLSearchParams();
      directParams.append("apiKey", CLIENT_NEWS_API_KEY);
      
      // Append original search params, filtering out our proxy-only variables
      for (const [key, val] of Object.entries(params)) {
        if (key !== "endpoint" && val !== undefined && val !== null && val !== "") {
          directParams.append(key, String(val));
        }
      }

      const directUrl = `https://newsapi.org/v2/${endpoint}?${directParams.toString()}`;
      console.log("[API TIER-2] Calling NewsAPI directly:", directUrl);

      const directResponse = await fetch(directUrl);
      if (!directResponse.ok) {
        throw new Error(`Direct NewsAPI call returned status ${directResponse.status}`);
      }
      
      const directData = await directResponse.json();
      if (directData && directData.status === "ok") {
        console.log("[API TIER-2] Direct fetch succeeded!");
        API_CACHE.set(cacheKey, { timestamp: Date.now(), data: directData });
        return directData;
      }
      throw new Error(directData.message || "Direct response status not ok");
    } catch (directError) {
      console.warn("[API TIER-2] Direct call failed (likely CORS on free plan or invalid key). Falling back to Tier-3 (Client Mock)...", directError);
      
      // TIER 3: Local mock fallback
      const mockData = getMockArticles(params.category || "", params.q || "");
      console.log("[API TIER-3] Serving curated static fallback articles: ", mockData.articles.length);
      return mockData;
    }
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
    // Try Tier-1 API route
    const response = await fetch(`/api/article/${slug}`);
    if (response.ok) {
      const data = await response.json();
      if (data && data.status === "ok") {
        return data.article;
      }
    }
  } catch (e) {
    console.warn("[API] Failed to fetch article by slug from server. Trying client mock...", e);
  }

  // Fallback slug search inside local Mock Database
  for (const category of Object.values(MOCK_ARTICLES)) {
    const found = category.find(a => slugify(a.title) === slug);
    if (found) {
      console.log("[API] Resolved slug successfully from client mock database:", slug);
      return found;
    }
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
