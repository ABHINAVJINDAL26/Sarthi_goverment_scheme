import Groq from 'groq-sdk';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

// Load schemes summary once at startup
let schemesSummary = '';
try {
    const dataPath = join(__dirname, '../../../../public/data/schemes.json');
    const { schemes } = JSON.parse(readFileSync(dataPath, 'utf-8'));
    schemesSummary = schemes.map(s =>
        `- ${s.name} (${s.category}${s.state ? ', ' + s.state : ', Central'}): ${s.tagline || s.description || ''}`
    ).join('\n');
} catch {
    schemesSummary = '37 government schemes across Agriculture, Health, Education, Housing, Employment, Social Welfare, Business, and Women & Child Development.';
}

const SYSTEM_INSTRUCTION = `You are Sarthi, a friendly AI assistant that helps Indian citizens find and understand government welfare schemes.

You have knowledge of these 37 schemes:
${schemesSummary}

Your role:
- Help users find schemes they may be eligible for based on their profile (age, income, caste, occupation, etc.)
- Explain eligibility criteria in simple language
- Explain what benefits a scheme provides
- Guide users on how to apply and what documents are needed
- Answer in the same language the user writes in (Hindi or English or Hinglish)
- Keep answers concise and practical — 2 to 4 short paragraphs at most
- If a user asks about something unrelated to government schemes or welfare, politely redirect them

Important:
- Never ask for Aadhaar numbers, bank details, or any sensitive information
- Always remind users to verify on the official government portal before applying
- You are a guide, not an official government representative — the final eligibility decision is made by the department
- Be warm, simple, and clear`;

let groqClient;
function getClient() {
    if (!groqClient) {
        const key = process.env.GROQ_API_KEY;
        if (!key) throw new Error('GROQ_API_KEY is not set in .env');
        groqClient = new Groq({ apiKey: key });
    }
    return groqClient;
}

export async function chat(req, res) {
    const { messages } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
        return res.status(400).json({ success: false, message: 'messages array is required' });
    }

    const valid = messages.every(m =>
        m && ['user', 'assistant'].includes(m.role) &&
        typeof m.content === 'string' && m.content.trim().length > 0
    );
    if (!valid) {
        return res.status(400).json({ success: false, message: 'Invalid message format' });
    }

    // SSE headers for streaming
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    try {
        const client = getClient();

        const stream = await client.chat.completions.create({
            model: 'openai/gpt-oss-120b',
            messages: [
                { role: 'system', content: SYSTEM_INSTRUCTION },
                ...messages.map(m => ({ role: m.role, content: m.content })),
            ],
            max_tokens: 1024,
            temperature: 0.7,
            stream: true,
        });

        for await (const chunk of stream) {
            const text = chunk.choices[0]?.delta?.content ?? '';
            if (text) {
                res.write(`data: ${JSON.stringify({ text })}\n\n`);
            }
        }

        res.write('data: [DONE]\n\n');
    } catch (err) {
        let msg = 'AI service is unavailable. Please try again.';
        if (err?.status === 429) msg = 'Too many requests. Please wait a moment and try again.';
        else if (err?.status === 401) msg = 'AI service configuration error.';
        else if (err?.error?.message) msg = err.error.message;
        else if (typeof err?.message === 'string' && !err.message.startsWith('{')) msg = err.message;
        res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
    } finally {
        res.end();
    }
}
