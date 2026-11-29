import { NextResponse } from 'next/server';

const CHANNEL_ID = 'UClT7HW23OszZrY8tjuiAFKQ';
const RSS_URL = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNEL_ID}`;
const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';

export interface YouTubeVideoItem {
  id: string;
  title: string;
  published: string;
  thumbnail: string;
  url: string;
}

export interface YouTubePlaylistItem {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  itemCount: number;
  publishedAt: string;
  url: string;
}

function decodeXmlEntities(value: string): string {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function extractTag(block: string, tag: string): string {
  const match = block.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`));
  return match ? decodeXmlEntities(match[1].trim()) : '';
}

interface YouTubeApiPlaylistResponse {
  nextPageToken?: string;
  items?: Array<{
    id?: string;
    snippet?: {
      title?: string;
      description?: string;
      publishedAt?: string;
      thumbnails?: {
        high?: { url?: string };
        medium?: { url?: string };
        default?: { url?: string };
      };
    };
    contentDetails?: {
      itemCount?: number;
    };
  }>;
  error?: {
    message?: string;
  };
}

async function fetchChannelVideos(): Promise<{
  channelTitle: string;
  videos: YouTubeVideoItem[];
}> {
  const res = await fetch(RSS_URL, {
    next: { revalidate: 3600 },
  });

  if (!res.ok) {
    throw new Error('Failed to fetch YouTube channel feed.');
  }

  const xml = await res.text();
  const channelTitle = extractTag(xml, 'title') || '@tushar17sahu06';
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? [];

  const videos: YouTubeVideoItem[] = entries
    .map((entry) => {
      const id = extractTag(entry, 'yt:videoId');
      if (!id) return null;
      const title = extractTag(entry, 'title') || 'Untitled video';
      const published = extractTag(entry, 'published');
      const linkMatch = entry.match(/<link[^>]+href="([^"]+)"/);
      const url = linkMatch?.[1] || `https://www.youtube.com/watch?v=${id}`;
      const thumbnail = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

      return { id, title, published, thumbnail, url };
    })
    .filter((item): item is YouTubeVideoItem => item !== null);

  return { channelTitle, videos };
}

async function fetchAllChannelPlaylists(apiKey: string): Promise<YouTubePlaylistItem[]> {
  const playlists: YouTubePlaylistItem[] = [];
  let pageToken = '';

  for (let page = 0; page < 5; page += 1) {
    const params = new URLSearchParams({
      part: 'snippet,contentDetails',
      channelId: CHANNEL_ID,
      maxResults: '50',
      key: apiKey,
    });
    if (pageToken) {
      params.set('pageToken', pageToken);
    }

    const res = await fetch(`${YOUTUBE_API_BASE}/playlists?${params.toString()}`, {
      next: { revalidate: 3600 },
    });

    const data = (await res.json()) as YouTubeApiPlaylistResponse;
    if (!res.ok) {
      throw new Error(data.error?.message || 'Failed to fetch YouTube playlists.');
    }

    for (const item of data.items ?? []) {
      const id = item.id?.trim();
      if (!id) continue;
      const snippet = item.snippet;
      const thumbnail =
        snippet?.thumbnails?.high?.url ||
        snippet?.thumbnails?.medium?.url ||
        snippet?.thumbnails?.default?.url ||
        '';

      playlists.push({
        id,
        title: snippet?.title || 'Untitled playlist',
        description: snippet?.description || '',
        thumbnail,
        itemCount: item.contentDetails?.itemCount ?? 0,
        publishedAt: snippet?.publishedAt || '',
        url: `https://www.youtube.com/playlist?list=${id}`,
      });
    }

    if (!data.nextPageToken) {
      break;
    }
    pageToken = data.nextPageToken;
  }

  return playlists;
}

export async function GET() {
  try {
    const apiKey = process.env.YOUTUBE_API_KEY?.trim();

    const [videosResult, playlistsResult] = await Promise.allSettled([
      fetchChannelVideos(),
      apiKey ? fetchAllChannelPlaylists(apiKey) : Promise.resolve([]),
    ]);

    const channelTitle =
      videosResult.status === 'fulfilled'
        ? videosResult.value.channelTitle
        : '@tushar17sahu06';
    const videos =
      videosResult.status === 'fulfilled' ? videosResult.value.videos : [];
    const playlists =
      playlistsResult.status === 'fulfilled' ? playlistsResult.value : [];
    const playlistsError =
      playlistsResult.status === 'rejected'
        ? playlistsResult.reason instanceof Error
          ? playlistsResult.reason.message
          : 'Unable to load playlists.'
        : null;

    if (videos.length === 0 && playlists.length === 0 && playlistsError) {
      return NextResponse.json({ error: playlistsError }, { status: 502 });
    }

    return NextResponse.json({
      channelTitle,
      videos,
      playlists,
      ...(playlistsError ? { playlistsError } : {}),
    });
  } catch {
    return NextResponse.json(
      { error: 'Unable to load YouTube channel videos.' },
      { status: 500 },
    );
  }
}
