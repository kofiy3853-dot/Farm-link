import { prisma } from './src/config/prisma.js';

const OPENROUTER_KEY = process.env.OPENROUTER_API_KEY;
const CATEGORIES = ['Crops', 'Livestock', 'Market Prices', 'Weather', 'Pest & Disease', 'Government Policies', 'Agri Technology'];

async function summarize(content: string, title: string) {
    if (!OPENROUTER_KEY) throw new Error('OPENROUTER_API_KEY not set');

    const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${OPENROUTER_KEY}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://farmlink.app',
            'X-Title': 'FarmLink',
        },
        body: JSON.stringify({
            model: 'google/gemma-4-26b-a4b-it:free',
            max_tokens: 200,
            messages: [
                { role: 'system', content: 'You are an agriculture expert summarizing news for farmers in Ghana.' },
                { role: 'user', content: `Summarize in 2–3 sentences for a farmer. Choose ONE category from: ${CATEGORIES.join(', ')}.

Title: ${title}
Content: ${content.substring(0, 2000)}

Reply EXACTLY:
CATEGORY: [category]
SUMMARY: [summary]` },
            ],
        }),
        signal: AbortSignal.timeout(20_000),
    });

    if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
    const data = await res.json() as { choices?: { message?: { content?: string } }[] };
    const text = data.choices?.[0]?.message?.content ?? '';

    const catMatch = text.match(/CATEGORY:\s*(.+)/i);
    const sumMatch = text.match(/SUMMARY:\s*([\s\S]+)/i);

    const category = CATEGORIES.includes(catMatch?.[1]?.trim() ?? '') ? catMatch![1].trim() : null;
    const summary = sumMatch?.[1]?.trim() ?? null;
    return { category, summary };
}

const articles = await prisma.agricNews.findMany();
console.log(`Re-summarising ${articles.length} articles with OpenRouter...\n`);

for (const a of articles) {
    try {
        const content = a.content ?? a.summary ?? a.title;
        const { category, summary } = await summarize(content, a.title);
        const update: Record<string, string> = {};
        if (category) update.category = category;
        if (summary) update.summary = summary;
        if (Object.keys(update).length) {
            await prisma.agricNews.update({ where: { id: a.id }, data: update });
            console.log(`✓ [${update.category ?? a.category}] ${a.title.slice(0, 60)}`);
        }
        // Delay to respect rate limits on free tier
        await new Promise(r => setTimeout(r, 4000));
    } catch (err) {
        console.log(`✗ Failed: ${a.title.slice(0, 50)} — ${err}`);
    }
}

console.log('\nDone.');
await prisma.$disconnect();
process.exit(0);
