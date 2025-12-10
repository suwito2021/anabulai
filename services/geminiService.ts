import { GoogleGenAI } from "@google/genai";
import { ClassStats, Student, Question } from '../types';

const getAiClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    console.error("API Key is missing");
    return null;
  }
  return new GoogleGenAI({ apiKey });
};

export const generateClassInsight = async (
  stats: ClassStats,
  questions: Question[],
  students: Student[]
): Promise<string> => {
  const ai = getAiClient();
  if (!ai) return "API Key missing. Cannot generate insights.";

  const prompt = `
    Analyze the following class exam results.
    
    Stats:
    - Average Score: ${stats.averageScore}
    - Pass Rate: ${stats.passRate}%
    - Total Students: ${stats.totalStudents}
    
    Data Context:
    - Hardest Question ID: ${stats.hardestQuestionId || 'None'}
    
    Please provide a brief, encouraging, and professional summary for the teacher (in Indonesian). 
    Highlight the general performance and suggest 1 actionable tip.
    Keep it under 100 words.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text || "Tidak ada analisis tersedia.";
  } catch (error) {
    console.error("Error generating insight:", error);
    return "Gagal menghasilkan analisis AI.";
  }
};

export const gradeEssayAnswer = async (
  questionText: string,
  correctAnswerKey: string,
  studentAnswer: string,
  maxPoints: number
): Promise<number> => {
  const ai = getAiClient();
  if (!ai) return 0;

  const prompt = `
    Act as a strict but fair teacher. Grade the following student answer based on the correct answer key.
    
    Question: ${questionText}
    Correct Answer Logic: ${correctAnswerKey}
    Student Answer: ${studentAnswer}
    Max Points: ${maxPoints}
    
    Return ONLY a number representing the points awarded. Do not add text.
  `;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    const text = response.text?.trim();
    const points = parseFloat(text || "0");
    return isNaN(points) ? 0 : points;
  } catch (error) {
    console.error("Grading error", error);
    return 0;
  }
};