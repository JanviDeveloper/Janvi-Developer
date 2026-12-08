import { assetUrl } from "@/lib/assets";

export interface CaseStudyMetric {
  label: string;
  value: string;
  accent?: boolean;
}

export interface CaseStudyBlock {
  num: string;
  heading: string;
  body: string;
  caption?: string;
}

export type WorkCategory =
  | "FASHION & LIFESTYLE"
  | "CORPORATE & B2B"
  | "HEALTH & WELLNESS"
  | "CREATIVE & EVENTS"
  | "TECH & SERVICES";

export interface ProjectItem {
  id: string;
  num: string;
  title: string;
  type: string;
  category: WorkCategory;
  badge?: string;
  services: string;
  desc: string;
  tint: string;
  accentColor: string;
  tag: string;
  year: string;
  client: string;
  role: string;
  deliverables: string;
  liveUrl: string;
  domain: string;
  featured?: boolean;
  mediaKind: "carousel" | "brand" | "covers" | "phones" | "sola" | "film" | "browser";
  image: string;
  lede: string;
  metrics: CaseStudyMetric[];
  blocks: CaseStudyBlock[];
}

export interface ServiceItem {
  num: string;
  title: string;
  desc: string;
  tags: string;
  href: string;
  previewImage: string;
}

export const BRAND = {
  initials: "JJ",
  fullName: "JANVI JAVIYA",
  firstName: "Janvi",
  copyright: "© 2026 JANVI JAVIYA",
  email: "developerjanvi86@gmail.com",
  location: "India · Worldwide",
  geo: "IND 21.17N 72.83E",
  timeZone: "Asia/Kolkata",
  cityCode: "IST",
  cursorHandle: "@janvijaviya",
  socials: [
    { key: "IG", label: "@janvijaviya", href: "https://instagram.com", external: true },
    { key: "IN", label: "Janvi Javiya", href: "https://linkedin.com", external: true },
    { key: "X", label: "@janvijaviya", href: "https://x.com", external: true },
    { key: "@", label: "Write an email", href: "mailto:developerjanvi86@gmail.com", external: false },
  ],
};

export const CHAPTERS = [
  { id: "intro", num: "01", total: "08", label: "HELLO", timeSec: 0 },
  { id: "identity", num: "02", total: "08", label: "IDENTITY", timeSec: 2.2 },
  { id: "discipline", num: "03", total: "08", label: "DISCIPLINE", timeSec: 4.5 },
  { id: "work", num: "04", total: "08", label: "SELECTED WORK", timeSec: 7.0 },
  { id: "manifesto", num: "05", total: "08", label: "MANIFESTO", timeSec: 10.2 },
  { id: "services", num: "06", total: "08", label: "SERVICES", timeSec: 13.0 },
  { id: "about", num: "07", total: "08", label: "ABOUT", timeSec: 15.5 },
  { id: "contact", num: "08", total: "08", label: "CONTACT", timeSec: 18.0 },
] as const;

export const HERO_ORBIT_TOOLS = [
  { code: "FIG. 01", name: "Next.js" },
  { code: "FIG. 02", name: "WordPress" },
  { code: "FIG. 03", name: "Figma" },
  { code: "FIG. 04", name: "Shopify" },
  { code: "FIG. 05", name: "Claude" },
  { code: "FIG. 06", name: "Midjourney" },
  { code: "FIG. 07", name: "GSAP" },
  { code: "FIG. 08", name: "Framer" },
  { code: "FIG. 09", name: "Webflow" },
  { code: "FIG. 10", name: "WooCommerce" },
  { code: "FIG. 11", name: "Adobe" },
];

export const DISCIPLINE_TAGS = [
  "AI CONTENT",
  "MOTION DESIGN",
  "GRAPHIC DESIGN",
  "AI VIDEO",
  "PAID SOCIAL CREATIVES",
];

function makeProject(
  num: string,
  id: string,
  title: string,
  liveUrl: string,
  image: string,
  category: WorkCategory,
  type: string,
  services: string,
  desc: string,
  opts: {
    featured?: boolean;
    badge?: string;
    tint?: string;
    accentColor?: string;
    mediaKind?: ProjectItem["mediaKind"];
    year?: string;
    metrics?: CaseStudyMetric[];
  } = {}
): ProjectItem {
  const domain = liveUrl.replace(/^https?:\/\/(www\.)?/, "").replace(/\/.*$/, "");
  return {
    id,
    num,
    title,
    type,
    category,
    badge: opts.badge,
    services,
    desc,
    tint: opts.tint ?? "rgba(12, 8, 21, 0.995)",
    accentColor: opts.accentColor ?? "#B4A1FB",
    tag: `${domain} / live`,
    year: opts.year ?? "2025",
    client: title,
    role: "Web Design & Development",
    deliverables: services,
    liveUrl,
    domain,
    featured: opts.featured ?? false,
    mediaKind: opts.mediaKind ?? "browser",
    image: assetUrl(image),
    lede: desc,
    metrics: opts.metrics ?? [
      { label: "Status", value: "LIVE", accent: true },
      { label: "Category", value: category.split(" ")[0] },
      { label: "Platform", value: services.split(",")[0].trim().toUpperCase() },
      { label: "Performance", value: "98+" },
    ],
    blocks: [
      {
        num: `${num}.1`,
        heading: "ARCHITECTURE & VISUAL DIRECTION",
        body: `Designed and engineered ${title} around clear hierarchy, responsive mobile ergonomics, and fast conversion pathways tailored to ${type.toLowerCase()}.`,
        caption: `FIG. ${num}.1 — Live web architecture (${domain})`,
      },
      {
        num: `${num}.2`,
        heading: "PRODUCTION BUILD & LAUNCH",
        body: `Delivered end-to-end from UI layout and brand styling through responsive testing, SEO fundamentals, and live deployment at ${domain}.`,
        caption: `FIG. ${num}.2 — Production storefront & responsive system`,
      },
    ],
  };
}

export const ALL_WORK_PROJECTS: ProjectItem[] = [
  makeProject(
    "01",
    "photo-phactory-studios",
    "PHOTO PHACTORY STUDIOS",
    "https://photophactorystudios.com/",
    "/images/work/photo-phactory-studios.jpg",
    "CREATIVE & EVENTS",
    "Creative Studio Website",
    "Web Design, Portfolio UI, Motion",
    "Full-bleed visual portfolio and studio booking platform crafted for Photo Phactory Studios, showcasing commercial photography, editorial films, and studio productions.",
    {
      featured: true,
      badge: "FEATURED",
      tint: "rgba(12, 11, 13, 0.995)",
      mediaKind: "covers",
      metrics: [
        { label: "Status", value: "LIVE", accent: true },
        { label: "Focus", value: "STUDIO" },
        { label: "Galleries", value: "12+" },
        { label: "Experience", value: "EDITORIAL" },
      ],
    }
  ),
  makeProject(
    "02",
    "ethiraj-fashion",
    "ETHIRAJ FASHION",
    "https://ethirajfashion.com/",
    "/images/work/ethiraj-fashion.jpg",
    "FASHION & LIFESTYLE",
    "RFD Fabric Manufacturer",
    "E-Commerce, Brand Styling, Wholesale UI",
    "Wholesale RFD fabric and textile showcase built for Ethiraj Fashion with crisp fabric spec grids, collection navigation, and direct bulk inquiry funnels.",
    {
      featured: true,
      badge: "TEXTILE B2B",
      tint: "rgba(12, 8, 21, 0.995)",
      mediaKind: "carousel",
      metrics: [
        { label: "Status", value: "LIVE", accent: true },
        { label: "Catalog", value: "RFD FABRIC" },
        { label: "Market", value: "WHOLESALE" },
        { label: "Segment", value: "TEXTILE" },
      ],
    }
  ),
  makeProject(
    "03",
    "proshiv",
    "PROSHIV",
    "https://proshiv.com/",
    "/images/work/proshiv.png",
    "CORPORATE & B2B",
    "Elastic Manufacturer & Supplier",
    "UI/UX Design, Web Development, Branding",
    "Industrial manufacturing and B2B supply platform for Proshiv, structured around elastic textile specifications, product clarity, and fast bulk quote capture.",
    {}
  ),
  makeProject(
    "04",
    "printing-co",
    "THE PRINTINK CO.",
    "https://theprintinkco.com/",
    "/images/work/printing-co.jpg",
    "CREATIVE & EVENTS",
    "Digital Fabric Printing",
    "E-Commerce, Fabric Catalog, UI/UX",
    "Leading digital printed fabric manufacturer website for The PrintInk Co. showcasing 45,000+ meters/day custom fabric printing capabilities.",
    {}
  ),
  makeProject(
    "05",
    "bliss-psychohypnosis",
    "BLISS PSYCHOHYPNOSIS",
    "https://blisspsychohypnosis.com/",
    "/images/work/bliss-psychohypnosis.png",
    "HEALTH & WELLNESS",
    "Hypnotherapy & Psychotherapy Clinic",
    "Web Design, Booking Flow, Brand Tone",
    "Calm, trust-centered clinical therapy website for Bliss Psychohypnosis designed around accessible session booking and restorative visual pacing.",
    {}
  ),
  makeProject(
    "06",
    "bliss-drbabariya",
    "BLISS DRBABARIYA",
    "https://blissdrbabariya.com/",
    "/images/work/bliss-drbabariya.jpg",
    "HEALTH & WELLNESS",
    "Skin & Hair Treatment Clinic",
    "Healthcare UI, Appointment System, Web Dev",
    "Medical dermatology and hair care clinic platform for Dr. Babariya highlighting clinical treatments, patient trust, and consultation booking.",
    {}
  ),
  makeProject(
    "07",
    "gj-impex-new",
    "GJ IMPEX NEW",
    "https://gjimpex.in/",
    "/images/work/gj-impex-new.png",
    "CORPORATE & B2B",
    "Weighing Scale Components",
    "Corporate Web, Product Showcase, B2B Lead Gen",
    "Precision weighing scale components manufacturer and exporter site for GJ Impex built to present industrial SKUs and B2B supply capabilities cleanly.",
    {}
  ),
  makeProject(
    "08",
    "tapitara",
    "TAPITARA",
    "https://tapitara.com/",
    "/images/work/tapitara.png",
    "FASHION & LIFESTYLE",
    "Bulk Sarees Manufacturer",
    "WordPress, Brand Identity, Wholesale Store",
    "Factory-direct bulk saree manufacturing storefront for Tapitara featuring rich ethnic catalog grids and wholesale inquiry routing.",
    {}
  ),
  makeProject(
    "09",
    "vasu-dev-food-export",
    "VASU DEV FOOD EXPORT",
    "https://vasudevworldexport.com/",
    "/images/work/vasu-dev-food-export.png",
    "CORPORATE & B2B",
    "Namkeen Manufacturer & Exporter",
    "B2B Architecture, Product Catalog, Export UI",
    "International namkeen and Indian snacks export portal for Vasudev World Export highlighting packaging standards, certifications, and bulk export funnels.",
    {}
  ),
  makeProject(
    "10",
    "prismcoats",
    "PRISMCOATS",
    "https://prismcoats.com/",
    "/images/work/prismcoats.png",
    "CORPORATE & B2B",
    "Powder Coating Manufacturer",
    "Brand System, Web Design, Technical Specs",
    "Industrial powder coating colour showcase for Prismcoats pairing shade specifications with an architectural color system and instant quote requests.",
    {}
  ),
  makeProject(
    "11",
    "iwedding",
    "IWEDDING",
    "https://iweddestinations.com/",
    "/images/work/iwedding.png",
    "CREATIVE & EVENTS",
    "Destination Wedding Venues",
    "WordPress, Editorial UI, Inquiry System",
    "Luxury destination wedding planning platform for Iwed Destinations featuring palace venue galleries, curated destinations, and bespoke event inquiries.",
    {
      featured: true,
      badge: "FEATURED",
      tint: "rgba(12, 19, 14, 0.995)",
      mediaKind: "sola",
      metrics: [
        { label: "Status", value: "LIVE", accent: true },
        { label: "Sector", value: "LUXURY" },
        { label: "Platform", value: "WORDPRESS" },
        { label: "Focus", value: "VENUES" },
      ],
    }
  ),
  makeProject(
    "12",
    "sundersizers",
    "SUNDERSIZERS",
    "https://sundersizers.com/",
    "/images/work/sundersizers.png",
    "FASHION & LIFESTYLE",
    "Jacquard Saree Manufacturer",
    "WordPress, Textile Catalog, Bulk Orders",
    "Luxury Jacquard saree and fabric manufacturer platform built for Sundersizers with clean weave showcases and bulk wholesale order flows.",
    {}
  ),
  makeProject(
    "13",
    "collective",
    "COLLECTIVE",
    "https://collectiveaceglobal.com/",
    "/images/work/collective.png",
    "CORPORATE & B2B",
    "Global Business Collective",
    "Corporate Identity, Web Architecture, UI/UX",
    "Multi-vertical corporate platform for Collective Ace Global designed with modular service grids and executive visual clarity.",
    {}
  ),
  makeProject(
    "14",
    "evon-windows",
    "EVON WINDOWS",
    "https://evonwindows.com/",
    "/images/work/evon-windows.jpg",
    "CORPORATE & B2B",
    "Architectural Windows",
    "Product Showcase, Architectural UI, Web Dev",
    "Modern architectural uPVC and aluminum window systems site for Evon Windows emphasizing minimal geometry and specification clarity.",
    {}
  ),
  makeProject(
    "15",
    "vastrotsav",
    "VASTROTSAV",
    "https://vastrotsav.com/",
    "/images/work/vastrotsav.png",
    "FASHION & LIFESTYLE",
    "Ethnic Apparel E-Commerce",
    "Shopify, Collection Grids, Storefront UI",
    "Vibrant festive and traditional Indian apparel storefront for Vastrotsav uniting cultural craftsmanship with modern e-commerce checkout.",
    {}
  ),
  makeProject(
    "16",
    "dharmikshree",
    "DHARMIKSHREE",
    "https://dharmikshree.in/",
    "/images/work/dharmikshree.png",
    "TECH & SERVICES",
    "Astrologer & Vastu Consultant",
    "Brand Web, Consultation Flow, Mobile UI",
    "Spiritual guidance, astrology, and Vastu consultation platform for Dharmikshree crafted with balanced typography and structured booking.",
    {}
  ),
  makeProject(
    "17",
    "tripal-d",
    "TRIPLE D",
    "https://tripled.in/",
    "/images/work/tripal-d.jpg",
    "CORPORATE & B2B",
    "Electric Motors Manufacturer",
    "WordPress, Industrial Catalog, Export UI",
    "High-performance electric motors manufacturer, exporter, and authorised dealer platform built for Triple D with structured technical categories.",
    {}
  ),
  makeProject(
    "18",
    "smart-trade-community",
    "SMART TRADE COMMUNITY",
    "https://smarttradecommunity.com/",
    "/images/work/smart-trade-community.jpg",
    "TECH & SERVICES",
    "Forex Trading & Market Analysis",
    "Web Platform, Community UI, Conversion Design",
    "High-contrast forex trading and live market analysis hub built for Smart Trade Community featuring membership tracks and real-time curriculum.",
    {
      featured: true,
      badge: "FINTECH",
      tint: "rgba(15, 15, 18, 0.995)",
      mediaKind: "phones",
      metrics: [
        { label: "Status", value: "LIVE", accent: true },
        { label: "Platform", value: "TRADING" },
        { label: "UI System", value: "DARK / PRO" },
        { label: "Access", value: "MEMBERSHIP" },
      ],
    }
  ),
  makeProject(
    "19",
    "the-feelings-photo",
    "THE FEELINGS PHOTO",
    "https://thefeelingsphoto.com/",
    "/images/work/the-feelings-photo.jpg",
    "CREATIVE & EVENTS",
    "Wedding Photography Studio",
    "Portfolio Design, Visual Storytelling, Web Dev",
    "Candid wedding and editorial photography portfolio for The Feelings Photo designed to keep visual stories front and center.",
    {}
  ),
  makeProject(
    "20",
    "aurament-b2b",
    "AURAMENT B2B",
    "http://auramentwholesale.com/",
    "/images/work/aurament-b2b.png",
    "CORPORATE & B2B",
    "Diamond Jewellery Manufacturer",
    "Wholesale Catalog, B2B UX, Brand System",
    "Lab-grown and natural diamond jewellery B2B wholesale platform for Aurament engineered for trade buyers and clean SKU presentation.",
    {
      featured: true,
      badge: "B2B JEWELLERY",
      tint: "rgba(8, 12, 30, 0.995)",
      mediaKind: "brand",
      metrics: [
        { label: "Status", value: "LIVE", accent: true },
        { label: "Model", value: "B2B TRADE" },
        { label: "Catalog", value: "DIAMOND" },
        { label: "System", value: "BRAND + WEB" },
      ],
    }
  ),
  makeProject(
    "21",
    "sakhiya-skin-clinic",
    "SAKHIYA SKIN CLINIC",
    "https://www.sakhiyaskinclinic.com/",
    "/images/work/sakhiya-skin-clinic.png",
    "HEALTH & WELLNESS",
    "Dermatology & Aesthetic Clinics",
    "Enterprise Web, Clinic Finder, Treatment UX",
    "Comprehensive multi-city dermatology and hair loss specialist platform for Sakhiya Skin Clinic covering treatments, locations, and online booking.",
    {
      featured: true,
      badge: "FLAGSHIP",
      tint: "rgba(17, 10, 29, 0.995)",
      mediaKind: "film",
      metrics: [
        { label: "Status", value: "LIVE", accent: true },
        { label: "Scale", value: "MULTI-CITY" },
        { label: "Specialty", value: "DERMATOLOGY" },
        { label: "Booking", value: "OPTIMIZED" },
      ],
    }
  ),
  makeProject(
    "22",
    "bipinvalani",
    "BIPINVALANI",
    "https://bipinvalani.com/",
    "/images/work/bipinvalani.jpg",
    "TECH & SERVICES",
    "Digital Business Consultant",
    "Personal Brand, Editorial Layout, Web Dev",
    "Digital business consulting and growth advisory platform for Bipin Valani structured around client milestones and strategy inquiries.",
    {}
  ),
  makeProject(
    "23",
    "geetha-textile",
    "GEETHA TEXTILE",
    "https://geethatextile.com/",
    "/images/work/geetha-textile.jpg",
    "FASHION & LIFESTYLE",
    "Ethnic Wear & Co-ord Sets",
    "Textile Catalog, Corporate UI, Web Dev",
    "Indian ethnic wear and breezy co-ord sets exporter and manufacturer website for Geetha Textile highlighting vibrant collections and wholesale inquiries.",
    {}
  ),
  makeProject(
    "24",
    "theluasa",
    "THELUASA",
    "https://theluasa.com/",
    "/images/work/theluasa.jpg",
    "FASHION & LIFESTYLE",
    "Veneer & Laminate Manufacturer",
    "Brand Direction, Architectural Catalog, UI",
    "Architectural veneer and laminate manufacturer showcase for Luasa combining refined surface photography with intuitive finish browsing.",
    {}
  ),
  makeProject(
    "25",
    "urja-consulting",
    "URJA CONSULTING",
    "https://ucengineer.com/",
    "/images/work/urja-consulting.png",
    "TECH & SERVICES",
    "Solar EPC Design Company",
    "Corporate Web, Engineering Services, UI/UX",
    "Solar EPC engineering consultancy presence for UC Engineer detailing 3000+ MW design expertise, solar packages, and project inquiries.",
    {}
  ),
  makeProject(
    "26",
    "farmcut",
    "FARMCUT",
    "https://farmcut.in/",
    "/images/work/farmcut.jpg",
    "FASHION & LIFESTYLE",
    "Frozen Food & French Fries Brand",
    "D2C & B2B Web, Brand Positioning, Product UI",
    "Frozen French fries manufacturer and food brand website for Farmcut focused on product quality, bulk supply, and visual clarity.",
    {}
  ),
  makeProject(
    "27",
    "adking",
    "ADKING",
    "https://adkingpublicity.com/",
    "/images/work/adking.png",
    "CREATIVE & EVENTS",
    "Printing & Advertising Agency",
    "Agency Web, Campaign Showcase, Branding",
    "Printing and brand advertising agency site for Adking Publicity showcasing corporate merchandise, outdoor campaigns, and pan-India/UAE reach.",
    {}
  ),
  makeProject(
    "28",
    "bayun",
    "BAYUN",
    "https://bayun.in/",
    "/images/work/bayun.jpg",
    "FASHION & LIFESTYLE",
    "Apparel & Brand Label",
    "Brand Web, Product Layout, Mobile UX",
    "Contemporary digital storefront for Bayun featuring crisp collection displays, balanced typography, and smooth mobile navigation.",
    {}
  ),
  makeProject(
    "29",
    "texora-global",
    "TEXORA GLOBAL",
    "https://texoraglobal.in/",
    "/images/work/texora-global.png",
    "CORPORATE & B2B",
    "Global Textile & Trade",
    "B2B Web, Export Showcase, Brand System",
    "International textile sourcing and export website for Texora Global built around clean product lines and global partner credibility.",
    {}
  ),
  makeProject(
    "30",
    "fire-tech",
    "NIFT (FIRE TECH)",
    "https://newindiafire.com/",
    "/images/work/fire-tech.jpg",
    "CORPORATE & B2B",
    "Fire Safety Installation & AMC",
    "WordPress, Industrial Catalog, Safety Systems",
    "Fire safety engineering, installation, and AMC services platform for New India Fire Tech Pvt. Ltd. (NIFT) showcasing certified protection systems.",
    {}
  ),
  makeProject(
    "31",
    "hong-star",
    "HONG STAR",
    "https://hongstar.in/",
    "/images/work/hong-star.jpg",
    "CORPORATE & B2B",
    "Textile Embroidery Machines",
    "Web Design, Industrial Portfolio, Lead Funnel",
    "High-speed textile embroidery machine manufacturer and supplier platform for Hong Star engineered for technical specs and B2B leads.",
    {}
  ),
];

export const PROJECTS: ProjectItem[] = ALL_WORK_PROJECTS.filter((p) => p.featured);

export const MANIFESTO_TOOLS = [
  "Next.js",
  "WordPress",
  "Figma",
  "Shopify",
  "Claude",
  "Midjourney",
  "GSAP",
  "Framer",
  "Webflow",
  "WooCommerce",
  "Runway",
  "Higgsfield",
  "Magnific",
  "Tailwind",
];

export const SERVICES: ServiceItem[] = [
  {
    num: "01",
    title: "WEB DESIGN & DEV",
    desc: "Custom websites, corporate portals and high-converting digital experiences built from wireframe to launch.",
    tags: "NEXT.JS, WORDPRESS, FRAMER, WEBFLOW",
    href: "#sakhiya-skin-clinic",
    previewImage: assetUrl("/images/work/sakhiya-skin-clinic.png"),
  },
  {
    num: "02",
    title: "E-COMMERCE & SHOPIFY",
    desc: "Fashion, D2C and B2B wholesale storefronts engineered for speed, clarity and effortless checkout.",
    tags: "SHOPIFY, WOOCOMMERCE, CONVERSION UX",
    href: "#ethiraj-fashion",
    previewImage: assetUrl("/images/work/vastrotsav.png"),
  },
  {
    num: "03",
    title: "BRAND IDENTITY",
    desc: "Logos, type, colour and visual systems that keep every client brand unmistakable everywhere it shows up.",
    tags: "BRANDING, STYLING, GUIDELINES",
    href: "#aurament-b2b",
    previewImage: assetUrl("/images/work/aurament-b2b.png"),
  },
  {
    num: "04",
    title: "AI CONTENT & MOTION",
    desc: "Editorial campaign visuals, motion reels and AI-assisted production workflows finished with human taste.",
    tags: "CLAUDE, MIDJOURNEY, MOTION, EDITING",
    href: "#photo-phactory-studios",
    previewImage: assetUrl("/images/work/photo-phactory-studios.jpg"),
  },
  {
    num: "05",
    title: "B2B & CLINIC SYSTEMS",
    desc: "Multi-city clinic platforms, export catalogs and lead funnels built for real-world scale.",
    tags: "WORDPRESS, SEO, LEAD ARCHITECTURE",
    href: "#smart-trade-community",
    previewImage: assetUrl("/images/work/iwedding.png"),
  },
];

export const STACK_TOOLS = [
  { name: "Next.js", short: "NX" },
  { name: "WordPress", short: "WP" },
  { name: "Shopify", short: "SH" },
  { name: "Figma", short: "FG" },
  { name: "Claude", short: "CL" },
  { name: "Midjourney", short: "MJ" },
  { name: "GSAP", short: "GS" },
  { name: "Framer", short: "FR" },
  { name: "Webflow", short: "WF" },
  { name: "WooCommerce", short: "WC" },
  { name: "Adobe", short: "AD" },
  { name: "Tailwind", short: "TW" },
];

export const EXPERIENCE = [
  { period: "2024 – Present", org: "31+ Live Client Websites", role: "WordPress & CMS Development" },
  { period: "2024 – Present", org: "B2B & Business Platforms", role: "Custom Website Development" },
  { period: "2024 – Present", org: "E-Commerce & Online Stores", role: "WooCommerce & Shopify Development" },
  { period: "2023 – Present", org: "Creative Web Projects", role: "UI/UX & Visual Design" },
];

export const ABOUT_DISCIPLINES = [
  "WordPress Development",
  "Custom Theme & Layout Development",
  "Elementor & CMS Solutions",
  "WooCommerce & Shopify",
  "B2B & Business Websites",
  "UI/UX & Responsive Design",
  "Website Speed & SEO Optimization",
  "Technical Management & Client Coordination",
];

export const ABOUT_TOOLS = [
  "WordPress",
  "Elementor",
  "WooCommerce",
  "Shopify",
  "Figma",
  "HTML5",
  "CSS3",
  "JavaScript",
  "PHP",
  "MySQL",
  "Adobe Photoshop",
  "Adobe Illustrator",
  "Rank Math SEO",
  "LiteSpeed Cache",
];

export const ABOUT_LOOP_ITEMS = [
  "WEBSITES THAT CONVERT",
  "IDEAS INTO REALITY",
  "COMPLEXITY LOOK SIMPLE",
  "EVERY PIXEL MATTER",
  "DIGITAL EXPERIENCES THAT LAST",
];

export const CONTACT_MARQUEE_ITEMS = [
  "WORDPRESS DEVELOPMENT",
  "CUSTOM WEBSITE BUILDS",
  "ELEMENTOR EXPERTISE",
  "WOOCOMMERCE",
  "SHOPIFY DEVELOPMENT",
  "B2B WEBSITES",
  "UI/UX DESIGN",
  "RESPONSIVE DEVELOPMENT",
  "SEO OPTIMIZATION",
  "WEBSITE PERFORMANCE",
  "CLIENT MANAGEMENT",
  "PROJECT LEADERSHIP",
  "CLEAN CODE",
  "CREATIVE THINKING",
];

export const CONTACT_ROLES = [
  "Website design & build",
  "Shopify & E-commerce",
  "WordPress platforms",
  "B2B & clinic portals",
  "Brand identity",
  "AI creative workflows",
];
