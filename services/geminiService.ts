
import { GoogleGenAI, Type } from "@google/genai";
import { Rider } from "../types";

export const analyzeRideStatus = async (riders: Rider[], currentUser: Rider, destination: { lat: number, lng: number, label: string }) => {
  // Fix: Create the client inside the function to ensure it uses the most up-to-date API key
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const prompt = `
    Riders Data: ${JSON.stringify(riders)}
    Current User: ${JSON.stringify(currentUser)}
    Destination: ${JSON.stringify(destination)}
    
    Analyze the group's current performance. Who is ahead? Who is lagging? 
    Calculate rough estimates of distance between members and provide a friendly tactical suggestion for the group 
    (e.g., "The lead pack is 5km ahead, consider slowing down at the next gas station").
    Return the analysis in a structured format.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            statusList: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  riderName: { type: Type.STRING },
                  analysis: { type: Type.STRING },
                  isLeading: { type: Type.BOOLEAN }
                }
              }
            },
            recommendation: { type: Type.STRING }
          },
          required: ["summary", "statusList", "recommendation"]
        }
      }
    });

    // Fix: Access response.text as a property and handle potential undefined
    const text = response.text || "{}";
    return JSON.parse(text.trim());
  } catch (error) {
    console.error("AI Analysis Error:", error);
    return null;
  }
};
