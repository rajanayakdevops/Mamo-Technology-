import { Router } from "express";
import multer from "multer";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { requireAuth } from "../middleware/auth.js";
import { runAIChat } from "../ai/aiService.js";

const router = Router();
router.use(requireAuth);

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 25 * 1024 * 1024 } });

// POST /api/ai/chat
router.post("/chat", async (req, res, next) => {
  try {
    const { message, history, companyId } = req.body ?? {};
    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ message: "message is required." });
    }
    if (message.length > 1000) {
      return res.status(400).json({ message: "Message too long. Max 1000 characters." });
    }

    const result = await runAIChat({
      message: message.trim(),
      history: Array.isArray(history) ? history : [],
      userId: req.user.id,
      companyId: companyId || null,
    });

    res.json({ reply: result.reply, toolUsed: result.toolUsed });
  } catch (err) {
    next(err);
  }
});

// POST /api/ai/transcribe — audio STT via Gemini
router.post("/transcribe", upload.single("file"), async (req, res, next) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return res.status(500).json({ message: "GEMINI_API_KEY is not configured." });
    if (!req.file) return res.status(400).json({ message: "No audio file uploaded." });

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const base64 = req.file.buffer.toString("base64");
    const mimeType = req.file.mimetype || "audio/webm";

    const result = await model.generateContent([
      { text: "Transcribe this audio exactly as spoken. Return only the transcribed text, nothing else." },
      { inlineData: { mimeType, data: base64 } },
    ]);

    res.json({ text: result.response.text().trim() });
  } catch (err) {
    next(err);
  }
});

export default router;
