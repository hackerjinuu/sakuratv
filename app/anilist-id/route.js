// Older catalogue entries may have only a MyAnimeList ID. Never use it
// directly in AniEmbed, where the same number can identify another anime.
export async function GET(request) {
  const raw = new URL(request.url).searchParams.get('mal');
  if (!/^[1-9]\d{0,6}$/.test(raw)) return Response.json({ id: null }, { status: 400 });
  const mal = Number(raw);
  try {
    const response = await fetch('https://graphql.anilist.co', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        query: 'query ($mal: Int!) { Media(idMal: $mal, type: ANIME) { id idMal } }',
        variables: { mal },
      }),
      redirect: 'error',
      signal: AbortSignal.timeout(3500),
      next: { revalidate: 86400 },
    });
    if (!response.ok) throw new Error('AniList unavailable');
    const { data } = await response.json();
    const media = data?.Media;
    if (media?.idMal !== mal || !Number.isInteger(media.id) || media.id < 1) {
      return Response.json({ id: null }, { status: 404 });
    }
    return Response.json({ id: media.id }, {
      headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=86400' },
    });
  } catch {
    return Response.json({ id: null }, { status: 502 });
  }
}
