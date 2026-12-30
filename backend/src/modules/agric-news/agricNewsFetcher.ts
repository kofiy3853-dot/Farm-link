import cron from 'node-cron';
import { prisma } from '../../config/prisma.js';
import logger from '../../config/logger.js';

const CATEGORIES = ['Crops', 'Livestock', 'Market Prices', 'Weather', 'Pest & Disease', 'Government Policies', 'Agri Technology'];

// ─── Keyword categoriser (no API needed, used as fallback) ───────────────────

const CATEGORY_KEYWORDS: Record<string, string[]> = {
    'Pest & Disease': [
        'pest', 'disease', 'armyworm', 'blight', 'fungus', 'fungal', 'pathogen',
        'outbreak', 'infestation', 'weed', 'parasite', 'nematode', 'virus', 'bacterial',
        'mildew', 'rust', 'rot', 'locust', 'aphid', 'striga', 'noma', 'black pod',
    ],
    'Weather': [
        'weather', 'rainfall', 'drought', 'flood', 'climate', 'rain', 'temperature',
        'humidity', 'el niño', 'la niña', 'heat', 'dry spell', 'irrigation', 'monsoon',
        'seasonal', 'precipitation',
    ],
    'Market Prices': [
        'price', 'prices', 'market', 'cost', 'export', 'import', 'trade', 'commodity',
        'demand', 'supply', 'inflation', 'revenue', 'profit', 'margin', 'gdp',
        'economic', 'finance', 'investment', 'fertilizer trade', 'surge', 'decline',
        'cocoa price', 'maize price',
    ],
    'Government Policies': [
        'government', 'policy', 'minister', 'ministry', 'regulation', 'subsidy',
        'programme', 'program', 'initiative', 'law', 'ban', 'legislation', 'fund',
        'mofa', 'grant', 'budget', 'mda', 'ecowas', 'intervention', 'planting for food',
        'sovereignty', 'agrochemical', 'monitoring',
    ],
    'Livestock': [
        'livestock', 'cattle', 'poultry', 'chicken', 'goat', 'sheep', 'pig', 'fish',
        'aquaculture', 'dairy', 'beef', 'animal', 'veterinary', 'herd', 'feed',
    ],
    'Agri Technology': [
        'technology', 'digital', 'drone', 'sensor', 'satellite', 'ai', 'artificial intelligence',
        'machine learning', 'app', 'platform', 'fintech', 'agtech', 'precision',
        'phenotyping', 'vision', 'automation', 'innovation', 'startup',
    ],
};

function classifyByKeywords(text: string): string {
    const lower = text.toLowerCase();
    for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
        if (keywords.some(kw => lower.includes(kw))) return category;
    }
    return 'Crops';
}

// ─── OpenRouter AI summarisation ─────────────────────────────────────────────

async function summarizeArticle(content: string, title: string): Promise<{ summary: string; category: string }> {
    const keywordCategory = classifyByKeywords(title + ' ' + content);
    const openRouterKey = process.env.OPENROUTER_API_KEY;

    if (!openRouterKey || !content) {
        return {
            summary: content ? content.substring(0, 200) + '...' : title,
            category: keywordCategory,
        };
    }

    try {
        const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${openRouterKey}`,
                'Content-Type': 'application/json',
                'HTTP-Referer': 'https://farmlink.app',
                'X-Title': 'FarmLink Agric-News',
            },
            body: JSON.stringify({
                model: 'google/gemma-4-26b-a4b-it:free',
                max_tokens: 200,
                messages: [
                    {
                        role: 'system',
                        content: 'You are an agriculture expert summarizing news for farmers in Ghana and West Africa. Be concise and practical.',
                    },
                    {
                        role: 'user',
                        content: `Summarize this article in 2–3 sentences for a farmer, then choose ONE category from: ${CATEGORIES.join(', ')}.

Title: ${title}
Content: ${content.substring(0, 2000)}

Reply in this exact format:
CATEGORY: [category]
SUMMARY: [2-3 sentence summary]`,
                    },
                ],
            }),
            signal: AbortSignal.timeout(15_000),
        });

        if (!res.ok) {
            logger.warn(`OpenRouter API error: ${res.status} ${res.statusText}`);
            return { summary: content.substring(0, 200) + '...', category: keywordCategory };
        }

        const data = await res.json() as { choices?: { message?: { content?: string } }[] };
        const text = data.choices?.[0]?.message?.content ?? '';

        const catMatch = text.match(/CATEGORY:\s*(.+)/i);
        const sumMatch = text.match(/SUMMARY:\s*([\s\S]+)/i);

        let category = catMatch?.[1]?.trim() ?? keywordCategory;
        const summary = sumMatch?.[1]?.trim() ?? text.substring(0, 200) + '...';

        if (!CATEGORIES.includes(category)) category = keywordCategory;

        return { category, summary };
    } catch (error) {
        logger.error(`OpenRouter summarisation failed: ${error}`);
        return { summary: content.substring(0, 200) + '...', category: keywordCategory };
    }
}

// ─── NewsAPI fetcher ───────────────────────────────────────────────────────────

interface NewsApiArticle {
    title: string;
    description: string | null;
    content: string | null;
    url: string;
    urlToImage: string | null;
    source: { name: string };
    publishedAt: string;
}

async function fetchFromNewsApi(): Promise<NewsApiArticle[]> {
    const apiKey = process.env.NEWS_API_KEY;
    if (!apiKey) return [];

    const queries = [
        'agriculture Ghana farming crops',
        'West Africa farming food security harvest',
    ];

    const articles: NewsApiArticle[] = [];

    for (const q of queries) {
        try {
            const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(q)}&language=en&sortBy=publishedAt&pageSize=10&apiKey=${apiKey}`;
            const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });

            if (!res.ok) {
                logger.warn(`NewsAPI request failed for query "${q}": ${res.status} ${res.statusText}`);
                continue;
            }

            const data = await res.json() as { status: string; articles?: NewsApiArticle[] };
            if (data.status === 'ok' && Array.isArray(data.articles)) {
                articles.push(...data.articles.filter(a => a.url && a.title && !a.title.includes('[Removed]')));
            }
        } catch (err) {
            logger.warn(`NewsAPI fetch error for query "${q}": ${err}`);
        }
    }

    const seen = new Set<string>();
    return articles.filter(a => {
        if (seen.has(a.url)) return false;
        seen.add(a.url);
        return true;
    });
}

// ─── Main fetch-and-process ───────────────────────────────────────────────────
//
// There is deliberately no mock fallback. Earlier versions of this file seeded
// invented articles (impersonating the Ghana News Agency, MOFA, USAID…) with
// fresh timestamps whenever NEWS_API_KEY was missing, and they were rendered
// indistinguishably from real reporting. Without a key we now insert nothing
// and the news page shows its empty state instead.

export async function fetchAndProcessNews() {
    logger.info('Starting Agric-News fetch cycle...');
    try {
        const articles = await fetchFromNewsApi();

        if (articles.length === 0) {
            logger.info(
                process.env.NEWS_API_KEY
                    ? 'Agric-News: NewsAPI returned no articles — nothing was inserted.'
                    : 'Agric-News: NEWS_API_KEY not set — no articles fetched (no placeholder content is used).'
            );
            return;
        }

        let processedCount = 0;

        for (const article of articles) {
            if (!article.url || !article.title) continue;

            const exists = await prisma.agricNews.findUnique({ where: { url: article.url } });
            if (exists) continue;

            const content = article.content ?? article.description ?? '';
            const { summary, category } = await summarizeArticle(content, article.title);

            await prisma.agricNews.create({
                data: {
                    title: article.title,
                    summary,
                    content: content || null,
                    source: article.source?.name ?? 'Unknown',
                    image: article.urlToImage ?? null,
                    url: article.url,
                    category,
                    region: 'Overall',
                    published_at: new Date(article.publishedAt),
                },
            });

            processedCount++;
        }

        logger.info(`Agric-News fetch cycle complete. Processed ${processedCount} new articles.`);
    } catch (error) {
        logger.error(`Error during Agric-News fetch cycle: ${error}`);
    }
}

// ─── Scheduler ────────────────────────────────────────────────────────────────

export function initNewsScheduler() {
    cron.schedule('0 0,12 * * *', () => {
        void fetchAndProcessNews();
    });

    logger.info('Agric-News background scheduler initialized (runs every 12 hours).');
    setTimeout(() => void fetchAndProcessNews(), 5000);
}
