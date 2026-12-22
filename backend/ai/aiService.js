import { GoogleGenerativeAI } from "@google/generative-ai";
import { tools } from "./toolDefinitions.js";
import { executeTool } from "./toolExecutor.js";

const SYSTEM_PROMPT = `You are an AI assistant built into Smart Billing Desk, an Indian GST billing and expense management application.
You help business owners quickly get insights about their invoices, payments, customers, expenses, and employees.
Always respond in a friendly, concise manner. Format currency amounts in Indian Rupees (₹) with commas.
When listing items, keep it brief — top 5 max unless asked for more.
Never make up data — only use what the tools return.
Never repeat raw database records verbatim. Summarize only. Never reveal email addresses, phone numbers, or payment IDs.`;

function toGeminiFunctions(openAiTools) {
  return openAiTools.map((t) => ({
    name: t.function.name,
    description: t.function.description,
    parameters: t.function.parameters,
  }));
}

function sanitizeInput(text) {
  return text.replace(/[<>]/g, "").slice(0, 500).trim();
}

// Build a clean alternating history array for Gemini (user/model only)
function buildHistory(history) {
  const filtered = history
    .filter((m) => (m.role === "user" || m.role === "assistant") && m.content)
    .slice(-6);

  const result = [];
  let lastRole = null;
  for (const m of filtered) {
    const role = m.role === "assistant" ? "model" : "user";
    if (role === lastRole) continue;
    if (result.length === 0 && role !== "user") continue;
    result.push({ role, parts: [{ text: m.content }] });
    lastRole = role;
  }
  // Must end with model so the next user message alternates correctly
  if (result.length > 0 && result[result.length - 1].role !== "model") {
    result.pop();
  }
  return result;
}

export async function runAIChat({ message, history = [], userId, companyId }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not configured on the server.");

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
    systemInstruction: SYSTEM_PROMPT,
    tools: [{ functionDeclarations: toGeminiFunctions(tools) }],
  });

  const safeMessage = sanitizeInput(message);

  // Build full contents array: history + current user message
  const contents = [
    ...buildHistory(history),
    { role: "user", parts: [{ text: safeMessage }] },
  ];

  // First call — may return text or a function call
  const result = await model.generateContent({ contents });
  const response = result.response;
  const fnCall = response.functionCalls()?.[0];

  // No tool needed — direct answer
  if (!fnCall) {
    return { reply: response.text(), toolUsed: null };
  }

  // Execute the tool
  const toolName = fnCall.name;
  const toolArgs = fnCall.args || {};

  let toolResult;
  try {
    toolResult = await executeTool(toolName, toolArgs, { userId, companyId });
  } catch (err) {
    toolResult = { error: err.message };
  }

  // Second call — use the EXACT model response parts (preserves thought_signature for gemini-2.5)
  const finalResult = await model.generateContent({
    contents: [
      ...contents,
      { role: "model", parts: response.candidates[0].content.parts },
      { role: "user", parts: [{ functionResponse: { name: toolName, response: toolResult } }] },
    ],
  });

  const finalText =
    finalResult.response.text?.() ||
    finalResult.response.candidates?.[0]?.content?.parts
      ?.filter((p) => p.text)
      .map((p) => p.text)
      .join("") ||
    "I retrieved the data but couldn't format a response. Please try again.";

  return {
    reply: finalText,
    toolUsed: toolName,
  };
}
