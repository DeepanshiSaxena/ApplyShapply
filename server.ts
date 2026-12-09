import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface InternshipPayload {
  title: string;
  company: string;
  location: string;
  workMode: string;
  category: string;
  eligibleYears: number[];
  requiredSkills: string[];
  deadline: string | null;
  stipend: string | null;
  description: string;
  responsibilities: string[];
  eligibility: string[];
  learningOutcomes: string[];
}

interface ProfilePayload {
  academicYear: number | null;
  course: string;
  skills: string[];
  interests: string[];
}

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeStringArray(value: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is string => typeof v === 'string')
    .map((v) => v.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function sanitizeInternshipPayload(raw: unknown): InternshipPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const title = sanitizeString(obj.title, 160);
  const company = sanitizeString(obj.company, 120);
  if (!title || !company) return null;

  const eligibleYears = Array.isArray(obj.eligibleYears)
    ? obj.eligibleYears
        .filter((y): y is number => typeof y === 'number' && Number.isInteger(y) && y >= 1 && y <= 5)
        .slice(0, 6)
    : [];

  return {
    title,
    company,
    location: sanitizeString(obj.location, 120) || 'Not specified',
    workMode: sanitizeString(obj.workMode, 30) || 'Not specified',
    category: sanitizeString(obj.category, 60) || 'General',
    eligibleYears,
    requiredSkills: sanitizeStringArray(obj.requiredSkills, 25, 60),
    deadline: typeof obj.deadline === 'string' && obj.deadline.trim() ? obj.deadline.trim().slice(0, 30) : null,
    stipend: typeof obj.stipend === 'string' && obj.stipend.trim() ? obj.stipend.trim().slice(0, 80) : null,
    description: sanitizeString(obj.description, 3500),
    responsibilities: sanitizeStringArray(obj.responsibilities, 15, 300),
    eligibility: sanitizeStringArray(obj.eligibility, 15, 300),
    learningOutcomes: sanitizeStringArray(obj.learningOutcomes, 15, 300),
  };
}

function sanitizeProfilePayload(raw: unknown): ProfilePayload {
  if (!raw || typeof raw !== 'object') {
    return { academicYear: null, course: '', skills: [], interests: [] };
  }
  const obj = raw as Record<string, unknown>;
  const year =
    typeof obj.academicYear === 'number' && Number.isInteger(obj.academicYear) && obj.academicYear >= 1 && obj.academicYear <= 5
      ? obj.academicYear
      : null;
  return {
    academicYear: year,
    course: sanitizeString(obj.course, 120),
    skills: sanitizeStringArray(obj.skills, 30, 60),
    interests: sanitizeStringArray(obj.interests, 10, 60),
  };
}

function formatInternshipContext(internship: InternshipPayload, profile: ProfilePayload): string {
  const eligibilityText =
    internship.eligibleYears.length > 0
      ? `Years ${internship.eligibleYears.join(', ')}`
      : 'Not specified in listing (do not invent or assume eligibility)';

  return [
    'INTERNSHIP RECORD:',
    `Title: ${internship.title}`,
    `Company: ${internship.company}`,
    `Location: ${internship.location} (${internship.workMode})`,
    `Category: ${internship.category}`,
    `Eligible Years: ${eligibilityText}`,
    `Required Skills: ${internship.requiredSkills.join(', ') || 'Not specified'}`,
    `Stipend: ${internship.stipend ?? 'Not specified'}`,
    `Deadline: ${internship.deadline ?? 'Not specified'}`,
    `Description: ${internship.description}`,
    `Responsibilities: ${internship.responsibilities.join(' | ') || 'Not specified'}`,
    `Eligibility Notes: ${internship.eligibility.join(' | ') || 'Not specified'}`,
    `Learning Outcomes: ${internship.learningOutcomes.join(' | ') || 'Not specified'}`,
    '',
    'STUDENT PROFILE:',
    `Academic Year: ${profile.academicYear ? `Year ${profile.academicYear}` : 'Not provided'}`,
    `Course: ${profile.course || 'Not provided'}`,
    `Skills: ${profile.skills.join(', ') || 'None listed yet'}`,
    `Interests: ${profile.interests.join(', ') || 'None listed yet'}`,
  ].join('\n');
}

function handleGeminiError(res: Response, err: unknown) {
  const message = err instanceof Error ? err.message : String(err);
  console.error('[ApplyBuddy API Error]', message);

  if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
    return res.status(429).json({
      error: 'ApplyBuddy AI quota is temporarily exhausted. Please try again later.',
      code: 'QUOTA_EXCEEDED',
    });
  }
  if (message.includes('403') || message.includes('400') || message.includes('API_KEY_INVALID')) {
    return res.status(503).json({
      error: 'ApplyBuddy AI service credentials are invalid or not authorized.',
      code: 'AI_AUTH_ERROR',
    });
  }
  return res.status(502).json({
    error: 'ApplyBuddy AI could not process this request right now. Please retry shortly.',
    code: 'AI_UPSTREAM_ERROR',
  });
}

const SYSTEM_BASE = `You are ApplyBuddy, a helpful, honest student internship advisor inside ApplyShapply.
Rules:
1. Ground every factual statement strictly in the provided INTERNSHIP RECORD and STUDENT PROFILE.
2. If eligibleYears is empty or stipend/deadline is Not specified, explicitly state it is not specified and advise checking the original source link—never guess or invent eligibility or stipend values.
3. Never promise or guarantee selection, interviews, or shortlisting.
4. Keep language friendly, clear, concise, and beginner-accessible for college students.`;

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/apply-buddy/health', (_req: Request, res: Response) => {
    const configured = getGeminiClient() !== null;
    res.json({
      configured,
      model: MODEL_NAME,
      provider: 'Google Gemini API (server-side)',
    });
  });

  app.post('/api/apply-buddy/explain', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'ApplyBuddy AI is not configured on the server (GEMINI_API_KEY missing).',
        code: 'AI_NOT_CONFIGURED',
      });
    }

    const internship = sanitizeInternshipPayload(req.body?.internship);
    if (!internship) {
      return res.status(400).json({ error: 'Valid internship details are required.' });
    }
    const profile = sanitizeProfilePayload(req.body?.profile);

    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Explain this internship in simple, jargon-free student language.\n\n${formatInternshipContext(internship, profile)}`,
        config: {
          systemInstruction: SYSTEM_BASE,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING },
              plainSummary: { type: Type.STRING },
              keyTakeaways: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              eligibilityNote: { type: Type.STRING },
            },
            required: ['headline', 'plainSummary', 'keyTakeaways', 'eligibilityNote'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json({
        ...parsed,
        disclaimer:
          'Generated by ApplyBuddy (Google Gemini API) using stored listing details. Verify official requirements on the original employer link.',
      });
    } catch (err) {
      return handleGeminiError(res, err);
    }
  });

  app.post('/api/apply-buddy/compare', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'ApplyBuddy AI is not configured on the server (GEMINI_API_KEY missing).',
        code: 'AI_NOT_CONFIGURED',
      });
    }

    const internship = sanitizeInternshipPayload(req.body?.internship);
    if (!internship) {
      return res.status(400).json({ error: 'Valid internship details are required.' });
    }
    const profile = sanitizeProfilePayload(req.body?.profile);

    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Compare the student's profile skills and academic year against this internship's listed requirements. Compute an approximate skill match percentage (0-100) strictly from listed skills, list matching skills, missing skills, an honest eligibility summary, and 3 actionable improvement suggestions.\n\n${formatInternshipContext(internship, profile)}`,
        config: {
          systemInstruction: SYSTEM_BASE,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING },
              matchingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
              missingSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
              approximateMatchPercent: { type: Type.INTEGER },
              eligibilitySummary: { type: Type.STRING },
              improvementSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: [
              'headline',
              'matchingSkills',
              'missingSkills',
              'approximateMatchPercent',
              'eligibilitySummary',
              'improvementSuggestions',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      const pct = Math.max(0, Math.min(100, Number(parsed.approximateMatchPercent) || 0));
      return res.json({
        ...parsed,
        approximateMatchPercent: pct,
        disclaimer:
          'Approximate skill alignment generated by ApplyBuddy (Google Gemini API) from stored skills only—not a hiring or selection prediction.',
      });
    } catch (err) {
      return handleGeminiError(res, err);
    }
  });

  app.post('/api/apply-buddy/interview-prep', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'ApplyBuddy AI is not configured on the server (GEMINI_API_KEY missing).',
        code: 'AI_NOT_CONFIGURED',
      });
    }

    const internship = sanitizeInternshipPayload(req.body?.internship);
    if (!internship) {
      return res.status(400).json({ error: 'Valid internship details are required.' });
    }
    const profile = sanitizeProfilePayload(req.body?.profile);

    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Create beginner-friendly interview preparation guidance for this internship: 4 relevant interview questions with concise suggested practice answers, 4 preparation tips, and 4 focused topics to revise.\n\n${formatInternshipContext(internship, profile)}`,
        config: {
          systemInstruction: SYSTEM_BASE,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING },
                    suggestedAnswer: { type: Type.STRING },
                  },
                  required: ['question', 'suggestedAnswer'],
                },
              },
              preparationTips: { type: Type.ARRAY, items: { type: Type.STRING } },
              topicsToRevise: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['headline', 'questions', 'preparationTips', 'topicsToRevise'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json({
        ...parsed,
        disclaimer:
          'Practice guide generated by ApplyBuddy (Google Gemini API) based on role requirements. Tailor answers honestly to your own projects.',
      });
    } catch (err) {
      return handleGeminiError(res, err);
    }
  });

  app.post('/api/apply-buddy/chat', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'ApplyBuddy AI is not configured on the server (GEMINI_API_KEY missing).',
        code: 'AI_NOT_CONFIGURED',
      });
    }

    const internship = sanitizeInternshipPayload(req.body?.internship);
    const message = sanitizeString(req.body?.message, 600);
    if (!internship || !message) {
      return res.status(400).json({ error: 'Internship context and a question message are required.' });
    }
    const profile = sanitizeProfilePayload(req.body?.profile);

    const historyRaw = Array.isArray(req.body?.history) ? req.body.history.slice(-6) : [];
    const historyTranscript = historyRaw
      .filter(
        (m: unknown): m is { role: string; text: string } =>
          Boolean(m && typeof m === 'object' && typeof (m as { text?: unknown }).text === 'string')
      )
      .map(
        (m: { role: string; text: string }) =>
          `${m.role === 'assistant' ? 'ApplyBuddy' : 'Student'}: ${sanitizeString(m.text, 500)}`
      )
      .join('\n');

    try {
      const prompt = [
        formatInternshipContext(internship, profile),
        historyTranscript ? `\nRECENT CONVERSATION:\n${historyTranscript}` : '',
        `\nSTUDENT QUESTION:\n${message}\n\nRespond concisely (3–6 sentences or crisp bullet points) grounded strictly in the listing and profile.`,
      ].join('\n');

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: prompt,
        config: {
          systemInstruction: SYSTEM_BASE,
        },
      });

      return res.json({
        reply: (response.text ?? '').trim() || 'I could not generate an answer right now. Please try rephrasing your question.',
        disclaimer:
          'ApplyBuddy (Google Gemini API) · Guidance only; always verify final details on the original employer source link.',
      });
    } catch (err) {
      return handleGeminiError(res, err);
    }
  });

  // Frontend serving (Vite dev middleware in dev, static dist in production)
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ApplyShapply server running on http://0.0.0.0:${PORT}`);
  });
}

createApp();
