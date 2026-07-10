import { GoogleGenAI } from "@google/genai";
import { GoogleGenerativeAI } from "@google/generative-ai";

// Initialize using standard env variable
const apiKey = process.env.GEMINI_API_KEY || "";
const genAI = new GoogleGenerativeAI(apiKey);

/**
 * Generate a concise, text-first summary for a Track based on related articles.
 */
export async function generateTrackSummary(articles: { title: string; content: string }[]): Promise<string> {
  if (!apiKey) return "Gemini API Key missing. Please set GEMINI_API_KEY in your environment.";
  
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
  
  const articleContext = articles
    .map((art, idx) => `[Article #${idx + 1}] Title: ${art.title}\nContent:\n${art.content}`)
    .join("\n\n---\n\n");
    
  const prompt = `You are the core intelligence layer of TXT, an Information Operating System optimized for human understanding.
Your goal is to synthesize the following articles into a high-density, calm, reading-first summary. 
Avoid conversational intro/outro or marketing speak. Use bullet points and paragraphs. Maintain high density and clear, professional tone.

Articles Context:
${articleContext}

Synthesized Summary:`;

  try {
    const result = await model.generateContent(prompt);
    return result.response.text();
  } catch (error) {
    console.error("Gemini summary error:", error);
    return "Failed to generate AI summary.";
  }
}

interface TimelineEventJSON {
  title: string;
  description: string;
  dateStr: string; // ISO or human date
}

/**
 * Generate timeline events from ingested articles for a track.
 */
export async function extractTimelineEvents(
  articles: { id: string; title: string; content: string; published_at?: string }[]
): Promise<TimelineEventJSON[]> {
  if (!apiKey) return [];

  const model = genAI.getGenerativeModel({ 
    model: "gemini-1.5-flash",
    generationConfig: { responseMimeType: "application/json" }
  });

  const context = articles
    .map((art) => `[Article ID: ${art.id}] Title: ${art.title}\nDate: ${art.published_at || "Unknown"}\nContent: ${art.content}`)
    .join("\n\n---\n\n");

  const prompt = `Extract a chronological sequence of major events from the articles below.
Return a JSON array of events. Each event must contain:
- "title": concise event header (e.g. "SpaceX launches Starship Test 4")
- "description": 1-2 sentences of context.
- "dateStr": the estimated date in YYYY-MM-DD format based on context.

JSON Output Schema:
[
  { "title": "string", "description": "string", "dateStr": "string" }
]

Articles:
${context}`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    return JSON.parse(text) as TimelineEventJSON[];
  } catch (error) {
    console.error("Gemini timeline extraction error:", error);
    return [];
  }
}

/**
 * AI Assistant answer engine. Incorporates relevant article context
 * and returns citation indexes corresponding to the context sources.
 */
export async function askAssistant(
  question: string,
  history: { role: "user" | "model"; parts: string }[],
  contextArticles: { id: string; title: string; content: string; source_url?: string }[]
): Promise<{ text: string; citations: { title: string; url: string }[] }> {
  if (!apiKey) return { text: "Gemini API key is not configured.", citations: [] };

  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  const contextStr = contextArticles
    .map((art, idx) => `[Source #${idx + 1}] Title: ${art.title}\nURL: ${art.source_url || "N/A"}\nContent: ${art.content}`)
    .join("\n\n---\n\n");

  const systemInstruction = `You are the TXT AI Assistant. Your tagline is 'The Information Operating System'.
Your job is to answer the user's questions truthfully and concisely using the provided context sources.
Rule 1: Always cite your sources. Use index notations like [Source #1] or [Source #2] directly inline after the claim.
Rule 2: If the context does not contain the answer, prioritize stating that fact but attempt to reply using general knowledge while clearly separating it from source context.
Rule 3: Keep your response calm, structured, and free of fluff. Prioritize text-first clarity.`;

  const chat = model.startChat({
    history: history.map(h => ({
      role: h.role,
      parts: [{ text: h.parts }]
    })),
    generationConfig: {
      maxOutputTokens: 1024,
    }
  });

  const userPrompt = `Context Sources:\n${contextStr}\n\nUser Question: ${question}\n\nSystem Instruction: Remember to use [Source #index] citations.`;

  try {
    const result = await chat.sendMessage(userPrompt);
    const textResult = result.response.text();

    // Map matched source citations
    const citations: { title: string; url: string }[] = [];
    contextArticles.forEach((art, idx) => {
      const tag = `[Source #${idx + 1}]`;
      if (textResult.includes(tag)) {
        citations.push({
          title: art.title,
          url: art.source_url || ""
        });
      }
    });

    return {
      text: textResult,
      citations
    };
  } catch (error) {
    console.error("Gemini assistant error:", error);
    return {
      text: "Sorry, I encountered an error formulating an answer.",
      citations: []
    };
  }
}
