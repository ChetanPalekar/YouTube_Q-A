import OpenAI from 'openai';
import { z } from 'zod';
import { zodResponseFormat } from 'openai/helpers/zod';

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const IntentSchema = z.object({
    intent: z.enum(['agent_meta', 'general_knowledge']),
});

/**
 * agent_meta        -> question is about the assistant itself (who are you, what can you do)
 * video_question    -> question is likely about uploaded video content
 * general_knowledge -> question needs real-world/current info, unrelated to the assistant or videos
 */
export async function classifyIntent(question) {
    const response = await client.chat.completions.parse({
        model: 'gpt-4o-mini',
        messages: [
            {
                role: 'system',
                content:
                    'Classify the user question into exactly one category: ' +
                    '"agent_meta" (questions about who the assistant is, what it does, its capabilities), ' +
                    '"general_knowledge" (any real-world factual question).',
            },
            { role: 'user', content: question },
        ],
        response_format: zodResponseFormat(IntentSchema, 'intent'),
    });

    return response.choices[0].message.parsed.intent;
}