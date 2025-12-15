import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisType } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const MODEL_NAME = "gemini-2.5-flash";

/**
 * Transcribes audio using Gemini's multimodal capabilities.
 */
export const transcribeAudio = async (
  base64Audio: string,
  mimeType: string
): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Audio,
            },
          },
          {
            text: `You are an expert medical transcriptionist. 
            Transcribe the provided medical audio accurately and verbatim. 
            Identify speakers (e.g., "Doctor:", "Patient:") if discernible.
            Format the text with clear paragraph breaks. 
            Do not add any introductory or concluding remarks, just the transcript.`,
          },
        ],
      },
    });

    return response.text || "No transcription available.";
  } catch (error) {
    console.error("Transcription error:", error);
    throw new Error("Failed to transcribe audio. Please try again.");
  }
};

/**
 * Analyzes the transcript to generate specific medical outputs (SOAP, Summary, etc.).
 */
export const analyzeTranscript = async (
  transcript: string,
  type: AnalysisType
): Promise<string> => {
  let prompt = "";

  switch (type) {
    case AnalysisType.SOAP:
      prompt = `Create a structured SOAP Note (Subjective, Objective, Assessment, Plan) based on the following transcript. Use Markdown formatting for headers and bullet points.`;
      break;
    case AnalysisType.SUMMARY:
      prompt = `Write a clear, simple summary of this consultation for the patient. Avoid complex jargon where possible, explaining terms if necessary. Use a friendly and professional tone.`;
      break;
    case AnalysisType.MEDICATIONS:
      prompt = `Extract a list of all medications, dosages, and instructions mentioned in the transcript. Format as a table or list. If no medications are mentioned, state "No medications found."`;
      break;
    case AnalysisType.ACTION_ITEMS:
      prompt = `List all follow-up actions, referrals, or lab tests ordered in the transcript.`;
      break;
    default:
      prompt = "Analyze this text.";
  }

  try {
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: {
        parts: [
          { text: prompt },
          { text: `\n\nTRANSCRIPT:\n${transcript}` },
        ],
      },
    });

    return response.text || "Analysis failed.";
  } catch (error) {
    console.error("Analysis error:", error);
    throw new Error("Failed to analyze transcript.");
  }
};