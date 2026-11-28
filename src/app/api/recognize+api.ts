import catalog from '@/data/catalog.json';
import { parseExhibitId } from '@/lib/logic';
import { chat } from '@/server/omlx';
import { decodeJpeg, savePhoto } from '@/server/photos';
import { readJson } from '@/server/request';

// ponytail: no auth or rate limit; fine on a dev network, required before going public.
export async function POST(request: Request) {
  const body = await readJson(request, 8_000_000);
  const candidates = catalog.exhibits.filter((exhibit) => exhibit.museumId === body?.museumId);
  const jpeg = decodeJpeg(body?.image);
  if (!candidates.length || !jpeg) {
    return Response.json({ error: 'bad_request' }, { status: 400 });
  }

  try {
    // Saved only with the visitor's consent.
    if (body?.store === true) await savePhoto(jpeg);

    // ponytail: every candidate goes into one prompt; use image embeddings for a large catalog.
    const list = candidates.map((exhibit) => `${exhibit.id}: ${exhibit.visual}`).join('\n');
    const reply = await chat([
      {
        role: 'user',
        content: [
          {
            type: 'image_url',
            image_url: { url: `data:image/jpeg;base64,${jpeg.toString('base64')}` },
          },
          {
            type: 'text',
            text: `Which of these museum exhibits is the main object in the photo?\n${list}\nReply with only the id. If none of them is clearly shown, reply NONE.`,
          },
        ],
      },
    ]);
    return Response.json({
      exhibitId: parseExhibitId(
        reply,
        candidates.map((exhibit) => exhibit.id)
      ),
    });
  } catch (error) {
    console.error('recognize failed:', error);
    return Response.json({ error: 'unavailable' }, { status: 502 });
  }
}
