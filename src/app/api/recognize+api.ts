import catalog from '@/data/catalog.json';
import { parseExhibitId, pickMatch } from '@/lib/logic';
import { referenceDistances } from '@/server/match';
import { chat } from '@/server/omlx';
import { decodeJpeg, savePhoto } from '@/server/photos';
import { readJson } from '@/server/request';

// Calibrate on real exhibit photos: every request logs the distances it saw.
const MAX_DISTANCE = Number(process.env.MATCH_MAX_DISTANCE || 0.4);
const MIN_MARGIN = Number(process.env.MATCH_MIN_MARGIN || 0.05);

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
    return Response.json({ exhibitId: await recognize(jpeg, candidates) });
  } catch (error) {
    console.error('recognize failed:', error);
    return Response.json({ error: 'unavailable' }, { status: 502 });
  }
}

/** Reference photos first; the vision model only for exhibits that have none. */
async function recognize(jpeg: Buffer, candidates: typeof catalog.exhibits) {
  const distances = await referenceDistances(
    jpeg,
    candidates.map((exhibit) => exhibit.id)
  );
  if (distances.length) {
    console.log(
      'match distances:',
      distances.map((item) => `${item.id}=${item.distance.toFixed(3)}`).join(' ')
    );
  }
  const matched = pickMatch(distances, MAX_DISTANCE, MIN_MARGIN);
  if (matched) return matched;

  const unphotographed = candidates.filter(
    (exhibit) => !distances.some((item) => item.id === exhibit.id)
  );
  if (!unphotographed.length) return null;

  const list = unphotographed.map((exhibit) => `${exhibit.id}: ${exhibit.visual}`).join('\n');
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
  return parseExhibitId(
    reply,
    unphotographed.map((exhibit) => exhibit.id)
  );
}
