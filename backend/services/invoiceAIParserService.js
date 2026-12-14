// backend/services/invoiceAIParserService.js
import { GoogleGenerativeAI } from "@google/generative-ai";

const PROMPT = `You are an invoice data extraction assistant. Extract ALL details from this invoice and return ONLY a valid JSON object with this exact structure (use null for missing fields, never invent data):

{
  "invoiceType": "standard",
  "invoiceTitle": "",
  "invoiceSubtitle": "",
  "invoiceNumber": "",
  "invoiceDate": "YYYY-MM-DD",
  "dueDate": "YYYY-MM-DD",
  "referenceNumber": "",
  "deliveryNote": "",
  "ewayBillNumber": "",
  "state": "",
  "gstCode": "",
  "currency": "INR",
  "gstRate": 18,
  "taxType": "INTER_STATE",
  "placeOfSupply": "",
  "placeOfSupplyCode": "",
  "country": "India",
  "poNumber": "",
  "notes": "",
  "declaration": "",
  "buyer": {
    "customerName": "",
    "companyName": "",
    "companyRegId": "",
    "cin": "",
    "addressLine1": "",
    "addressLine2": "",
    "city": "",
    "state": "",
    "stateCode": "",
    "country": "",
    "gstin": "",
    "contactPerson": "",
    "phone": "",
    "mobile": "",
    "email": ""
  },
  "consignee": {
    "sameAsBuyer": true,
    "customerName": "",
    "companyName": "",
    "addressLine1": "",
    "state": "",
    "stateCode": "",
    "country": "",
    "gstin": "",
    "mobile": ""
  },
  "items": [
    {
      "description": "",
      "details": "",
      "sac": "",
      "hsn": "",
      "unit": "Service",
      "quantity": 1,
      "rateInr": 0,
      "discount": 0
    }
  ],
  "additionalCharges": 0,
  "additionalChargesLabel": "",
  "roundOff": 0,
  "paymentTerms": "",
  "paymentMode": "",
  "paymentStatus": "Unpaid"
}

Rules:
- invoiceType: "standard" or "po"
- taxType: "INTRA_STATE" (same state, CGST+SGST) or "INTER_STATE" (different states, IGST) or "EXPORT"
- currency: INR, USD, AED, EUR etc
- dates must be YYYY-MM-DD format
- rateInr is the per-unit price (before tax)
- discount is percentage (0-100)
- Extract EVERY line item separately, never merge them
- gstRate: common values are 0, 5, 12, 18, 28
- paymentStatus: "Unpaid", "Paid", "Partial"
- If buyer and consignee address are the same, set consignee.sameAsBuyer to true
- Return ONLY the JSON object, no markdown, no explanation, no code fences`;

export async function parseInvoiceWithAI(fileBuffer, mimeType) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw Object.assign(new Error("GEMINI_API_KEY is not configured on the server."), { status: 500 });

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

  const base64 = fileBuffer.toString("base64");

  const result = await model.generateContent([
    { text: PROMPT },
    { inlineData: { mimeType, data: base64 } },
  ]);

  const raw = result.response.text();
  const cleaned = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();

  let extracted;
  try {
    extracted = JSON.parse(cleaned);
  } catch {
    throw Object.assign(new Error("AI returned invalid JSON. Try a clearer image."), { status: 422, raw });
  }

  // Add unique IDs to items (required by InvoiceEditor)
  if (Array.isArray(extracted.items)) {
    extracted.items = extracted.items.map((item) => ({
      id: `item-${Math.random().toString(36).slice(2)}`,
      description: item.description || "",
      details: item.details || "",
      sac: item.sac || "",
      hsn: item.hsn || "",
      quantity: Number(item.quantity) || 1,
      unit: item.unit || "Service",
      rateInr: Number(item.rateInr) || 0,
      discount: Number(item.discount) || 0,
    }));
  }

  return extracted;
}
