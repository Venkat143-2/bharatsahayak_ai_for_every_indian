import type { Scheme } from "./scheme-types";

export type EligibilityProfile = {
  age: number;
  state: string;
  occupation: string;
  annualIncome: number;
  gender: string | null;
  category: string | null;
};

export type MatchReason = "age" | "occupation" | "general";
export type ReviewFlag = "gender" | "category" | "rural" | "other";

export type PotentialMatch = {
  scheme: Scheme;
  status: "potential";
  reasons: MatchReason[];
  reviewFlags: ReviewFlag[];
};

function normalized(value: string): string {
  return value.toLocaleLowerCase().normalize("NFKC").replace(/[^\p{L}\p{N}]+/gu, "").trim();
}

function genderCode(value: string | null): string | null {
  if (!value) return null;
  const normalizedValue = normalized(value);
  if (["female", "woman", "women"].includes(normalizedValue)) return "female";
  if (["male", "man", "men"].includes(normalizedValue)) return "male";
  return normalizedValue;
}

function categoryCode(value: string | null): string | null {
  if (!value) return null;
  const normalizedValue = normalized(value);
  if (normalizedValue.includes("scheduledcaste") || normalizedValue === "sc") return "sc";
  if (normalizedValue.includes("scheduledtribe") || normalizedValue === "st") return "st";
  if (normalizedValue.includes("otherbackward") || normalizedValue === "obc") return "obc";
  if (normalizedValue.includes("economicallyweaker") || normalizedValue === "ews") return "ews";
  return normalizedValue;
}

export function getPotentialMatches(schemes: Scheme[], profile: EligibilityProfile): PotentialMatch[] {
  return schemes.flatMap((scheme) => {
    if (scheme.minAge !== null && profile.age < scheme.minAge) return [];
    if (scheme.occupationTags.length > 0 && !scheme.occupationTags.includes(profile.occupation)) return [];

    const requiredGender = genderCode(scheme.genderRequirement);
    const selectedGender = genderCode(profile.gender);
    if (requiredGender && selectedGender && requiredGender !== selectedGender) return [];

    const requiredCategory = categoryCode(scheme.categoryRequirement);
    const selectedCategory = categoryCode(profile.category);
    if (requiredCategory && selectedCategory && requiredCategory !== selectedCategory) return [];

    const reasons: MatchReason[] = [];
    if (scheme.minAge !== null) reasons.push("age");
    if (scheme.occupationTags.includes(profile.occupation)) reasons.push("occupation");
    if (reasons.length === 0) reasons.push("general");

    const reviewFlags: ReviewFlag[] = [];
    if (scheme.genderRequirement && !profile.gender) reviewFlags.push("gender");
    if (scheme.categoryRequirement && !profile.category) reviewFlags.push("category");
    if (scheme.ruralRequirement) reviewFlags.push("rural");
    reviewFlags.push("other");

    return [{ scheme, status: "potential", reasons, reviewFlags }];
  });
}