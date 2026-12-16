const DRIVE_ID_PATTERN = /^[a-zA-Z0-9_-]{8,128}$/;
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

function extractFileId(request: Request): string {
  const url = new URL(request.url);
  const paramId = url.searchParams.get('fileId')?.trim();
  if (paramId) return paramId;

  const segments = url.pathname.split('/').filter(Boolean);
  const last = segments[segments.length - 1] ?? '';
  try {
    return decodeURIComponent(last).trim();
  } catch {
    return last.trim();
  }
}

async function handleProxyRequest(request: Request): Promise<Response> {
  const fileId = extractFileId(request);
  if (!DRIVE_ID_PATTERN.test(fileId)) {
    return Response.json(
      { error: 'Invalid Google Drive file ID.' },
      { status: 400 },
    );
  }

  const downloadUrl = `https://drive.usercontent.google.com/download?id=${encodeURIComponent(
    fileId,
  )}&export=download&confirm=t`;

  const upstreamHeaders: Record<string, string> = {
    'User-Agent': USER_AGENT,
  };
  const rangeHeader = request.headers.get('range');
  if (rangeHeader) {
    upstreamHeaders.Range = rangeHeader;
  }

  try {
    const upstream = await fetch(downloadUrl, {
      method: request.method === 'HEAD' ? 'HEAD' : 'GET',
      headers: upstreamHeaders,
    });

    if (!upstream.ok && upstream.status !== 206) {
      return Response.json(
        { error: `Upstream Google Drive error (${upstream.status})` },
        { status: upstream.status },
      );
    }

    const resHeaders = new Headers();
    const contentType = upstream.headers.get('content-type');
    const contentLength = upstream.headers.get('content-length');
    const contentRange = upstream.headers.get('content-range');
    const acceptRanges = upstream.headers.get('accept-ranges');

    if (contentType) resHeaders.set('Content-Type', contentType);
    if (contentLength) resHeaders.set('Content-Length', contentLength);
    if (contentRange) resHeaders.set('Content-Range', contentRange);
    resHeaders.set('Accept-Ranges', acceptRanges || 'bytes');
    resHeaders.set('Cache-Control', 'public, max-age=3600, s-maxage=3600');

    return new Response(request.method === 'HEAD' ? null : upstream.body, {
      status: upstream.status,
      headers: resHeaders,
    });
  } catch {
    return Response.json(
      { error: 'Failed to stream file from Google Drive.' },
      { status: 502 },
    );
  }
}

export async function GET(request: Request): Promise<Response> {
  return handleProxyRequest(request);
}

export async function HEAD(request: Request): Promise<Response> {
  return handleProxyRequest(request);
}
