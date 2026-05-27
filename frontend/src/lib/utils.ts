import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getRequirementCount(requirements: unknown): number {
  if (requirements == null) return 0;
  if (Array.isArray(requirements)) {
    return requirements.filter((item) => {
      if (item == null) return false;
      return String(item).trim().length > 0;
    }).length;
  }

  if (typeof requirements === "string") {
    const text = requirements.trim();
    if (text.startsWith("[") && text.endsWith("]")) {
      try {
        const parsed = JSON.parse(text);
        return getRequirementCount(parsed);
      } catch {
        // fall back to string parsing
      }
    }

    const cleanedText = text.replace(/<[^>]+>/g, " ");
    return cleanedText
      .split(/\r?\n|,|;|•|·|●|⋅|–|—|\*|\-|\||\d+\)|\d+\./)
      .map((item) => item.trim())
      .filter(Boolean).length;
  }

  if (typeof requirements === "object") {
    try {
      const values = Object.values(requirements as Record<string, unknown>);
      return values.reduce((count, value) => count + getRequirementCount(value), 0);
    } catch {
      return 1;
    }
  }

  return String(requirements).trim().length > 0 ? 1 : 0;
}
