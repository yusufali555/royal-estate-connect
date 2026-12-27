export type BrokerageSplitMode =
  | "two_party"
  | "three_party"
  | "direct_mandate"
  | "custom_percentage"
  | "fixed_fee";

export interface BrokerageParticipantInput {
  label: string;
  isPlatform: boolean;
  userId?: string | null;
  percentage?: number;
  fixedAmount?: number;
}

export interface BrokerageAllocationOutput {
  label: string;
  isPlatform: boolean;
  userId: string | null;
  sharePercentage: number;
  allocatedAmount: number;
}

/**
 * Computes exact brokerage allocations using integer paise/cents math
 * and guarantees sum(allocatedAmount) === totalAgreedBrokerage.
 */
export function calculateBrokerageSplits(
  mode: BrokerageSplitMode,
  totalAgreedBrokerage: number,
  customParticipants?: BrokerageParticipantInput[]
): BrokerageAllocationOutput[] {
  if (!Number.isFinite(totalAgreedBrokerage) || totalAgreedBrokerage <= 0) {
    throw new Error("Total agreed brokerage must be greater than zero.");
  }

  let participants: BrokerageParticipantInput[];

  if (mode === "two_party") {
    participants = [
      { label: "Platform", isPlatform: true, percentage: 50 },
      { label: "Partner", isPlatform: false, percentage: 50 },
    ];
  } else if (mode === "three_party") {
    participants = [
      { label: "Platform", isPlatform: true, percentage: 33.3333 },
      { label: "Partner A", isPlatform: false, percentage: 33.3333 },
      { label: "Partner B", isPlatform: false, percentage: 33.3334 },
    ];
  } else if (mode === "direct_mandate") {
    participants = [{ label: "Platform", isPlatform: true, percentage: 100 }];
  } else if (mode === "fixed_fee") {
    if (!customParticipants || customParticipants.length === 0) {
      throw new Error("At least one participant is required for fixed-fee mode.");
    }
    const totalFixedPaise = customParticipants.reduce(
      (sum, p) => sum + Math.round((p.fixedAmount ?? 0) * 100),
      0
    );
    const targetPaise = Math.round(totalAgreedBrokerage * 100);
    if (totalFixedPaise !== targetPaise) {
      throw new Error("Fixed fee allocations must sum exactly to total agreed brokerage.");
    }
    return customParticipants.map((p) => {
      const amt = Math.round((p.fixedAmount ?? 0) * 100) / 100;
      const pct = Number(((amt / totalAgreedBrokerage) * 100).toFixed(4));
      return {
        label: p.label,
        isPlatform: p.isPlatform,
        userId: p.userId ?? null,
        sharePercentage: pct,
        allocatedAmount: amt,
      };
    });
  } else {
    if (!customParticipants || customParticipants.length === 0) {
      throw new Error("At least one participant is required for custom percentage mode.");
    }
    const pctSum = customParticipants.reduce((s, p) => s + (p.percentage ?? 0), 0);
    if (Math.abs(pctSum - 100) > 0.01) {
      throw new Error("Custom percentages must sum to 100%.");
    }
    participants = customParticipants;
  }

  // For standard 2-party/3-party/custom whole-rupee-friendly rounding:
  // Floor to whole rupees when total is whole rupees, else floor to paise,
  // and assign remainder to the last participant so the sum is exact.
  const isWholeRupeeTotal = Math.round(totalAgreedBrokerage) === totalAgreedBrokerage;
  const unitFactor = isWholeRupeeTotal ? 1 : 100;
  const totalUnits = Math.round(totalAgreedBrokerage * unitFactor);

  let allocatedUnitsSum = 0;
  const outputs: BrokerageAllocationOutput[] = participants.map((p, idx) => {
    const pct = p.percentage ?? 0;
    const isLast = idx === participants.length - 1;
    const units = isLast
      ? totalUnits - allocatedUnitsSum
      : Math.floor((totalUnits * pct) / 100);
    allocatedUnitsSum += units;

    return {
      label: p.label,
      isPlatform: p.isPlatform,
      userId: p.userId ?? null,
      sharePercentage: Number(pct.toFixed(4)),
      allocatedAmount: units / unitFactor,
    };
  });

  return outputs;
}
