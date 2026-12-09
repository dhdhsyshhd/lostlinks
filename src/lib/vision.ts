import type { ItemCategory, VisionAttributes } from './types';

const COLOR_KEYWORDS = [
  'black',
  'white',
  'red',
  'blue',
  'navy',
  'green',
  'gray',
  'grey',
  'silver',
  'gold',
  'brown',
  'tan',
  'pink',
  'purple',
  'yellow',
  'orange',
  'clear',
];

const KNOWN_BRANDS = [
  'fossil',
  'apple',
  'hydro flask',
  'hydroflask',
  'casio',
  'nike',
  'adidas',
  'samsung',
  'dell',
  'anker',
  'sony',
  'ray-ban',
  'casetify',
  'pearson',
  'jansport',
  'ti-84',
];

const MARK_PHRASES = [
  'red sticker',
  'star sticker',
  'sticker',
  'scratch',
  'scuff',
  'dent',
  'crack',
  'keychain',
  'lanyard',
  'tag',
  'patch',
  'engraving',
  'initials',
  'tape',
];

/**
 * Extracts structured VisionAttributes from text/image.
 * In demo mode (no server GEMINI_API_KEY configured), deterministically extracts attributes
 * locally without requiring any API key. If `/api/analyze-image` is available and configured
 * server-side with GEMINI_API_KEY, uses that response first.
 */
export async function analyzeItemVision(params: {
  photoDataUrl?: string;
  title: string;
  description: string;
  category: ItemCategory;
}): Promise<{ vision: VisionAttributes; mode: 'demo-local' | 'gemini-serverless' }> {
  const { photoDataUrl, title, description, category } = params;

  // Try optional serverless Gemini Vision endpoint only when explicitly enabled
  const serverVisionEnabled =
    typeof import.meta !== 'undefined' &&
    (import.meta as { env?: Record<string, string> }).env?.VITE_ENABLE_SERVER_VISION === 'true';

  if (serverVisionEnabled && photoDataUrl && photoDataUrl.startsWith('data:image/jpeg')) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3000);
      const res = await fetch('/api/analyze-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageDataUrl: photoDataUrl, hintCategory: category }),
        signal: controller.signal,
      });
      clearTimeout(timeout);
      if (res.ok) {
        const json = (await res.json()) as { configured?: boolean; vision?: VisionAttributes };
        if (json.configured && json.vision) {
          return { vision: json.vision, mode: 'gemini-serverless' };
        }
      }
    } catch {
      // Gracefully fall back to local demo vision extraction
    }
  }

  return {
    vision: extractVisionLocally(title, description, category),
    mode: 'demo-local',
  };
}

export function extractVisionLocally(
  title: string,
  description: string,
  category: ItemCategory
): VisionAttributes {
  const combined = `${title} ${description}`.toLowerCase();

  const colors = COLOR_KEYWORDS.filter((c) => new RegExp(`\\b${c}\\b`, 'i').test(combined)).map(
    (c) => (c === 'grey' ? 'gray' : c)
  );
  const uniqueColors = Array.from(new Set(colors));
  if (uniqueColors.length === 0) {
    uniqueColors.push('dark');
  }

  const foundBrand = KNOWN_BRANDS.find((b) => combined.includes(b));
  const brand = foundBrand
    ? foundBrand
        .split(' ')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ')
    : null;

  const visible_marks = MARK_PHRASES.filter((phrase) => combined.includes(phrase));

  let condition = 'good';
  if (combined.includes('new') || combined.includes('mint')) condition = 'like new';
  else if (combined.includes('scratch') || combined.includes('worn') || combined.includes('scuff'))
    condition = 'lightly worn';
  else if (combined.includes('crack') || combined.includes('tear') || combined.includes('rip'))
    condition = 'damaged';

  return {
    category,
    colors: uniqueColors,
    brand,
    visible_marks: Array.from(new Set(visible_marks)),
    condition,
  };
}
