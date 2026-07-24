const STORAGE_KEY = "lifeTwin.receiptScanner.merchantCategories";

function readStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeStore(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage full or unavailable — fail silently, learning is best-effort.
  }
}

/** Returns the previously-learned category for a merchant, or null. */
export function getLearnedCategory(merchant) {
  if (!merchant) return null;
  const key = merchant.trim().toLowerCase();
  if (!key) return null;
  return readStore()[key] || null;
}

/** Remembers that a merchant's expenses should be categorized a certain way. */
export function rememberCategoryCorrection(merchant, category) {
  if (!merchant || !category) return;
  const key = merchant.trim().toLowerCase();
  if (!key) return;
  const store = readStore();
  store[key] = category;
  writeStore(store);
}

const CATEGORY_SYNONYMS = {
  Food: ["food", "grocery", "groceries", "restaurant", "dining", "cafe", "coffee", "supermarket", "bakery"],
  Bills: ["bill", "utility", "utilities", "electricity", "water", "internet", "phone", "subscription", "insurance"],
  Entertainment: ["entertainment", "movie", "cinema", "game", "leisure", "streaming", "concert"],
  Transport: ["transport", "fuel", "gas", "petrol", "taxi", "uber", "careem", "parking", "travel", "flight"],
};

/**
 * Maps a free-form category string (from Gemini or the user) onto the app's
 * fixed category list, using an exact match, keyword synonyms, then falling
 * back to "Other".
 */
export function mapToAppCategory(rawCategory, categories) {
  if (!Array.isArray(categories) || categories.length === 0) return rawCategory || "Other";
  if (!rawCategory) return categories.includes("Other") ? "Other" : categories[0];

  const norm = rawCategory.trim().toLowerCase();
  const exact = categories.find((c) => c.toLowerCase() === norm);
  if (exact) return exact;

  for (const [cat, words] of Object.entries(CATEGORY_SYNONYMS)) {
    if (words.some((w) => norm.includes(w)) && categories.includes(cat)) {
      return cat;
    }
  }

  return categories.includes("Other") ? "Other" : categories[0];
}
