/**
 * Optional Serverless Vision Endpoint (e.g. Vercel Serverless Function / Node handler).
 * Reads GEMINI_API_KEY strictly from server environment variables so no API key ever reaches the browser.
 * If GEMINI_API_KEY is unset, returns { configured: false } so the client cleanly uses demo mode.
 */

interface VisionRequestBody {
  imageDataUrl?: string;
  hintCategory?: string;
}

interface ApiResponse {
  status: (code: number) => { json: (body: unknown) => void };
}

interface ApiRequest {
  method?: string;
  body?: VisionRequestBody;
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(200).json({ configured: false });
    return;
  }

  const { imageDataUrl, hintCategory } = req.body ?? {};
  if (!imageDataUrl || !imageDataUrl.startsWith('data:image/')) {
    res.status(400).json({ error: 'Missing valid base64 imageDataUrl' });
    return;
  }

  const [meta, base64Data] = imageDataUrl.split(',');
  const mimeMatch = meta.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64$/);
  const mimeType = mimeMatch?.[1] ?? 'image/jpeg';

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
    const prompt = [
      'Extract lost-and-found visual attributes from this photo as strict JSON only.',
      'Return exact shape: {"category": string, "colors": string[], "brand": string|null, "visible_marks": string[], "condition": string}.',
      'Privacy rule: NEVER transcribe full ID numbers, license numbers, or personal text; if an ID card is shown, return category "ID Card" and empty visible_marks.',
      hintCategory ? `Category hint: ${hintCategory}` : '',
    ]
      .filter(Boolean)
      .join(' ');

    const geminiRes = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mimeType, data: base64Data } },
            ],
          },
        ],
        generationConfig: { responseMimeType: 'application/json' },
      }),
    });

    if (!geminiRes.ok) {
      res.status(200).json({ configured: false });
      return;
    }

    const data = (await geminiRes.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '{}';
    const vision = JSON.parse(rawText);
    res.status(200).json({ configured: true, vision });
  } catch {
    res.status(200).json({ configured: false });
  }
}
