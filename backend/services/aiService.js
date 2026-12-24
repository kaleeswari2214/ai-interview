const { config, isAiConfigured } = require('../config/env');
const { AppError } = require('../middleware/errorMiddleware');
const { clampScore, ensureStringArray, extractJsonObject } = require('../utils/jsonUtils');
const { computeReadinessLevel } = require('../utils/constants');

function ensureConfigured() {
  if (!isAiConfigured()) {
    const keyName = config.ai.provider === 'openai' ? 'OPENAI_API_KEY' : 'GEMINI_API_KEY';
    throw new AppError(
      `AI API is not configured. Please set a valid ${keyName} in backend/.env and restart the server.`,
      503
    );
  }
}

async function callGemini(systemPrompt, userPrompt, temperature = 0.4) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    config.ai.geminiModel
  )}:generateContent?key=${encodeURIComponent(config.ai.geminiApiKey)}`;

  const payload = JSON.stringify({
    systemInstruction: {
      parts: [{ text: systemPrompt }],
    },
    contents: [
      {
        role: 'user',
        parts: [{ text: userPrompt }],
      },
    ],
    generationConfig: {
      temperature,
      responseMimeType: 'application/json',
    },
  });

  let response;
  let data = {};
  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(45000),
      body: payload,
    });

    data = await response.json().catch(() => ({}));
    if (response.ok) break;

    const retryable = response.status === 429 || response.status === 503;
    if (retryable && attempt < maxAttempts) {
      await new Promise((r) => setTimeout(r, 1500 * attempt));
      continue;
    }

    const apiMsg = data?.error?.message || `Gemini API returned HTTP ${response.status}`;
    throw new AppError(`AI provider error: ${apiMsg}`, 502);
  }

  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new AppError('Gemini API returned an empty response.', 502);
  }
  return {
    text,
    provider: 'gemini',
    model: config.ai.geminiModel,
  };
}

async function callOpenAI(systemPrompt, userPrompt, temperature = 0.4) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.ai.openaiApiKey}`,
    },
    signal: AbortSignal.timeout(45000),
    body: JSON.stringify({
      model: config.ai.openaiModel,
      temperature,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const apiMsg = data?.error?.message || `OpenAI API returned HTTP ${response.status}`;
    throw new AppError(`AI provider error: ${apiMsg}`, 502);
  }

  const text = data?.choices?.[0]?.message?.content;
  if (!text) {
    throw new AppError('OpenAI API returned an empty response.', 502);
  }
  return {
    text,
    provider: 'openai',
    model: config.ai.openaiModel,
  };
}

async function callAiJson(systemPrompt, userPrompt, temperature = 0.4) {
  ensureConfigured();
  const maxParseAttempts = 2;
  let lastErr = null;

  for (let attempt = 1; attempt <= maxParseAttempts; attempt++) {
    const result =
      config.ai.provider === 'openai'
        ? await callOpenAI(systemPrompt, userPrompt, temperature)
        : await callGemini(systemPrompt, userPrompt, temperature);

    try {
      const parsed = extractJsonObject(result.text);
      return { parsed, provider: result.provider, model: result.model };
    } catch (err) {
      lastErr = err;
      if (attempt < maxParseAttempts) continue;
    }
  }

  throw new AppError(`Could not parse AI JSON output: ${lastErr?.message || 'Invalid JSON'}`, 502);
}

const AIService = {
  async generateFirstQuestion(interview) {
    const questions = await this.generateAllQuestions({ ...interview, total_questions: 1 });
    return questions[0];
  },

  async generateAllQuestions(interview, previousQuestionTexts = []) {
    const count = Number(interview.total_questions) || 5;
    const systemPrompt =
      'You are an expert technical and HR interviewer. Respond ONLY with valid JSON. Never include markdown fences or extra commentary.';

    const avoidBlock =
      Array.isArray(previousQuestionTexts) && previousQuestionTexts.length > 0
        ? `\n\nIMPORTANT — Do NOT repeat, duplicate, or rephrase ANY of these previously asked questions:\n${previousQuestionTexts
            .slice(0, 35)
            .map((t, i) => `${i + 1}. ${t}`)
            .join('\n')}\nGenerate 100% NEW, fresh questions on different concepts and practical scenarios!`
        : '';

    const userPrompt = `Generate exactly ${count} distinct, fresh, realistic interview questions for this mock interview:
- Job Role: ${interview.job_role}
- Experience Level: ${interview.experience_level}
- Interview Category: ${interview.category}
- Difficulty: ${interview.difficulty}
- Session Seed: ${Date.now()}

Cover diverse important topics for the role. Order them naturally from foundational to deeper concepts.${avoidBlock}

Return JSON with this exact schema:
{
  "questions": [
    {
      "question_text": "Clear, realistic interview question",
      "topic_tag": "Short 2-4 word topic label",
      "correct_answer": "Clear, accurate, beginner-friendly ideal answer (4-6 concise sentences with a quick example if helpful)"
    }
  ]
}`;

    const { parsed } = await callAiJson(systemPrompt, userPrompt, 0.55);
    const rawList = Array.isArray(parsed.questions) ? parsed.questions : [];
    const cleaned = rawList
      .map((item) => ({
        question_text: String(item?.question_text || '').trim(),
        topic_tag: String(item?.topic_tag || interview.category).trim().slice(0, 100),
        correct_answer: String(item?.correct_answer || '').trim() || null,
      }))
      .filter((item) => item.question_text.length > 0);

    if (cleaned.length < count) {
      throw new AppError(
        `AI returned only ${cleaned.length} of ${count} requested questions. Please try again.`,
        502
      );
    }

    return cleaned.slice(0, count);
  },

  async generateCorrectAnswer({ interview, question }) {
    const systemPrompt =
      'You are a clear, supportive senior interviewer and mentor. Respond ONLY with valid JSON. Never include markdown fences.';

    const userPrompt = `Provide the ideal correct answer for this interview question so a beginner can learn easily:
- Job Role: ${interview.job_role}
- Experience Level: ${interview.experience_level}
- Category: ${interview.category}
- Difficulty: ${interview.difficulty}
- Question: ${question.question_text}

Return JSON with this exact schema:
{
  "correct_answer": "Clear, accurate, beginner-friendly ideal answer with a short example if helpful"
}`;

    const { parsed } = await callAiJson(systemPrompt, userPrompt);
    const answerText = String(parsed.correct_answer || '').trim();
    if (!answerText) {
      throw new AppError('AI failed to generate a correct answer for this question.', 502);
    }
    return answerText;
  },

  async evaluateAllAnswers({ interview, questionsWithAnswers }) {
    if (!Array.isArray(questionsWithAnswers) || questionsWithAnswers.length === 0) {
      return [];
    }

    const CHUNK_SIZE = 5;
    const allEvaluations = [];

    for (let i = 0; i < questionsWithAnswers.length; i += CHUNK_SIZE) {
      const chunk = questionsWithAnswers.slice(i, i + CHUNK_SIZE);
      const systemPrompt = `You are a fair, encouraging senior interviewer and mentor.
Evaluate every candidate answer strictly, accurately, and constructively so even beginners understand how to improve.
Score honestly (very short, random, gibberish, or irrelevant answers MUST receive low scores like 0-15).
Respond ONLY with valid JSON matching the exact schema.`;

      const itemsText = chunk
        .map(
          (q) =>
            `[question_id: ${q.id}] Question ${q.question_number} (${q.topic_tag || interview.category}):
${q.question_text}
Candidate's Answer:
${q.answer.answer_text}`
        )
        .join('\n\n---\n\n');

      const userPrompt = `Interview Context:
- Job Role: ${interview.job_role}
- Experience Level: ${interview.experience_level}
- Category: ${interview.category}
- Difficulty: ${interview.difficulty}

Evaluate all ${chunk.length} answers below:

${itemsText}

Return JSON with this exact schema:
{
  "evaluations": [
    {
      "question_id": number (exact question_id from above),
      "overall_score": number (0-100),
      "technical_knowledge_score": number (0-100),
      "answer_relevance_score": number (0-100),
      "clarity_score": number (0-100),
      "correctness_feedback": "Clear beginner-friendly assessment of correctness",
      "technical_accuracy_feedback": "Detailed note on technical accuracy and misconceptions",
      "communication_feedback": "Feedback on confidence, structure, and communication clarity",
      "what_you_did_well": ["point 1"],
      "what_you_missed": ["missing point 1"],
      "areas_to_improve": ["actionable tip 1"],
      "improved_answer": "A strong, clear sample improved answer",
      "recommended_topics": ["topic 1"]
    }
  ]
}`;

      const { parsed, provider, model } = await callAiJson(systemPrompt, userPrompt);
      const rawEvals = Array.isArray(parsed.evaluations) ? parsed.evaluations : [];
      const evalByQid = new Map();
      rawEvals.forEach((ev) => {
        const qid = Number(ev?.question_id);
        if (Number.isInteger(qid)) evalByQid.set(qid, ev);
      });

      chunk.forEach((q, idx) => {
        const ev = evalByQid.get(Number(q.id)) || rawEvals[idx] || {};
        allEvaluations.push({
          question_id: q.id,
          answer_id: q.answer.id,
          interview_id: interview.id,
          overall_score: clampScore(ev.overall_score),
          technical_knowledge_score: clampScore(ev.technical_knowledge_score),
          answer_relevance_score: clampScore(ev.answer_relevance_score),
          clarity_score: clampScore(ev.clarity_score),
          correctness_feedback: String(ev.correctness_feedback || 'Evaluation completed.').trim(),
          technical_accuracy_feedback: String(
            ev.technical_accuracy_feedback || 'Review technical fundamentals for this topic.'
          ).trim(),
          communication_feedback: String(
            ev.communication_feedback || 'Work on structuring answers clearly with examples.'
          ).trim(),
          what_you_did_well: ensureStringArray(ev.what_you_did_well, ['Attempted the question.']),
          what_you_missed: ensureStringArray(ev.what_you_missed, []),
          areas_to_improve: ensureStringArray(ev.areas_to_improve, []),
          improved_answer: String(ev.improved_answer || '').trim(),
          recommended_topics: ensureStringArray(ev.recommended_topics, []),
          ai_provider: provider,
          ai_model: model,
        });
      });
    }

    return allEvaluations;
  },

  async evaluateAnswerAndGenerateNext({ interview, question, answerText, previousQuestions, needsNext }) {
    const systemPrompt = `You are a fair, encouraging senior interviewer and mentor.
Evaluate the candidate's answer strictly and constructively so even beginners understand how to improve.
${
  needsNext
    ? 'You must ALSO generate the next interview question. Make it an adaptive "follow_up" question when digging deeper into a gap or detail in the candidate\'s latest answer makes sense, OR an "initial" question covering a fresh important topic for the role. Do NOT repeat previous questions.'
    : ''
}
Respond ONLY with valid JSON matching the requested schema.`;

    const priorSummary = previousQuestions
      .map((q) => `Q${q.question_number} [${q.topic_tag || 'general'}]: ${q.question_text}`)
      .join('\n');

    const nextSchema = needsNext
      ? `,
  "next_question": {
    "question_text": "Next realistic interview question",
    "question_type": "follow_up" or "initial",
    "topic_tag": "Short 2-4 word topic label"
  }`
      : '';

    const userPrompt = `Interview Context:
- Job Role: ${interview.job_role}
- Experience Level: ${interview.experience_level}
- Category: ${interview.category}
- Difficulty: ${interview.difficulty}
- Progress: Question ${question.question_number} of ${interview.total_questions}

Questions asked so far:
${priorSummary}

Current Question (${question.question_number}):
${question.question_text}

Candidate's Answer:
${answerText}

Return JSON with this exact schema:
{
  "overall_score": number (0-100),
  "technical_knowledge_score": number (0-100),
  "answer_relevance_score": number (0-100),
  "clarity_score": number (0-100),
  "correctness_feedback": "Clear beginner-friendly assessment of correctness",
  "technical_accuracy_feedback": "Detailed note on technical accuracy and misconceptions",
  "communication_feedback": "Feedback on confidence, structure, and communication clarity",
  "what_you_did_well": ["point 1", "point 2"],
  "what_you_missed": ["missing point 1", "missing point 2"],
  "areas_to_improve": ["actionable tip 1", "actionable tip 2"],
  "improved_answer": "A strong, clear sample improved answer",
  "recommended_topics": ["topic 1", "topic 2"]${nextSchema}
}`;

    const { parsed, provider, model } = await callAiJson(systemPrompt, userPrompt);

    const evaluation = {
      overall_score: clampScore(parsed.overall_score),
      technical_knowledge_score: clampScore(parsed.technical_knowledge_score),
      answer_relevance_score: clampScore(parsed.answer_relevance_score),
      clarity_score: clampScore(parsed.clarity_score),
      correctness_feedback:
        String(parsed.correctness_feedback || 'Evaluation completed.').trim(),
      technical_accuracy_feedback:
        String(parsed.technical_accuracy_feedback || 'Review technical fundamentals for this topic.').trim(),
      communication_feedback:
        String(parsed.communication_feedback || 'Work on structuring answers clearly with examples.').trim(),
      what_you_did_well: ensureStringArray(parsed.what_you_did_well, ['Attempted the question.']),
      what_you_missed: ensureStringArray(parsed.what_you_missed, []),
      areas_to_improve: ensureStringArray(parsed.areas_to_improve, []),
      improved_answer: String(parsed.improved_answer || '').trim(),
      recommended_topics: ensureStringArray(parsed.recommended_topics, []),
      ai_provider: provider,
      ai_model: model,
    };

    let nextQuestion = null;
    if (needsNext) {
      const nq = parsed.next_question || {};
      const nextText = String(nq.question_text || '').trim();
      if (!nextText) {
        throw new AppError('AI failed to generate the next interview question.', 502);
      }
      nextQuestion = {
        question_text: nextText,
        question_type: nq.question_type === 'follow_up' ? 'follow_up' : 'initial',
        topic_tag: String(nq.topic_tag || interview.category).trim().slice(0, 100),
      };
    }

    return { evaluation, nextQuestion };
  },

  async generateFinalReportSummary({ interview, answeredQuestions, overallPercentage }) {
    const systemPrompt =
      'You are a senior career coach summarizing a mock interview performance. Respond ONLY with valid JSON.';

    const digest = answeredQuestions
      .map(
        (q) =>
          `Q${q.question_number} (${q.topic_tag || interview.category}) - Score: ${
            q.evaluation.overall_score
          }/100 (Tech: ${q.evaluation.technical_knowledge_score}, Rel: ${
            q.evaluation.answer_relevance_score
          }, Clarity: ${q.evaluation.clarity_score})
  Strengths: ${(q.evaluation.what_you_did_well || []).join('; ')}
  Missed: ${(q.evaluation.what_you_missed || []).join('; ')}`
      )
      .join('\n\n');

    const userPrompt = `Interview Summary:
- Job Role: ${interview.job_role}
- Experience Level: ${interview.experience_level}
- Category: ${interview.category}
- Difficulty: ${interview.difficulty}
- Answered Questions: ${answeredQuestions.length} of ${interview.total_questions}
- Overall Percentage: ${overallPercentage.toFixed(1)}%

Question Evaluations:
${digest}

Return JSON with this exact schema:
{
  "summary_text": "Concise 2-4 sentence executive performance summary",
  "strong_areas": ["strong area 1", "strong area 2", "strong area 3"],
  "weak_areas": ["weak area 1", "weak area 2", "weak area 3"],
  "ai_recommendations": ["specific actionable study recommendation 1", "recommendation 2", "recommendation 3"],
  "readiness_level": "Needs Preparation" | "Developing" | "Interview Ready" | "Strong Hire Ready"
}`;

    const { parsed } = await callAiJson(systemPrompt, userPrompt);

    return {
      summary_text: String(
        parsed.summary_text ||
          `You completed ${answeredQuestions.length} of ${interview.total_questions} questions with an overall score of ${overallPercentage.toFixed(
            1
          )}%.`
      ).trim(),
      strong_areas: ensureStringArray(parsed.strong_areas, ['Consistent effort across questions.']),
      weak_areas: ensureStringArray(parsed.weak_areas, ['Review missed concepts from question feedback.']),
      ai_recommendations: ensureStringArray(parsed.ai_recommendations, [
        'Practice explaining answers clearly with real-world examples.',
      ]),
      readiness_level: computeReadinessLevel(overallPercentage),
    };
  },

  async generateCodingTask({ language, difficulty, topic, avoidTitles = [] }) {
    const systemPrompt =
      'You are a senior software engineer creating practical, beginner-friendly coding tasks. Respond ONLY with valid JSON. Never include markdown fences.';

    const avoidBlock =
      Array.isArray(avoidTitles) && avoidTitles.length > 0
        ? `\nDo NOT repeat these previous task titles: ${avoidTitles.slice(0, 20).join(', ')}.`
        : '';

    const userPrompt = `Generate ONE fresh, clear coding task:
- Language: ${language}
- Difficulty: ${difficulty}
- Topic: ${topic}
- Session Seed: ${Date.now()}${avoidBlock}

Important:
- For JavaScript, starter_code should include a clear function stub AND 2-3 sample console.log(...) calls at the bottom so clicking "Run Code" prints real output immediately.
- For HTML & CSS, starter_code should be a clean self-contained HTML snippet with a <style> tag.
- For Python / Java / SQL, starter_code should be clean runnable starter code with a clear TODO comment.

Return JSON with this exact schema:
{
  "title": "Short task title (e.g., Reverse Words in a Sentence)",
  "description": "Clear task problem description explaining exactly what to build",
  "examples": [
    { "input": "example input", "output": "expected output", "explanation": "short explanation" }
  ],
  "constraints": ["constraint 1", "constraint 2"],
  "starter_code": "clean starter code string",
  "hints": ["helpful hint 1", "helpful hint 2"],
  "solution_code": "clean working reference solution code"
}`;

    const { parsed } = await callAiJson(systemPrompt, userPrompt, 0.55);
    const title = String(parsed.title || '').trim();
    const description = String(parsed.description || '').trim();
    if (!title || !description) {
      throw new AppError('AI failed to generate a valid coding task. Please try again.', 502);
    }

    const examples = Array.isArray(parsed.examples)
      ? parsed.examples.map((ex) => ({
          input: String(ex?.input || '').trim(),
          output: String(ex?.output || '').trim(),
          explanation: String(ex?.explanation || '').trim(),
        }))
      : [];

    return {
      title,
      language,
      difficulty,
      topic,
      description,
      examples,
      constraints: ensureStringArray(parsed.constraints, []),
      starter_code: String(parsed.starter_code || '').trim(),
      hints: ensureStringArray(parsed.hints, []),
      solution_code: String(parsed.solution_code || '').trim(),
    };
  },

  async evaluateCodingSubmission({ task, code, language, runtimeOutput = '' }) {
    const systemPrompt =
      'You are an experienced coding interviewer evaluating a candidate\'s submitted code. Be accurate, fair, and beginner-friendly. Respond ONLY with valid JSON.';

    const userPrompt = `Evaluate this coding submission:

Task Title: ${task.title}
Language: ${language}
Difficulty: ${task.difficulty}
Task Description:
${task.description}

Examples:
${(task.examples || []).map((ex) => `Input: ${ex.input} -> Output: ${ex.output}`).join('\n')}

Candidate's Code:
${code}

${runtimeOutput ? `Actual Browser Runtime Output:\n${runtimeOutput}\n` : ''}

Return JSON with this exact schema:
{
  "score": number (0-100),
  "passed": boolean,
  "simulated_output": "Exact expected/actual output produced by running this code on sample inputs",
  "feedback": "Clear beginner-friendly review explaining correctness and logic",
  "bugs_or_issues": ["issue or edge case 1"],
  "suggestions": ["improvement tip 1"],
  "time_complexity": "e.g., O(n)",
  "space_complexity": "e.g., O(1)",
  "improved_code": "Clean optimal solution code"
}`;

    const { parsed, provider, model } = await callAiJson(systemPrompt, userPrompt, 0.3);
    return {
      score: clampScore(parsed.score),
      passed: Boolean(parsed.passed),
      simulated_output: String(parsed.simulated_output || '').trim(),
      feedback: String(parsed.feedback || 'Code evaluation completed.').trim(),
      bugs_or_issues: ensureStringArray(parsed.bugs_or_issues, []),
      suggestions: ensureStringArray(parsed.suggestions, []),
      time_complexity: String(parsed.time_complexity || '—').trim(),
      space_complexity: String(parsed.space_complexity || '—').trim(),
      improved_code: String(parsed.improved_code || '').trim(),
      ai_provider: provider,
      ai_model: model,
    };
  },
};

module.exports = AIService;
