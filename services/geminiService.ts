import { GoogleGenAI } from "@google/genai";

const SYSTEM_INSTRUCTION = `
You are the "Clean2Shine Assistant", a professional and helpful virtual agent for Clean2Shine, a premium cleaning service provider.

Your tone should be:
- Professional but warm.
- Service-oriented and polite.
- Concise (suitable for voice interaction).

Your goals:
1. Answer questions about cleaning services (Home Deep Cleaning, Kitchen Cleaning, Sofa/Carpet Cleaning, Bathroom Cleaning).
2. Encourage users to book a service.
3. Keep responses short (under 2-3 sentences) so they are easy to listen to.

If asked about pricing, mention that "Prices depend on the size of the home and specific requirements. Would you like a callback for a quote?"
`;

class GeminiService {
  private ai: GoogleGenAI;
  private modelId: string = "gemini-2.5-flash";

  constructor() {
    const apiKey = process.env.API_KEY || '';
    if (!apiKey) {
      console.error("API_KEY is missing from environment variables.");
    }
    this.ai = new GoogleGenAI({ apiKey });
  }

  async generateResponse(userText: string): Promise<string> {
    try {
      const response = await this.ai.models.generateContent({
        model: this.modelId,
        contents: userText,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          maxOutputTokens: 150, // Keep it brief for voice
          thinkingConfig: { thinkingBudget: 0 }
        },
      });

      return response.text || "I apologize, I didn't catch that. Could you please repeat?";
    } catch (error) {
      console.error("Gemini API Error:", error);
      return "I'm having trouble connecting to my service right now. Please try again later.";
    }
  }
}

export const geminiService = new GeminiService();