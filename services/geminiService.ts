
import { GoogleGenAI, Type } from "@google/genai";
import { FloralEvent, GeneratedCaption, ContentLanguage } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export async function generateSocialCaptions(
  event: FloralEvent,
  floristName: string,
  instagramHandle: string,
  facebookHandle: string,
  imageDescription: string,
  language: ContentLanguage
): Promise<GeneratedCaption[]> {
  const prompt = `
    You are a premium social media marketing expert working for a local florist shop named "${floristName}".
    Your goal is to convince customers to ORDER Porta Nova Red Naomi roses for the following occasion: ${event}.
    
    CONTENT REQUIREMENTS:
    1. Language: ${language}.
    2. Tone: Sophisticated, romantic, and professional.
    3. Target: End-consumers (B2C).
    4. Visual Context: ${imageDescription}.
    
    MANDATORY OUTPUT STRUCTURE (3 Options):
    - Title: A VERY SHORT, punchy call-to-action (max 5-7 words) that looks beautiful as a text overlay on a photo. 
      (Example: "The Ultimate Valentine's Gift" or "Everlasting Beauty at @${instagramHandle || floristName}").
    - Body: An engaging caption that explains why Porta Nova Red Naomi is the superior choice (scent, velvet petals, long vase life) and tells the customer how to order.
    - Hashtags: Must start with #portanova #Rednaomi followed by localized tags for ${language}.

    CRITICAL: 
    - Tailor the message to the specific visual: ${imageDescription}.
    - Ensure variety. Option 1: Romantic. Option 2: Quality/Professionalism. Option 3: Modern/Lifestyle.
    
    Return the response in valid JSON format.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: "Short title for image overlay" },
              body: { type: Type.STRING, description: "Persuasive B2C caption" },
              hashtags: { type: Type.STRING, description: "Localized hashtags" }
            },
            required: ["title", "body", "hashtags"]
          }
        }
      }
    });

    const text = response.text;
    if (!text) return [];
    return JSON.parse(text);
  } catch (error) {
    console.error("Gemini Error:", error);
    return [];
  }
}
