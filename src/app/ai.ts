import { Injectable } from '@angular/core';
import { GoogleGenAI, Type, Modality, ThinkingLevel } from "@google/genai";

@Injectable({
  providedIn: 'root'
})
export class AiService {
  private ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

  async generateCaptions(imageBase64: string): Promise<string[]> {
    const model = "gemini-3.1-pro-preview";
    const prompt = "Analyze this image and suggest 5 funny, witty, or trending meme captions that would work well with it. Return only a JSON array of strings.";
    
    const result = await this.ai.models.generateContent({
      model: model,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: imageBase64.split(',')[1] || imageBase64
            }
          },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: { type: Type.STRING }
        }
      }
    });

    try {
      return JSON.parse(result.text || "[]");
    } catch (e) {
      console.error("Failed to parse AI response", e);
      return ["When you realize...", "Me trying to...", "Nobody:", "POV:", "Wait, what?"];
    }
  }

  async editImage(imageBase64: string, editPrompt: string): Promise<string | null> {
    const model = "gemini-2.5-flash-image";
    const response = await this.ai.models.generateContent({
      model: model,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: imageBase64.split(',')[1] || imageBase64
            }
          },
          { text: editPrompt }
        ]
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  }

  async chat(message: string): Promise<string> {
    const chat = this.ai.chats.create({
      model: "gemini-3.1-pro-preview",
      config: {
        systemInstruction: "You are an expert AI assistant for the Mean Machine AI app. You are helpful, witty, and knowledgeable about sports and technology."
      }
    });
    const result = await chat.sendMessage({ message });
    return result.text || "I'm sorry, I couldn't process that.";
  }

  async generateImage(prompt: string, config: { aspectRatio?: string, imageSize?: string } = {}): Promise<string | null> {
    const model = "gemini-3-pro-image-preview";
    const response = await this.ai.models.generateContent({
      model: model,
      contents: { parts: [{ text: prompt }] },
      config: {
        imageConfig: {
          aspectRatio: config.aspectRatio || "1:1",
          imageSize: config.imageSize || "1K"
        }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  }

  async searchGrounding(query: string): Promise<string> {
    const response = await this.ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: query,
      config: {
        tools: [{ googleSearch: {} }]
      }
    });
    return response.text || "No search results found.";
  }

  async mapsGrounding(query: string, location?: { lat: number, lng: number }): Promise<string> {
    const response = await this.ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: query,
      config: {
        tools: [{ googleMaps: {} }],
        toolConfig: {
          retrievalConfig: {
            latLng: location ? { latitude: location.lat, longitude: location.lng } : undefined
          }
        }
      }
    });
    return response.text || "No map results found.";
  }

  async generateSpeech(text: string, voice = 'Kore'): Promise<string | null> {
    const response = await this.ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voice as 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr' }
          }
        }
      }
    });
    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || null;
  }

  async deepThinking(query: string): Promise<string> {
    const response = await this.ai.models.generateContent({
      model: "gemini-3.1-pro-preview",
      contents: query,
      config: {
        thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH }
      }
    });
    return response.text || "Thinking failed.";
  }

  async generateVideo(prompt: string, imageBase64?: string): Promise<unknown> {
    const operation = await this.ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: prompt,
      image: imageBase64 ? {
        imageBytes: imageBase64.split(',')[1] || imageBase64,
        mimeType: 'image/png'
      } : undefined,
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: '16:9'
      }
    });
    return operation;
  }

  async getOperationStatus(operation: unknown) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return await this.ai.operations.getVideosOperation({ operation: operation as any });
  }
}
