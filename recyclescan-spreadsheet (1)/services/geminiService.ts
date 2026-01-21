
import { GoogleGenAI, Type } from "@google/genai";
import { ExtractionResult } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const extractReceiptData = async (base64Data: string, mimeType: string = "image/jpeg"): Promise<ExtractionResult> => {
  const model = "gemini-3-flash-preview";

  const response = await ai.models.generateContent({
    model,
    contents: {
      parts: [
        {
          inlineData: {
            mimeType,
            data: base64Data.includes(',') ? base64Data.split(',')[1] : base64Data,
          },
        },
        {
          text: `You are a high-precision document extraction engine for recycling receipts. 
          Extract all line items. For each entry, capture:
          - date: Format as YYYY-MM-DD (standardize if found as MM/DD/YY).
          - ticketNo: The receipt number or ticket reference.
          - item: Short, clean description (e.g., 'ALUM CAN', 'PLASTIC #1').
          - gross: Numerical weight.
          - tare: Numerical weight.
          - net: Numerical weight.
          - price: Unit price per pound or unit.
          - amount: Final dollar amount for that line item.
          - category: Assign one of: 'Aluminum', 'Plastic', 'Glass', 'Paper', 'Metal', or 'Other'.
          
          If a field like 'gross' or 'tare' is missing, set it equal to 'net' or '0' respectively. 
          Ensure all numbers are floats. Return valid JSON.`,
        },
      ],
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                date: { type: Type.STRING },
                ticketNo: { type: Type.STRING },
                item: { type: Type.STRING },
                gross: { type: Type.NUMBER },
                tare: { type: Type.NUMBER },
                net: { type: Type.NUMBER },
                price: { type: Type.NUMBER },
                amount: { type: Type.NUMBER },
                category: { type: Type.STRING },
              },
              required: ["item", "amount", "category"],
            },
          },
        },
      },
    },
  });

  try {
    const text = response.text || '{"items": []}';
    return JSON.parse(text);
  } catch (error) {
    console.error("Failed to parse Gemini response:", error);
    return { items: [] };
  }
};
