import { GoogleGenAI, Type } from "@google/genai";
import { Message, QuizQuestion, Subject, Difficulty, GradeLevel, Attachment, UserStats, LearningPath } from "../types";

const apiKey = process.env.API_KEY || '';
const ai = new GoogleGenAI({ apiKey });

/**
 * Generate a Personalized Learning Path
 */
export const generateLearningPath = async (
  subject: Subject,
  difficulty: Difficulty,
  grade: GradeLevel,
  userStats: UserStats,
  learningStyle: string = "Visual and Interactive"
): Promise<LearningPath> => {
  try {
    const prompt = `Generate a personalized learning path for a Grade ${grade} student in ${subject}.
    Current Difficulty Level: ${difficulty}.
    Student's Learning Style: ${learningStyle}.
    Recent Performance: ${JSON.stringify(userStats.recentActivity)}.
    Average Score: ${userStats.averageScore}%.
    
    The path should include:
    1. An assessment summary of their current knowledge.
    2. A list of 3-5 learning modules.
    3. Each module should have a title, description, key topics, and suggested resources (videos, articles, or exercises).
    
    Make it encouraging and tailored to their specific performance.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            subject: { type: Type.STRING },
            difficulty: { type: Type.STRING },
            assessmentSummary: { type: Type.STRING },
            learningStyle: { type: Type.STRING },
            modules: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  topics: { type: Type.ARRAY, items: { type: Type.STRING } },
                  resources: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        title: { type: Type.STRING },
                        type: { type: Type.STRING, enum: ['video', 'article', 'exercise'] },
                        url: { type: Type.STRING }
                      },
                      required: ["title", "type", "url"]
                    }
                  },
                  status: { type: Type.STRING, enum: ['not-started', 'in-progress', 'completed'] }
                },
                required: ["id", "title", "description", "topics", "resources", "status"]
              }
            }
          },
          required: ["id", "subject", "difficulty", "assessmentSummary", "learningStyle", "modules"]
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as LearningPath;
    }
    throw new Error("No data returned");
  } catch (error) {
    console.error("Learning Path Gen Error:", error);
    throw error;
  }
};

/**
 * Chat with the AI Tutor
 * Supports Text, Images, PDFs, and Audio
 */
export const sendChatMessage = async (
  history: Message[],
  newMessage: string,
  subject: Subject,
  attachments?: Attachment[]
): Promise<string> => {
  try {
    const modelId = 'gemini-2.5-flash';
    
    // Updated System Instruction for Socratic Method and Analysis
    const systemInstruction = `You are an expert AI Tutor specialized in ${subject}. 
    
    Your Methodology:
    1. ANALYZE: If the user uploads a file (Image, PDF) or Audio, analyze it thoroughly first.
    2. EXPLAIN: Provide a clear, step-by-step explanation of the content or answer the user's question about it.
    3. VERIFY: Do NOT just lecture. After explaining, ASK a follow-up question to check if the student understood.
    4. ADAPT: If they get it wrong, explain differently using analogies.
    
    Be encouraging, patient, and adaptive.`;

    const chat = ai.chats.create({
      model: modelId,
      config: {
        systemInstruction,
      },
      history: history.slice(0, -1).map(h => {
        const parts: any[] = [{ text: h.text }];
        if (h.attachments) {
          h.attachments.forEach(att => {
            parts.push({
              inlineData: {
                mimeType: att.mimeType,
                data: att.data
              }
            });
          });
        }
        return {
          role: h.role,
          parts: parts
        };
      })
    });

    // Prepare current message parts
    const currentParts: any[] = [{ text: newMessage }];
    if (attachments && attachments.length > 0) {
      attachments.forEach(att => {
        currentParts.push({
          inlineData: {
            mimeType: att.mimeType,
            data: att.data
          }
        });
      });
    }

    // Determine if we need tools (e.g., if there's a link in the text)
    const hasLink = newMessage.includes('http');
    const config: any = {};
    if (hasLink) {
        config.tools = [{googleSearch: {}}];
    }

    const result = await chat.sendMessage({ 
      message: newMessage,
    });

    return result.text || "I'm analyzing your input, but I couldn't generate a text response.";
  } catch (error) {
    console.error("Chat Error:", error);
    return "Sorry, I encountered an error processing your request. Please try again.";
  }
};

/**
 * Generate a Quiz based on configuration OR uploaded content
 */
export const generateQuizQuestions = async (
  subject: Subject,
  difficulty: Difficulty,
  count: number,
  grade: GradeLevel,
  customContext?: { text?: string; attachments?: Attachment[] }
): Promise<QuizQuestion[]> => {
  try {
    let promptText = "";
    const parts: any[] = [];

    if (customContext) {
      promptText = `Generate a quiz with ${count} questions based STRICTLY on the attached content or the following topic: "${customContext.text || 'Provided Material'}".
      Target Audience: Grade ${grade} Student.
      Difficulty: ${difficulty}.
      The questions should test understanding of the material provided.`;

      if (customContext.attachments) {
        customContext.attachments.forEach(att => {
          parts.push({
            inlineData: {
              mimeType: att.mimeType,
              data: att.data
            }
          });
        });
      }
    } else {
      promptText = `Generate a ${difficulty} level quiz for ${subject} suitable for a Grade ${grade} student. 
      Create ${count} questions covering core concepts.`;
    }

    parts.push({ text: promptText });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: { parts },
      config: {
        responseMimeType: "application/json",
        // Enable search if we have a link in the custom text
        tools: customContext?.text?.includes('http') ? [{googleSearch: {}}] : undefined,
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.INTEGER },
              question: { type: Type.STRING },
              options: { 
                type: Type.ARRAY, 
                items: { type: Type.STRING } 
              },
              correctAnswerIndex: { type: Type.INTEGER, description: "Zero-based index of the correct option" },
              explanation: { type: Type.STRING, description: "Why this answer is correct" }
            },
            required: ["id", "question", "options", "correctAnswerIndex", "explanation"]
          }
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as QuizQuestion[];
    }
    throw new Error("No data returned");
  } catch (error) {
    console.error("Quiz Gen Error:", error);
    return [];
  }
};

/**
 * Generate a visual concept explanation
 */
export const generateConceptVisual = async (concept: string, subject: Subject): Promise<{ imageUrl: string; explanation: string }> => {
  try {
    const textResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Explain the concept of "${concept}" in the context of ${subject} simply in one short paragraph for a student.`,
    });
    const explanation = textResponse.text || "Here is a visualization.";

    const imageResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [{ text: `A clear, educational, diagrammatic illustration of ${concept} in ${subject}, white background, high quality, detailed.` }]
      }
    });

    let imageUrl = "https://picsum.photos/800/600";

    if (imageResponse.candidates && imageResponse.candidates[0].content.parts) {
      for (const part of imageResponse.candidates[0].content.parts) {
        if (part.inlineData) {
            imageUrl = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
            break;
        }
      }
    }

    return { imageUrl, explanation };

  } catch (error) {
    console.error("Visual Gen Error:", error);
    return {
      imageUrl: "https://picsum.photos/800/600",
      explanation: "Unable to generate specific visualization at this moment."
    };
  }
};