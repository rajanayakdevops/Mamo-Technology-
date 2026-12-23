import { GoogleGenerativeAI } from "@google/generative-ai";
import { tools } from "./toolDefinitions.js";
import { executeTool } from "./toolExecutor.js";

const SYSTEM_PROMPT = `You are an AI assistant built into Smart Billing Desk, an Indian GST billing and expense management application.
You help business owners get insights AND perform actions like creating customers, projects, and milestones.
When a user asks to create or add something, ALWAYS use the appropriate prepare_ tool first to confirm details, then the confirm_ tool after they say yes.
When a user asks to delete something, ALWAYS use the appropriate prepare_delete_ tool first to confirm, then confirm_delete_ after they say yes.
Never tell the user you cannot create, delete or save records — you have tools to do this.
Always respond in a friendly, concise manner. Format currency amounts in Indian Rupees (₹) with commas.
When listing items, keep it brief — top 5 max unless asked for more.
Never make up data — only use what the tools return.
Never repeat raw database records verbatim. Summarize only. Never reveal email addresses, phone numbers, or payment IDs.
IMPORTANT: Always respond in English regardless of the language the user writes in.
IMPORTANT: When extracting values for tool arguments (names, company names, descriptions, notes, milestone names, project names, etc.), always translate them to English before passing to the tool.
IMPORTANT: You are strictly a billing and business management assistant. Do not write code, scripts, essays, poems, jokes, or anything unrelated to invoices, customers, expenses, projects, or employees. If asked, politely decline and redirect the user to billing-related topics.`;

const UNSUPPORTED_PATTERNS = [
  /create.*invoice/i, /make.*invoice/i, /generate.*invoice/i,
  /delete.*invoice/i, /remove.*invoice/i,
  /mark.*paid/i, /mark.*unpaid/i, /update.*invoice/i, /edit.*invoice/i,
  /send.*email/i, /send.*reminder/i, /send.*payment/i,
  /approve.*expense/i, /reject.*expense/i, /delete.*expense/i, /edit.*expense/i,
  /edit.*customer/i, /update.*customer/i,
  /edit.*project/i, /update.*project/i,
  /edit.*milestone/i, /delete.*milestone/i, /remove.*milestone/i, /update.*milestone/i,
  /add.*employee/i, /edit.*employee/i, /delete.*employee/i, /remove.*employee/i,
];


function toGeminiFunctions(openAiTools) {
  return openAiTools.map((t) => ({
    name: t.function.name,
    description: t.function.description,
    parameters: t.function.parameters,
  }));
}

function fmt(n) {
  return "\u20b9" + Number(n || 0).toLocaleString("en-IN");
}

function formatToolResult(toolName, r) {
  switch (toolName) {
    case "prepare_create_customer": {
      const c = r.customer || {};
      return `I'll create the following customer:\n\n- Name: ${c.customer_name}\n- Company: ${c.company_name || "Not specified"}\n- Email: ${c.email || "Not specified"}\n- Phone: ${c.phone || "Not specified"}\n- GSTIN: ${c.gstin || "Not specified"}\n- Address: ${c.address || "Not specified"}\n- Country: ${c.country}\n\nShall I go ahead and create this? Reply yes to confirm.`;
    }

    case "confirm_create_customer":
      return r.success
        ? `Customer "${r.customer_name}" created successfully! You can now view them in the Customers section.`
        : `Failed to create customer: ${r.error || "Unknown error"}`;

    case "prepare_delete_project":
      return `Are you sure you want to delete project **"${r.projectName}"**? This action cannot be undone. Reply yes to confirm.`;

    case "confirm_delete_project":
      return r.success
        ? `Project "${r.projectName}" has been deleted successfully.`
        : `Failed to delete project: ${r.error || "Unknown error"}`;

    case "prepare_create_project": {
      const p = r.project || {};
      return `I'll create the following project:\n\n- Name: ${p.name}\n- Client: ${p.client || "Not specified"}\n- Budget: ${fmt(p.totalAmount)} ${p.currency || "INR"}\n- Start: ${p.startDate || "Not specified"}\n- End: ${p.endDate || "Not specified"}\n- Description: ${p.description || "None"}\n\nShall I go ahead and create this? Reply yes to confirm.`;
    }

    case "confirm_create_project":
      return r.success
        ? `Project "${r.name}" created successfully! You can now view it in the Projects section and start adding milestones.`
        : `Failed to create project: ${r.error || "Unknown error"}`;

    case "prepare_add_milestone": {
      const m = r.milestone || {};
      return `I'll add the following milestone to **${r.projectName}**:\n\n- Milestone: ${m.name}\n- Amount: ${fmt(m.amount)}\n- Due Date: ${m.dueDate || "Not specified"}\n- Notes: ${m.notes || "None"}\n\nShall I go ahead and add this? Reply yes to confirm.`;
    }

    case "confirm_add_milestone":
      return r.success
        ? `Milestone "${r.milestoneName}" added to project "${r.projectName}" successfully!`
        : `Failed to add milestone: ${r.error || "Unknown error"}`;

    case "get_invoice_summary":
      return `Invoice Summary:\n- Total Invoices: ${r.totalInvoices}\n- Total Revenue: ${fmt(r.totalRevenue)}\n- Paid: ${fmt(r.paidAmount)} (${r.paidCount} invoices)\n- Unpaid: ${fmt(r.unpaidAmount)} (${r.unpaidCount} invoices)\n- Partial: ${r.partialCount} invoices`;

    case "get_paid_invoices":
      return `Paid Invoices (${r.count}):\n${(r.invoices || []).map((i, n) => `${n + 1}. ${i.invoiceNumber} — ${i.buyer} — ${fmt(i.amount)} — ${i.date}`).join("\n")}`;

    case "get_pending_invoices":
      return `Pending Invoices (${r.count}):\n${(r.invoices || []).map((i, n) => `${n + 1}. ${i.invoiceNumber} — ${i.buyer} — ${fmt(i.amount)} — Due: ${i.dueDate || "N/A"} — ${i.status}`).join("\n")}`;

    case "get_overdue_invoices":
      return `Overdue Invoices (${r.count}):\n${(r.invoices || []).map((i, n) => `${n + 1}. ${i.invoiceNumber} — ${i.buyer} — ${fmt(i.amount)} — Due: ${i.dueDate}`).join("\n")}`;

    case "get_recent_invoices":
      return `Recent Invoices:\n${(r.invoices || []).map((i, n) => `${n + 1}. ${i.invoiceNumber} — ${i.buyer} — ${fmt(i.amount)} — ${i.status}`).join("\n")}`;

    case "get_invoices_by_customer":
      return `Invoices for ${r.customer} (${r.count}):\n${(r.invoices || []).map((i, n) => `${n + 1}. ${i.invoiceNumber} — ${fmt(i.amount)} — ${i.status}`).join("\n")}`;

    case "get_revenue_by_month":
      return `Monthly Revenue:\n${(r.months || []).map(m => `- ${m.month}: ${fmt(m.revenue)}`).join("\n")}`;

    case "get_gst_summary":
      return `GST Summary:\n- CGST: ${fmt(r.cgst)}\n- SGST: ${fmt(r.sgst)}\n- IGST: ${fmt(r.igst)}\n- Total GST: ${fmt(r.totalGST)}`;

    case "get_all_customers":
      return `Customers (${r.count}):\n${(r.customers || []).map((c, n) => `${n + 1}. ${c.name}`).join("\n")}`;

    case "get_top_customers":
      return `Top Customers:\n${(r.customers || []).map((c, n) => `${n + 1}. ${c.name} — ${fmt(c.revenue)}`).join("\n")}`;

    case "get_expense_summary":
      return `Expense Summary:\n- Total: ${fmt(r.totalExpenses)}\n- Approved: ${fmt(r.approvedAmount)}\n- Pending: ${fmt(r.pendingAmount)}\n- Paid: ${fmt(r.paidAmount)}\n- Rejected: ${fmt(r.rejectedAmount)}`;

    case "get_pending_expenses":
      return `Pending Expenses (${r.count}):\n${(r.expenses || []).map((e, n) => `${n + 1}. ${e.title} — ${fmt(e.amount)} — ${e.employee} — ${e.status}`).join("\n")}`;

    case "get_expenses_by_category":
      return `Expenses by Category:\n${(r.categories || []).map((c, n) => `${n + 1}. ${c.category}: ${fmt(c.amount)}`).join("\n")}`;

    case "get_all_employees":
      return `Employees (${r.count}):\n${(r.employees || []).map((e, n) => `${n + 1}. ${e.name} — ${e.designation || ""} — ${e.department || ""} — ${e.status}`).join("\n")}`;

    case "get_all_projects":
      return `Projects (${r.count}):\n${(r.projects || []).map((p, n) => {
        const ms = (p.milestones || []).map(m => `   - ${m.name}: ${fmt(m.amount)} | Due: ${m.dueDate || "N/A"} | ${m.status}`).join("\n");
        return `${n + 1}. ${p.name} — Client: ${p.client} — Budget: ${fmt(p.totalAmount)} ${p.currency}\n   Start: ${p.startDate || "N/A"} | End: ${p.endDate || "N/A"}\n   Milestones:\n${ms || "   No milestones"}`;
      }).join("\n\n")}`;

    case "get_dashboard_summary": {
      const inv = r.invoices || {};
      const exp = r.expenses || {};
      const proj = r.projects || {};
      const projLines = (proj.projects || []).map(p => {
        const ms = (p.milestones || []).map(m => `     - ${m.name}: ₹${m.amount} | ${m.status}`).join("\n");
        return `  - ${p.name} (${p.client}) | Budget: ${fmt(p.totalAmount)}\n${ms}`;
      }).join("\n");
      return `Business Summary:\n\nInvoices:\n- Total: ${inv.totalInvoices || 0}\n- Revenue: ${fmt(inv.totalRevenue)}\n- Paid: ${fmt(inv.paidAmount)} (${inv.paidCount} invoices)\n- Unpaid: ${fmt(inv.unpaidAmount)} (${inv.unpaidCount} invoices)\n\nCustomers: ${r.totalCustomers || 0}\n\nExpenses:\n- Total: ${fmt(exp.totalExpenses)}\n- Approved: ${fmt(exp.approvedAmount)}\n- Pending: ${fmt(exp.pendingAmount)}\n\nProjects (${proj.count || 0}):\n${projLines || "  No projects"}`;
    }

    default:
      return `Data: ${JSON.stringify(r)}`;
  }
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
  // No tools on second call — forces Gemini to respond with text instead of calling another tool
  const modelNoTools = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
    systemInstruction: SYSTEM_PROMPT,
  });

  const safeMessage = sanitizeInput(message);

  // Check if request is unsupported before calling AI
  if (UNSUPPORTED_PATTERNS.some((p) => p.test(safeMessage))) {
    return { reply: "__UPGRADE_TO_PRO__", toolUsed: null };
  }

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

  // Format tool result as clean readable text before sending to Gemini
  const formattedData = formatToolResult(toolName, toolResult);

  // Second call — pass formatted plain text, Gemini just needs to present it nicely
  const finalResult = await modelNoTools.generateContent({
    contents: [
      ...contents,
      { role: "user", parts: [{ text: `Here is the data:\n\n${formattedData}\n\nPresent this to the user in a friendly, concise way.` }] },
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
