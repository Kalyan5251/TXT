import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = process.env.GEMINI_API_KEY || "";
const genAI = new GoogleGenerativeAI(apiKey);

export async function POST(req: NextRequest) {
  try {
    if (!apiKey) {
      return NextResponse.json(
        { error: "Gemini API key is not configured on the server." },
        { status: 500 }
      );
    }

    const body = await req.json();
    const { action, messages } = body;

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { error: "Invalid or missing messages array." },
        { status: 400 }
      );
    }

    const formattedHistory = messages
      .map((m: any) => `${m.sender_name || (m.role === 'user' ? 'Me' : 'Partner')}: ${m.content}`)
      .join("\n");

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    if (action === "reply_suggestions") {
      const prompt = `You are a conversation intelligence layer for TXT, a Social Knowledge Platform.
Analyze the following recent messages in a research collaboration chat:

${formattedHistory}

Generate exactly 3 concise, context-aware suggested replies that the user ('Me') can send next to keep the conversation going or clarify information.
Keep suggestions brief (typically 5 to 15 words), professional, and relevant.

Return ONLY a JSON array of strings, with no other text, formatting, markdown tags, or headers.
Example output:
["That sounds promising, let's test it.", "What is the expected latency reduction?", "Do we have citations for those cycles?"]

JSON Output:`;

      const result = await model.generateContent(prompt);
      const text = result.response.text().trim();
      
      // Clean potential JSON markdown blocks
      let jsonText = text;
      if (jsonText.startsWith("```json")) {
        jsonText = jsonText.substring(7);
      }
      if (jsonText.startsWith("```")) {
        jsonText = jsonText.substring(3);
      }
      if (jsonText.endsWith("```")) {
        jsonText = jsonText.substring(0, jsonText.length - 3);
      }
      jsonText = jsonText.trim();

      try {
        const suggestions = JSON.parse(jsonText);
        return NextResponse.json({ suggestions });
      } catch (parseError) {
        console.error("Failed to parse reply suggestions JSON. Raw response was:", text);
        // Fallback parsing if JSON parsing fails
        const lines = text
          .split("\n")
          .map(l => l.replace(/^[-\d\.\s*\[\]"']+|["'\]\s,]+$/g, "").trim())
          .filter(Boolean)
          .slice(0, 3);
        return NextResponse.json({ suggestions: lines.length ? lines : ["Thanks for the update.", "Let me look into this.", "Shall we discuss this on a call?"] });
      }
    } 
    
    if (action === "summarize") {
      const prompt = `You are the research assistant intelligence layer for TXT.
Analyze the following conversation history between two researchers:

${formattedHistory}

Synthesize a high-density, reading-first summary of the key discussion points, technical discoveries, scientific agreements, and remaining open research questions.
Use concise bullet points and bold headers. Keep it structured, calm, and text-first. Avoid introductory or concluding conversational fluff.

Summary:`;

      const result = await model.generateContent(prompt);
      return NextResponse.json({ summary: result.response.text().trim() });
    } 
    
    if (action === "extract_topics") {
      const prompt = `You are a knowledge extraction engine for TXT.
Analyze the following conversation history between two researchers:

${formattedHistory}

Identify the key scientific, technical, or philosophical concepts/topics discussed. 
For each topic, provide a brief 1-sentence connection describing how it relates to their chat.

Return ONLY a JSON array of objects, each containing:
- "topic": name of the concept (e.g., "Mixture of Experts", "Solid-State Batteries")
- "description": 1-sentence description of the context/relationship.

Ensure output is strictly valid JSON. Do not include markdown wraps or code blocks.

JSON Output:`;

      const result = await model.generateContent(prompt);
      const text = result.response.text().trim();
      
      let jsonText = text;
      if (jsonText.startsWith("```json")) {
        jsonText = jsonText.substring(7);
      }
      if (jsonText.startsWith("```")) {
        jsonText = jsonText.substring(3);
      }
      if (jsonText.endsWith("```")) {
        jsonText = jsonText.substring(0, jsonText.length - 3);
      }
      jsonText = jsonText.trim();

      try {
        const topics = JSON.parse(jsonText);
        return NextResponse.json({ topics });
      } catch (parseError) {
        console.error("Failed to parse topics JSON. Raw response was:", text);
        return NextResponse.json({
          topics: [
            { topic: "Information Sync", description: "General research collaboration and dataset sharing." }
          ]
        });
      }
    }

    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });

  } catch (error: any) {
    console.error("AI Messages endpoint error:", error);
    return NextResponse.json(
      { error: error.message || "An unexpected error occurred." },
      { status: 500 }
    );
  }
}
