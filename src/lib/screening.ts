// Who may register: Geneva régies ask for net income of at least 3× the rent,
// no debt enforcement (poursuites) and no social assistance (Hospice général).
// Shared by the form (live hint) and the server action (final decision).

export const INCOME_MULTIPLE = 3;

export type ScreeningInput = {
  maxRent?: number;
  income?: number;
  /** Other regular income of the main applicant (counted like the salary). */
  otherIncome?: number;
  debts: boolean;
  welfare: boolean;
  second?: {
    role: "co" | "guarantor";
    income?: number;
    debts: boolean;
    welfare: boolean;
  } | null;
};

export type ScreeningResult = {
  ok: boolean;
  ratio: number | null; // tenants' income ÷ max rent
  reasons: ("debts" | "welfare" | "income")[];
};

export function screen(i: ScreeningInput): ScreeningResult {
  const reasons: ScreeningResult["reasons"] = [];
  const s = i.second ?? null;
  if (i.debts || s?.debts) reasons.push("debts");
  if (i.welfare || s?.welfare) reasons.push("welfare");

  const rent = i.maxRent ?? 0;
  const tenants =
    (i.income ?? 0) + (i.otherIncome ?? 0) + (s?.role === "co" ? s.income ?? 0 : 0);
  const ratio = rent > 0 ? Math.round((tenants / rent) * 10) / 10 : null;
  const guarantorOk = s?.role === "guarantor" && rent > 0 && (s.income ?? 0) >= INCOME_MULTIPLE * rent;
  if (!(rent > 0 && tenants >= INCOME_MULTIPLE * rent) && !guarantorOk) reasons.push("income");

  return { ok: reasons.length === 0, ratio, reasons };
}

/** Reads an amount the way people actually type it, from Switzerland, France
 *  or elsewhere: "5'000.-", "5’000", "5 000 €", "CHF 2500", "3.500" (French
 *  thousands), "2,500", "2500.50". Returns a whole number, or undefined. */
export function parseAmount(raw: unknown): number | undefined {
  let s = String(raw ?? "").trim();
  if (!s) return undefined;
  s = s.replace(/\.-$|\.–$|,-$/, ""); // "5'000.-"
  s = s.replace(/[^\d.,]/g, ""); // drop CHF, €, spaces, apostrophes, letters
  if (!s) return undefined;
  const lastDot = s.lastIndexOf(".");
  const lastComma = s.lastIndexOf(",");
  if (lastDot >= 0 && lastComma >= 0) {
    // both: the last one is the decimal separator
    const dec = lastDot > lastComma ? "." : ",";
    const thou = dec === "." ? "," : ".";
    s = s.split(thou).join("").replace(dec, ".");
  } else {
    const sep = lastDot >= 0 ? "." : lastComma >= 0 ? "," : "";
    if (sep) {
      const parts = s.split(sep);
      // "3.500" / "12,000" / "1.250.000": groups of 3 → thousands separators
      const thousands = parts.length > 2 || (parts.length === 2 && parts[1].length === 3);
      s = thousands ? parts.join("") : parts[0] + "." + parts.slice(1).join("");
    }
  }
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : undefined;
}
