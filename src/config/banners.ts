export interface HomepageBannerSlide {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  imageUrl: string | null;
  theme: "navy_gold" | "emerald_gold" | "slate_bronze";
  isActive: boolean;
}

export interface HomepageBannerSettings {
  enabled: boolean;
  slides: HomepageBannerSlide[];
}

export const DEFAULT_HOMEPAGE_BANNERS: HomepageBannerSettings = {
  enabled: true,
  slides: [
    {
      id: "slide-free-listing",
      badge: "FREE LISTING • 0% BROKERAGE",
      title: "List Any Property Free — Zero Brokerage from Sellers",
      subtitle:
        "Anyone can post residential, commercial, or plot listings at zero cost. No brokerage charged from the lister.",
      ctaLabel: "List Property Free",
      ctaHref: "/register?role=owner",
      imageUrl: "/banners/slide-1.jpg?v=2",
      theme: "navy_gold",
      isActive: true,
    },
    {
      id: "slide-free-requirement",
      badge: "FREE REQUIREMENT MATCH",
      title: "Post Your Requirement Free — We Find the Right Match",
      subtitle:
        "Share your budget and preferred area once, and our team + smart matching engine bring verified options to you.",
      ctaLabel: "Post Requirement",
      ctaHref: "/register?role=buyer",
      imageUrl: "/banners/slide-2.jpg?v=2",
      theme: "slate_bronze",
      isActive: true,
    },
    {
      id: "slide-tenant-50",
      badge: "TENANT SPECIAL",
      title: "50% Brokerage for Tenants (Up to ₹8,000 Budget)",
      subtitle:
        "Transparent and pocket-friendly rental support — only 50% brokerage for tenant budgets up to ₹8,000.",
      ctaLabel: "Explore Rentals",
      ctaHref: "/rent",
      imageUrl: "/banners/slide-3.jpg?v=2",
      theme: "emerald_gold",
      isActive: true,
    },
    {
      id: "slide-referrer-earn",
      badge: "EARN EXTRA INCOME",
      title: "Post Property Leads & Earn Commission",
      subtitle:
        "Know someone selling or renting? Submit their property details in 2 minutes and earn on every closed deal.",
      ctaLabel: "Start Referring",
      ctaHref: "/register?role=broker",
      imageUrl: "/banners/slide-4.jpg?v=2",
      theme: "navy_gold",
      isActive: true,
    },
    {
      id: "slide-broker-network",
      badge: "BROKER NETWORK",
      title: "Growing a Trusted Network for Brokers",
      subtitle:
        "Collaborate on verified inventory, matched requirements, and clear 50/50 or 3-party brokerage splits.",
      ctaLabel: "Join Broker Network",
      ctaHref: "/register?role=broker",
      imageUrl: "/banners/slide-5.jpg?v=2",
      theme: "slate_bronze",
      isActive: true,
    },
    {
      id: "slide-privacy-ai",
      badge: "PRIVACY + REX AI",
      title: "Zero Spam Calls • Search or List by Voice",
      subtitle:
        "Your phone number and exact address stay hidden from the public. Use REX AI in English, Hindi, or Gujarati anytime.",
      ctaLabel: "How It Works",
      ctaHref: "/how-it-works",
      imageUrl: "/banners/slide-6.jpg?v=2",
      theme: "emerald_gold",
      isActive: true,
    },
  ],
};

const DEFAULT_SLIDES_BY_ID = new Map(
  DEFAULT_HOMEPAGE_BANNERS.slides.map((s) => [s.id, s])
);

export function resolveHomepageBannerSettings(
  raw: Partial<HomepageBannerSettings> | null | undefined
): HomepageBannerSettings {
  if (!raw || !Array.isArray(raw.slides)) {
    return DEFAULT_HOMEPAGE_BANNERS;
  }

  return {
    enabled: typeof raw.enabled === "boolean" ? raw.enabled : true,
    slides: raw.slides.map((slide) => {
      const fallback = DEFAULT_SLIDES_BY_ID.get(slide.id);
      let imageUrl = slide.imageUrl || fallback?.imageUrl || null;
      if (imageUrl && /^\/banners\/slide-\d+\.jpg$/.test(imageUrl)) {
        imageUrl = `${imageUrl}?v=2`;
      }
      return {
        ...slide,
        imageUrl,
      };
    }),
  };
}
