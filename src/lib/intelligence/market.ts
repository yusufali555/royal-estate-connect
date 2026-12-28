export interface IntelPropertyRow {
  id: string;
  public_listing_id?: string | null;
  title?: string | null;
  city: string;
  locality: string;
  intent: "sale" | "rent";
  asking_price: number;
  carpet_area_sqft: number | null;
  plot_area_sq_yd: number | null;
  status: string;
  created_at: string;
  published_at: string | null;
  updated_at: string;
}

export interface PriceOutlierAlert {
  id: string;
  publicListingId: string;
  title: string;
  city: string;
  locality: string;
  intent: "sale" | "rent";
  status: string;
  askingPrice: number;
  localityAvg: number;
  percentDiff: number;
  direction: "too_high" | "too_low";
  metricLabel: "₹/sq.ft." | "₹/sq.yd." | "Asking Price";
  reason: string;
}

export interface IntelRequirementRow {
  preferred_city: string;
  preferred_locality: string | null;
  intent: "sale" | "rent";
  budget_max: number;
  status: string;
  property_category?: string | null;
  bedrooms?: number | null;
  min_area_sqft?: number | null;
}

export interface DemandShareItem {
  label: string;
  count: number;
  percent: number;
}

export interface BuilderDemandReport {
  key: string;
  city: string;
  locality: string;
  totalReqs: number;
  buyerReqs: number;
  tenantReqs: number;
  avgRequestedSqFt: number | null;
  topConfigurations: DemandShareItem[];
  saleBudgetBrackets: DemandShareItem[];
  rentBudgetBrackets: DemandShareItem[];
}

export interface IntelActivityRow {
  property_id: string | null;
}

export interface IntelDealRow {
  property_id: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface LocalityIntelligence {
  key: string;
  city: string;
  locality: string;
  activeSaleCount: number;
  activeRentCount: number;
  saleAvgPrice: number | null;
  saleMinPrice: number | null;
  saleMaxPrice: number | null;
  saleAvgPerSqFt: number | null;
  saleAvgPerSqYd: number | null;
  saleTrendPct: number | null;
  rentAvgPrice: number | null;
  rentMinPrice: number | null;
  rentMaxPrice: number | null;
  rentAvgPerSqFt: number | null;
  rentTrendPct: number | null;
  buyerReqCount: number;
  tenantReqCount: number;
  totalReqCount: number;
  avgBuyerBudgetMax: number | null;
  avgTenantBudgetMax: number | null;
  enquiriesCount: number;
  siteVisitsCount: number;
  likesCount: number;
  demandScore: number;
  supplyGap: number;
  closedDealsCount: number;
  avgDaysToClose: number | null;
}

function normalizePlace(city: string | null | undefined, locality: string | null | undefined) {
  const c = (city || "Ahmedabad").trim();
  const l = (locality || "General").trim();
  return {
    key: `${c.toLowerCase()}::${l.toLowerCase()}`,
    city: c,
    locality: l,
  };
}

interface WeightedSample {
  value: number;
  weight: number;
  isRecent: boolean;
}

const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;
const ONE_EIGHTY_DAYS_MS = 180 * 24 * 60 * 60 * 1000;

function getRecencyMeta(isoDate: string, nowMs: number): { weight: number; isRecent: boolean } {
  const ts = new Date(isoDate).getTime();
  if (!Number.isFinite(ts)) return { weight: 1, isRecent: false };
  const ageMs = Math.max(0, nowMs - ts);
  if (ageMs <= NINETY_DAYS_MS) return { weight: 3, isRecent: true };
  if (ageMs <= ONE_EIGHTY_DAYS_MS) return { weight: 2, isRecent: false };
  return { weight: 1, isRecent: false };
}

function avg(nums: number[]): number | null {
  if (nums.length === 0) return null;
  return Math.round(nums.reduce((s, n) => s + n, 0) / nums.length);
}

function weightedAvg(samples: WeightedSample[]): number | null {
  if (samples.length === 0) return null;
  let totalWeight = 0;
  let weightedSum = 0;
  for (const s of samples) {
    weightedSum += s.value * s.weight;
    totalWeight += s.weight;
  }
  if (totalWeight <= 0) return null;
  return Math.round(weightedSum / totalWeight);
}

function computeTrendPct(samples: WeightedSample[]): number | null {
  const recent = samples.filter((s) => s.isRecent).map((s) => s.value);
  const older = samples.filter((s) => !s.isRecent).map((s) => s.value);
  const recentAvg = avg(recent);
  const olderAvg = avg(older);
  if (!recentAvg || !olderAvg || olderAvg <= 0) return null;
  return Math.round(((recentAvg - olderAvg) / olderAvg) * 100);
}

export function buildLocalityIntelligence(input: {
  properties: IntelPropertyRow[];
  requirements: IntelRequirementRow[];
  enquiries: IntelActivityRow[];
  siteVisits: IntelActivityRow[];
  likes: IntelActivityRow[];
  deals: IntelDealRow[];
  nowMs?: number;
}): LocalityIntelligence[] {
  const nowMs = input.nowMs ?? Date.now();
  const propById = new Map<string, IntelPropertyRow>();
  for (const p of input.properties) {
    propById.set(p.id, p);
  }

  interface Bucket {
    key: string;
    city: string;
    locality: string;
    salePrices: WeightedSample[];
    salePerSqFt: WeightedSample[];
    salePerSqYd: WeightedSample[];
    rentPrices: WeightedSample[];
    rentPerSqFt: WeightedSample[];
    activeSaleCount: number;
    activeRentCount: number;
    buyerReqCount: number;
    tenantReqCount: number;
    buyerBudgets: number[];
    tenantBudgets: number[];
    enquiriesCount: number;
    siteVisitsCount: number;
    likesCount: number;
    closeDurationsDays: number[];
    closedDealsCount: number;
  }

  const buckets = new Map<string, Bucket>();

  function getBucket(city: string | null | undefined, locality: string | null | undefined): Bucket {
    const norm = normalizePlace(city, locality);
    let b = buckets.get(norm.key);
    if (!b) {
      b = {
        key: norm.key,
        city: norm.city,
        locality: norm.locality,
        salePrices: [],
        salePerSqFt: [],
        salePerSqYd: [],
        rentPrices: [],
        rentPerSqFt: [],
        activeSaleCount: 0,
        activeRentCount: 0,
        buyerReqCount: 0,
        tenantReqCount: 0,
        buyerBudgets: [],
        tenantBudgets: [],
        enquiriesCount: 0,
        siteVisitsCount: 0,
        likesCount: 0,
        closeDurationsDays: [],
        closedDealsCount: 0,
      };
      buckets.set(norm.key, b);
    }
    return b;
  }

  for (const p of input.properties) {
    const b = getBucket(p.city, p.locality);
    const price = Number(p.asking_price || 0);
    const recency = getRecencyMeta(p.published_at || p.created_at, nowMs);
    if (price > 0) {
      if (p.intent === "sale") {
        b.salePrices.push({ value: price, ...recency });
        if (p.carpet_area_sqft && p.carpet_area_sqft > 0) {
          b.salePerSqFt.push({
            value: price / Number(p.carpet_area_sqft),
            ...recency,
          });
        }
        if (p.plot_area_sq_yd && p.plot_area_sq_yd > 0) {
          b.salePerSqYd.push({
            value: price / Number(p.plot_area_sq_yd),
            ...recency,
          });
        }
      } else {
        b.rentPrices.push({ value: price, ...recency });
        if (p.carpet_area_sqft && p.carpet_area_sqft > 0) {
          b.rentPerSqFt.push({
            value: price / Number(p.carpet_area_sqft),
            ...recency,
          });
        }
      }
    }

    if (p.status === "published") {
      if (p.intent === "sale") b.activeSaleCount += 1;
      else b.activeRentCount += 1;
    }

    if (p.status === "sold" || p.status === "rented") {
      b.closedDealsCount += 1;
      const startMs = new Date(p.published_at || p.created_at).getTime();
      const endMs = new Date(p.updated_at).getTime();
      if (Number.isFinite(startMs) && Number.isFinite(endMs) && endMs >= startMs) {
        const days = Math.max(1, Math.round((endMs - startMs) / (1000 * 60 * 60 * 24)));
        b.closeDurationsDays.push(days);
      }
    }
  }

  for (const r of input.requirements) {
    if (r.status === "cancelled") continue;
    const b = getBucket(r.preferred_city, r.preferred_locality || "General");
    const maxBudget = Number(r.budget_max || 0);
    if (r.intent === "sale") {
      b.buyerReqCount += 1;
      if (maxBudget > 0) b.buyerBudgets.push(maxBudget);
    } else {
      b.tenantReqCount += 1;
      if (maxBudget > 0) b.tenantBudgets.push(maxBudget);
    }
  }

  for (const e of input.enquiries) {
    if (!e.property_id) continue;
    const prop = propById.get(e.property_id);
    if (!prop) continue;
    getBucket(prop.city, prop.locality).enquiriesCount += 1;
  }

  for (const sv of input.siteVisits) {
    if (!sv.property_id) continue;
    const prop = propById.get(sv.property_id);
    if (!prop) continue;
    getBucket(prop.city, prop.locality).siteVisitsCount += 1;
  }

  for (const l of input.likes) {
    if (!l.property_id) continue;
    const prop = propById.get(l.property_id);
    if (!prop) continue;
    getBucket(prop.city, prop.locality).likesCount += 1;
  }

  for (const d of input.deals) {
    if (d.status !== "settlement_completed" || !d.property_id) continue;
    const prop = propById.get(d.property_id);
    if (!prop) continue;
    const b = getBucket(prop.city, prop.locality);
    b.closedDealsCount += 1;
    const startMs = new Date(d.created_at).getTime();
    const endMs = new Date(d.updated_at).getTime();
    if (Number.isFinite(startMs) && Number.isFinite(endMs) && endMs >= startMs) {
      const days = Math.max(1, Math.round((endMs - startMs) / (1000 * 60 * 60 * 24)));
      b.closeDurationsDays.push(days);
    }
  }

  return Array.from(buckets.values()).map((b) => {
    const totalReqCount = b.buyerReqCount + b.tenantReqCount;
    const activeTotal = b.activeSaleCount + b.activeRentCount;
    const demandScore =
      totalReqCount * 3 +
      b.enquiriesCount * 2 +
      b.siteVisitsCount * 3 +
      b.likesCount;

    const saleRaw = b.salePrices.map((s) => s.value);
    const rentRaw = b.rentPrices.map((s) => s.value);

    return {
      key: b.key,
      city: b.city,
      locality: b.locality,
      activeSaleCount: b.activeSaleCount,
      activeRentCount: b.activeRentCount,
      saleAvgPrice: weightedAvg(b.salePrices),
      saleMinPrice: saleRaw.length ? Math.min(...saleRaw) : null,
      saleMaxPrice: saleRaw.length ? Math.max(...saleRaw) : null,
      saleAvgPerSqFt: weightedAvg(b.salePerSqFt),
      saleAvgPerSqYd: weightedAvg(b.salePerSqYd),
      saleTrendPct: computeTrendPct(b.salePrices),
      rentAvgPrice: weightedAvg(b.rentPrices),
      rentMinPrice: rentRaw.length ? Math.min(...rentRaw) : null,
      rentMaxPrice: rentRaw.length ? Math.max(...rentRaw) : null,
      rentAvgPerSqFt: weightedAvg(b.rentPerSqFt),
      rentTrendPct: computeTrendPct(b.rentPrices),
      buyerReqCount: b.buyerReqCount,
      tenantReqCount: b.tenantReqCount,
      totalReqCount,
      avgBuyerBudgetMax: avg(b.buyerBudgets),
      avgTenantBudgetMax: avg(b.tenantBudgets),
      enquiriesCount: b.enquiriesCount,
      siteVisitsCount: b.siteVisitsCount,
      likesCount: b.likesCount,
      demandScore,
      supplyGap: totalReqCount - activeTotal,
      closedDealsCount: b.closedDealsCount,
      avgDaysToClose: avg(b.closeDurationsDays),
    };
  });
}

/**
 * Flags active/submitted listings whose rate is >= 35% above or below
 * the locality+intent average (preferring ₹/sq.ft. or ₹/sq.yd. when available).
 */
export function detectPriceOutliers(
  properties: IntelPropertyRow[],
  thresholdRatio = 0.35,
  nowMs = Date.now()
): PriceOutlierAlert[] {
  const activeStatuses = new Set(["published", "submitted", "under_review"]);
  const candidates = properties.filter(
    (p) => activeStatuses.has(p.status) && Number(p.asking_price) > 0
  );

  // Group by (city, locality, intent)
  const groups = new Map<string, IntelPropertyRow[]>();
  for (const p of candidates) {
    const norm = normalizePlace(p.city, p.locality);
    const gKey = `${norm.key}::${p.intent}`;
    const list = groups.get(gKey) ?? [];
    list.push(p);
    groups.set(gKey, list);
  }

  const alerts: PriceOutlierAlert[] = [];

  for (const group of groups.values()) {
    if (group.length < 2) continue;

    // Compute time-weighted group averages so recent rates anchor the baseline
    const sqFtRates: WeightedSample[] = group
      .filter((p) => p.carpet_area_sqft && p.carpet_area_sqft > 0)
      .map((p) => ({
        value: Number(p.asking_price) / Number(p.carpet_area_sqft),
        ...getRecencyMeta(p.published_at || p.created_at, nowMs),
      }));
    const sqYdRates: WeightedSample[] = group
      .filter((p) => p.plot_area_sq_yd && p.plot_area_sq_yd > 0)
      .map((p) => ({
        value: Number(p.asking_price) / Number(p.plot_area_sq_yd),
        ...getRecencyMeta(p.published_at || p.created_at, nowMs),
      }));
    const prices: WeightedSample[] = group.map((p) => ({
      value: Number(p.asking_price),
      ...getRecencyMeta(p.published_at || p.created_at, nowMs),
    }));

    const avgSqFt = sqFtRates.length >= 2 ? weightedAvg(sqFtRates) : null;
    const avgSqYd = sqYdRates.length >= 2 ? weightedAvg(sqYdRates) : null;
    const avgPrice = weightedAvg(prices);

    for (const p of group) {
      let value = Number(p.asking_price);
      let baseline = avgPrice;
      let metricLabel: PriceOutlierAlert["metricLabel"] = "Asking Price";

      if (avgSqFt && p.carpet_area_sqft && p.carpet_area_sqft > 0) {
        value = Number(p.asking_price) / Number(p.carpet_area_sqft);
        baseline = avgSqFt;
        metricLabel = "₹/sq.ft.";
      } else if (avgSqYd && p.plot_area_sq_yd && p.plot_area_sq_yd > 0) {
        value = Number(p.asking_price) / Number(p.plot_area_sq_yd);
        baseline = avgSqYd;
        metricLabel = "₹/sq.yd.";
      }

      if (!baseline || baseline <= 0) continue;

      const diffRatio = (value - baseline) / baseline;
      if (Math.abs(diffRatio) < thresholdRatio) continue;

      const direction: PriceOutlierAlert["direction"] =
        diffRatio > 0 ? "too_high" : "too_low";
      const percentDiff = Math.round(diffRatio * 100);

      alerts.push({
        id: p.id,
        publicListingId: p.public_listing_id || p.id.slice(0, 8),
        title: p.title || "Untitled Property",
        city: p.city,
        locality: p.locality,
        intent: p.intent,
        status: p.status,
        askingPrice: Number(p.asking_price),
        localityAvg: Math.round(baseline),
        percentDiff,
        direction,
        metricLabel,
        reason:
          direction === "too_high"
            ? `${Math.abs(percentDiff)}% above ${p.locality} avg (${metricLabel})`
            : `${Math.abs(percentDiff)}% below ${p.locality} avg (${metricLabel})`,
      });
    }
  }

  return alerts.sort((a, b) => Math.abs(b.percentDiff) - Math.abs(a.percentDiff));
}

function formatConfigLabel(req: IntelRequirementRow): string {
  const cat = (req.property_category || "property").replace(/_/g, " ");
  const titleCat = cat.replace(/\b\w/g, (c) => c.toUpperCase());
  if (req.bedrooms && req.bedrooms > 0) {
    return `${req.bedrooms} BHK (${titleCat})`;
  }
  return titleCat;
}

function saleBracketLabel(budgetMax: number): string {
  if (budgetMax < 4000000) return "Under ₹40 Lakh";
  if (budgetMax <= 7500000) return "₹40 Lakh – ₹75 Lakh";
  if (budgetMax <= 12000000) return "₹75 Lakh – ₹1.2 Cr";
  return "₹1.2 Cr+";
}

function rentBracketLabel(budgetMax: number): string {
  if (budgetMax < 15000) return "Under ₹15k / mo";
  if (budgetMax <= 30000) return "₹15k – ₹30k / mo";
  if (budgetMax <= 60000) return "₹30k – ₹60k / mo";
  return "₹60k+ / mo";
}

function toShareList(counts: Map<string, number>, total: number): DemandShareItem[] {
  if (total <= 0) return [];
  return Array.from(counts.entries())
    .map(([label, count]) => ({
      label,
      count,
      percent: Math.round((count / total) * 100),
    }))
    .sort((a, b) => b.count - a.count);
}

/**
 * Aggregates buyer & tenant requirements into Admin-only Builder Demand Reports
 * by locality (unit sizes, BHK mix, budget brackets, and average requested area).
 */
export function buildBuilderDemandReports(
  requirements: IntelRequirementRow[]
): BuilderDemandReport[] {
  const active = requirements.filter((r) => r.status !== "cancelled");
  if (active.length === 0) return [];

  const grouped = new Map<string, { city: string; locality: string; rows: IntelRequirementRow[] }>();
  for (const r of active) {
    const norm = normalizePlace(r.preferred_city, r.preferred_locality || "General");
    const entry = grouped.get(norm.key) ?? {
      city: norm.city,
      locality: norm.locality,
      rows: [],
    };
    entry.rows.push(r);
    grouped.set(norm.key, entry);
  }

  const buildOne = (
    key: string,
    city: string,
    locality: string,
    rows: IntelRequirementRow[]
  ): BuilderDemandReport => {
    const configCounts = new Map<string, number>();
    const saleBrackets = new Map<string, number>();
    const rentBrackets = new Map<string, number>();
    const areas: number[] = [];
    let buyerReqs = 0;
    let tenantReqs = 0;

    for (const r of rows) {
      const cfg = formatConfigLabel(r);
      configCounts.set(cfg, (configCounts.get(cfg) ?? 0) + 1);

      if (r.min_area_sqft && r.min_area_sqft > 0) {
        areas.push(Number(r.min_area_sqft));
      }

      const maxB = Number(r.budget_max || 0);
      if (r.intent === "sale") {
        buyerReqs += 1;
        if (maxB > 0) {
          const bLabel = saleBracketLabel(maxB);
          saleBrackets.set(bLabel, (saleBrackets.get(bLabel) ?? 0) + 1);
        }
      } else {
        tenantReqs += 1;
        if (maxB > 0) {
          const bLabel = rentBracketLabel(maxB);
          rentBrackets.set(bLabel, (rentBrackets.get(bLabel) ?? 0) + 1);
        }
      }
    }

    return {
      key,
      city,
      locality,
      totalReqs: rows.length,
      buyerReqs,
      tenantReqs,
      avgRequestedSqFt: avg(areas),
      topConfigurations: toShareList(configCounts, rows.length),
      saleBudgetBrackets: toShareList(saleBrackets, buyerReqs),
      rentBudgetBrackets: toShareList(rentBrackets, tenantReqs),
    };
  };

  const perLocality = Array.from(grouped.entries())
    .map(([key, val]) => buildOne(key, val.city, val.locality, val.rows))
    .sort((a, b) => b.totalReqs - a.totalReqs);

  const overall = buildOne("all", "All Cities", "All Localities", active);
  return [overall, ...perLocality];
}
