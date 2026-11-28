// Server only: import this from +api.ts files, never from app code (it reads the API key).

type Part = { type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } };
type Message = { role: 'system' | 'user'; content: string | Part[] };

export async function chat(messages: Message[]): Promise<string> {
  const baseUrl = process.env.OMLX_BASE_URL || 'http://127.0.0.1:8282/v1';
  // Always explicit: the server's default model is uncensored and cannot see images.
  const model = process.env.OMLX_MODEL || 'Qwen3.5-4B-MLX-4bit';

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.OMLX_API_KEY ?? ''}`,
    },
    body: JSON.stringify({
      model,
      messages,
      max_tokens: 400,
      temperature: 0.2,
      chat_template_kwargs: { enable_thinking: false },
    }),
    signal: AbortSignal.timeout(75_000),
  });
  if (!response.ok) throw new Error(`oMLX HTTP ${response.status}: ${await response.text()}`);

  const data = await response.json();
  const text = String(data.choices?.[0]?.message?.content ?? '')
    .replace(/<think>[\s\S]*?<\/think>/g, '')
    .trim();
  if (!text) throw new Error('oMLX returned an empty answer');
  return text;
}
