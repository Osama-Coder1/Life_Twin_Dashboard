import { GoogleGenAI } from "@google/genai";

// SECURITY NOTE: this key is read from a VITE_ env var, which means it is
// bundled into the client and visible to anyone who opens dev tools. That is
// fine for local development / prototypes, but before shipping this to real
// users you should proxy Gemini calls through your own backend so the key
// never reaches the browser.
const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

let client = null;

function getClient() {
  if (!apiKey) {
    throw new Error(
      "Missing VITE_GEMINI_API_KEY. Add it to your .env file to enable AI receipt scanning."
    );
  }
  if (!client) {
    client = new GoogleGenAI({ apiKey });
  }
  return client;
}

const RECEIPT_PROMPT = `You are an expert OCR + data-extraction assistant for shopping receipts.
The receipt image may be written in Arabic, English, or a mix of both. Read it carefully.

Extract the following fields and return ONLY a raw JSON object — no markdown fences, no
explanation, no extra text before or after it:

{
  "merchant": "",
  "amount": 0,
  "currency": "",
  "date": "",
  "category": "",
  "tax": 0,
  "paymentMethod": "",
  "items": [],
  "notes": "",
  "confidence": 0
}

Rules:
- "merchant": the store/business name as printed on the receipt.
- "amount": the FINAL total paid, as a plain number (no currency symbols, no commas).
- "currency": the ISO-like currency code or symbol as it appears (e.g. "EGP", "USD", "$").
- "date": the purchase date in ISO format "YYYY-MM-DD" if it can be determined, else "".
- "category": your best single-word guess at a spending category (e.g. Food, Bills,
  Transport, Entertainment, Groceries, Shopping, Health, Other).
- "tax": total tax/VAT amount as a plain number, 0 if not shown.
- "paymentMethod": e.g. "Cash", "Credit Card", "Visa", "Mada", etc. "" if unclear.
- "items": an array of short strings, one per purchased line item (name only, no prices
  needed). Empty array if items cannot be read individually.
- "notes": any other short useful detail (e.g. discounts, branch location). "" if none.
- "confidence": a number from 0 to 1 for how confident you are in the overall extraction.
- Never return null — use "" for unknown strings and 0 for unknown numbers.
- Return valid JSON only. Do not wrap it in markdown code fences.`;

function stripCodeFences(text) {
  let clean = text.trim();
  clean = clean.replace(/^```json/i, "").replace(/^```/i, "").replace(/```$/i, "");
  return clean.trim();
}

function extractResponseText(response) {
  if (response?.text) return response.text;
  try {
    return (
      response?.candidates?.[0]?.content?.parts
        ?.map((part) => part.text || "")
        .join("") || ""
    );
  } catch {
    return "";
  }
}

function normalizeReceiptData(raw) {
  const data = raw && typeof raw === "object" ? raw : {};
  return {
    merchant: typeof data.merchant === "string" ? data.merchant.trim() : "",
    amount: Number.isFinite(Number(data.amount)) ? Number(data.amount) : 0,
    currency: typeof data.currency === "string" ? data.currency.trim() : "",
    date: typeof data.date === "string" ? data.date.trim() : "",
    category: typeof data.category === "string" ? data.category.trim() : "",
    tax: Number.isFinite(Number(data.tax)) ? Number(data.tax) : 0,
    paymentMethod: typeof data.paymentMethod === "string" ? data.paymentMethod.trim() : "",
    items: Array.isArray(data.items) ? data.items.filter((item) => typeof item === "string") : [],
    notes: typeof data.notes === "string" ? data.notes.trim() : "",
    confidence:
      typeof data.confidence === "number" && Number.isFinite(data.confidence)
        ? Math.max(0, Math.min(1, data.confidence))
        : 0,
  };
}

/**
 * Sends a receipt image to Gemini and returns structured expense data.
 * @param {{ base64Data: string, mimeType: string }} image
 * @returns {Promise<object>} normalized receipt fields
 */
export async function scanReceipt({ base64Data, mimeType }) {
  if (!base64Data || !mimeType) {
    throw new Error("No image provided to scan.");
  }
console.log("API KEY:", import.meta.env.VITE_GEMINI_API_KEY);
  const ai = getClient();

  let response;
  try {
    response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          role: "user",
          parts: [{ text: RECEIPT_PROMPT }, { inlineData: { mimeType, data: base64Data } }],
        },
      ],
      config: {
        responseMimeType: "application/json",
        temperature: 0.1,
      },
    });
  } catch (err) {
  console.error("FULL GEMINI ERROR:", err);

  if (err instanceof Error) {
    throw err;
  }

  throw new Error(JSON.stringify(err));
}

  const text = extractResponseText(response);
  if (!text) {
    throw new Error("Gemini returned an empty response. Please try again.");
  }

  let parsed;
  try {
    parsed = JSON.parse(stripCodeFences(text));
  } catch (err) {
    console.error("Failed to parse Gemini JSON:", text, err);
    throw new Error("Couldn't understand the receipt data Gemini returned. Please try again.");
  }

  return normalizeReceiptData(parsed);
}
