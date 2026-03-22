import { col } from '../db';
import { shortId } from '../utils';
import { getProvider } from '../llm/provider';
import { buildFeedGenerationPrompt } from '../llm/prompts/mentor';

export async function generateFeedItems(schoolId: string, interests?: string[], subjects?: string[]): Promise<any[]> {
  const targetInterests = interests || await getPopularInterests(schoolId);
  const targetSubjects = subjects || ['Mathematics', 'Science', 'English', 'History', 'Art'];

  const recentItems = await col('feed_items')
    .find({ school_id: schoolId })
    .sort({ created_at: -1 })
    .limit(5)
    .project({ title: 1 })
    .toArray();
  const recentTitles = recentItems.map(i => i.title);

  const provider = await getProvider();
  const prompt = buildFeedGenerationPrompt({
    interests: targetInterests,
    subjects: targetSubjects,
    recentInteractions: recentTitles,
  });

  const response = await provider.complete([
    { role: 'system', content: 'You are a content curator for high school students. Return only valid JSON.' },
    { role: 'user', content: prompt },
  ], { temperature: 0.9, maxTokens: 2000 });

  let parsed: any[];
  try {
    const jsonStr = response.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    parsed = JSON.parse(jsonStr);
  } catch {
    return [];
  }

  if (!Array.isArray(parsed)) return [];

  const docs = parsed.map(item => ({
    item_id: `feed_${shortId()}`,
    school_id: schoolId,
    title: String(item.title || ''),
    description: String(item.description || ''),
    url: String(item.url || ''),
    image_url: null,
    category: String(item.category || 'general'),
    tags: Array.isArray(item.tags) ? item.tags.map(String) : [],
    source: 'ai_generated' as const,
    created_at: new Date(),
  })).filter(d => d.title && d.description);

  if (docs.length > 0) {
    await col('feed_items').insertMany(docs);
  }

  return docs.map(({ ...d }) => {
    const { ...clean } = d as any;
    delete clean._id;
    return clean;
  });
}

async function getPopularInterests(schoolId: string): Promise<string[]> {
  const allInterests = await col('student_interests')
    .find({ school_id: schoolId })
    .project({ interests: 1 })
    .toArray();

  const counts = new Map<string, number>();
  for (const doc of allInterests) {
    for (const interest of doc.interests || []) {
      counts.set(interest, (counts.get(interest) || 0) + 1);
    }
  }

  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([interest]) => interest);
}
