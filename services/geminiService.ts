import { GoogleGenAI, Modality } from "@google/genai";

const API_KEY = process.env.API_KEY || '';

// Initialize the client ONLY if the key is available to avoid immediate crashes if missing,
// though the app structure assumes it's there.
const ai = new GoogleGenAI({ apiKey: API_KEY });

/**
 * Generates a new image based on an input image and a text prompt using Gemini 2.5 Flash Image.
 * 
 * @param base64Data Raw base64 string (without data:image/ prefix)
 * @param mimeType Mime type of the input image
 * @param prompt Text instruction for the edit/generation
 * @returns The base64 string of the generated image
 */
export const generateImageVariation = async (
  base64Data: string, 
  mimeType: string, 
  prompt: string
): Promise<string> => {
  if (!API_KEY) {
    throw new Error("API Key is missing");
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            text: prompt,
          },
          {
            inlineData: {
              data: base64Data,
              mimeType: mimeType,
            },
          },
        ],
      },
      config: {
        responseModalities: [Modality.IMAGE],
      },
    });

    // Extract image from response
    const part = response.candidates?.[0]?.content?.parts?.[0];
    if (!part || !part.inlineData || !part.inlineData.data) {
      throw new Error("No image data returned from Gemini.");
    }

    return part.inlineData.data;
  } catch (error: any) {
    console.error("Gemini API Error:", error);
    throw new Error(error.message || "Failed to generate image");
  }
};