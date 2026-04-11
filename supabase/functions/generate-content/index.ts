/**
 * generate-content — Supabase Edge Function (Deno)
 *
 * Serves as the secure backend proxy between the client app and the
 * OpenAI API. The OPENAI_API_KEY is stored as a Supabase secret and
 * never exposed to the browser.
 *
 * ── Request ──────────────────────────────────────────────────────
 *   POST /generate-content
 *   Content-Type: application/json
 *
 *   {
 *     "contentType": "story" | "quiz" | "game",
 *     "userLevel":   "A0" | "A1" | "A2" | "B1" | "B2" | "C1" | "C2",
 *     "topicSlug":   string
 *   }
 *
 * ── Response ─────────────────────────────────────────────────────
 *   200 OK
 *   {
 *     "ok": true,
 *     "content": { … generated content object … },
 *     "model": "gpt-4o-mini",
 *     "usage": { "prompt_tokens": N, "completion_tokens": N, "total_tokens": N }
 *   }
 *
 *   4xx/5xx
 *   { "ok": false, "error": "description" }
 */

import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';

// ─── CORS headers ────────────────────────────────────────────────

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, apikey, x-client-info',
};

/** Shorthand to return a JSON response with CORS headers. */
function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
  });
}

// ─── Validation ──────────────────────────────────────────────────

const VALID_CONTENT_TYPES = ['story', 'quiz', 'game'] as const;
type ContentType = (typeof VALID_CONTENT_TYPES)[number];

const VALID_LEVELS = ['A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
type CEFRLevel = (typeof VALID_LEVELS)[number];

interface GenerateRequest {
  contentType: ContentType;
  userLevel: CEFRLevel;
  topicSlug: string;
}

function validateRequest(body: unknown): GenerateRequest {
  if (!body || typeof body !== 'object') {
    throw new Error('Request body must be a JSON object.');
  }

  const { contentType, userLevel, topicSlug } = body as Record<string, unknown>;

  if (!VALID_CONTENT_TYPES.includes(contentType as ContentType)) {
    throw new Error(
      `Invalid contentType "${contentType}". Must be one of: ${VALID_CONTENT_TYPES.join(', ')}.`
    );
  }

  if (!VALID_LEVELS.includes(userLevel as CEFRLevel)) {
    throw new Error(
      `Invalid userLevel "${userLevel}". Must be one of: ${VALID_LEVELS.join(', ')}.`
    );
  }

  if (typeof topicSlug !== 'string' || topicSlug.trim().length === 0) {
    throw new Error('topicSlug must be a non-empty string.');
  }

  return {
    contentType: contentType as ContentType,
    userLevel: userLevel as CEFRLevel,
    topicSlug: (topicSlug as string).trim(),
  };
}

// ─── Prompt builders ─────────────────────────────────────────────

/**
 * Returns a system prompt tailored to the content type.
 * These will be expanded significantly as we build out each
 * content type — for now they establish the contract.
 */
function buildSystemPrompt(contentType: ContentType, userLevel: CEFRLevel): string {
  const levelDescriptions: Record<CEFRLevel, string> = {
    A0: 'absolute beginner with no English knowledge',
    A1: 'beginner who knows basic words and simple phrases',
    A2: 'elementary learner who can form simple sentences',
    B1: 'intermediate learner who can handle most travel situations',
    B2: 'upper-intermediate learner with fluent conversational ability',
    C1: 'advanced learner with nuanced expression',
    C2: 'proficient, near-native speaker',
  };

  const base = [
    'You are an English teaching assistant for Israeli teenagers (age 12-15).',
    `The student is at CEFR level ${userLevel}: ${levelDescriptions[userLevel]}.`,
    'All content must be age-appropriate, engaging, and culturally relevant.',
    'Include Hebrew translations for difficult vocabulary.',
    'Keep responses in valid JSON format.',
  ].join(' ');

  switch (contentType) {
    case 'story':
      return [
        base,
        'Generate a complete lesson package that includes a short story AND post-reading activities.',
        '',
        'Return a JSON object with this EXACT structure:',
        '{',
        '  "story": {',
        '    "title": string,          // catchy English title',
        '    "content": string,         // the full story text (6-10 paragraphs, separated by \\n\\n)',
        '    "translation": string      // full Hebrew translation of the story',
        '  },',
        '  "glossary": [               // 6-10 key vocabulary words FROM the story',
        '    {',
        '      "word": string,          // English word or short phrase',
        '      "translation": string,   // Hebrew translation',
        '      "example": string        // example sentence using the word (from the story or new)',
        '    }',
        '  ],',
        '  "activities": {',
        '    "quiz": [                  // 5 multiple-choice comprehension questions about the story',
        '      {',
        '        "question": string,',
        `        "options": string[],    // exactly 4 options, difficulty matching ${userLevel} level`,
        '        "correctAnswerIndex": number,  // 0-based index of the correct option',
        '        "explanation": string   // brief Hebrew explanation of WHY the answer is correct',
        '      }',
        '    ],',
        '    "matching": [             // pairs taken directly from the glossary above',
        '      { "en": string, "he": string }',
        '    ],',
        '    "true_false": [           // 3 true/false statements based on the story',
        '      {',
        '        "statement": string,   // an English statement about the story',
        '        "isTrue": boolean,     // whether the statement is true or false',
        '        "explanation_he": string // brief Hebrew explanation of why it is true or false',
        '      }',
        '    ],',
        '    "scramble_sentences": [    // 2 interesting English sentences taken directly from the story',
        '      string',
        '    ],',
        '    "hangman_words": [         // 4-6 English words from the glossary for hangman',
        '      {',
        '        "word": string,        // the English word (single word, no spaces)',
        '        "hint_he": string      // Hebrew hint/translation',
        '      }',
        '    ]',
        '  }',
        '}',
        '',
        'IMPORTANT RULES:',
        `- Quiz difficulty MUST match CEFR ${userLevel}. For A0-A1 use simple recall questions. For B1+ use inference questions.`,
        '- The "matching" pairs must be taken from the glossary words — same words, same translations.',
        '- true_false: Mix of true and false statements. At least 1 must be true and 1 must be false.',
        '- scramble_sentences: Pick 2 short-to-medium sentences from the story. They should be grammatically interesting.',
        '- hangman_words: Pick single English words (no spaces) from the glossary. The hint is the Hebrew translation.',
        '- All Hebrew text must be grammatically correct.',
        '- The story must be age-appropriate for teenagers (12-15).',
        '- Return ONLY valid JSON, no markdown or extra text.',
      ].join('\n');

    case 'quiz':
      return `${base} Generate a quiz with 8-10 multiple-choice questions. Return JSON: { "title": string, "questions": { "question": string, "options": string[], "correct_index": number, "explanation": string, "explanation_he": string }[] }`;

    case 'game':
      return `${base} Generate a word-matching or fill-in-the-blank game. Return JSON: { "title": string, "game_type": "match" | "fill_blank", "instructions": string, "instructions_he": string, "items": { "prompt": string, "answer": string, "hint_he": string }[] }`;
  }
}

function buildUserPrompt(topicSlug: string): string {
  // Convert slug to readable topic name
  const topicName = topicSlug.replace(/-/g, ' ');
  return `Create content about the topic: "${topicName}". Make it fun and relevant for a teenager.`;
}

// ─── OpenAI call ─────────────────────────────────────────────────

interface OpenAIResponse {
  choices: { message: { content: string } }[];
  model: string;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

async function callOpenAI(
  systemPrompt: string,
  userPrompt: string
): Promise<{ content: Record<string, unknown>; model: string; usage: OpenAIResponse['usage'] }> {
  const apiKey = Deno.env.get('OPENAI_API_KEY');
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY is not configured. Set it via `supabase secrets set`.');
  }

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      response_format: { type: 'json_object' },
      temperature: 0.8,
      max_tokens: 4096,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenAI API error (${response.status}): ${errorText}`);
  }

  const data = (await response.json()) as OpenAIResponse;
  const raw = data.choices?.[0]?.message?.content;

  if (!raw) {
    throw new Error('OpenAI returned an empty response.');
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('OpenAI response was not valid JSON.');
  }

  return {
    content: parsed,
    model: data.model,
    usage: data.usage,
  };
}

// ─── Main handler ────────────────────────────────────────────────

serve(async (req: Request): Promise<Response> => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  // Only accept POST
  if (req.method !== 'POST') {
    return jsonResponse({ ok: false, error: 'Method not allowed. Use POST.' }, 405);
  }

  try {
    const body = await req.json();
    const { contentType, userLevel, topicSlug } = validateRequest(body);

    const systemPrompt = buildSystemPrompt(contentType, userLevel);
    const userPrompt = buildUserPrompt(topicSlug);

    const { content, model, usage } = await callOpenAI(systemPrompt, userPrompt);

    return jsonResponse({
      ok: true,
      content,
      contentType,
      userLevel,
      topicSlug,
      model,
      usage,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[generate-content]', message);

    const status = message.includes('Invalid') || message.includes('must be') ? 400 : 500;
    return jsonResponse({ ok: false, error: message }, status);
  }
});
