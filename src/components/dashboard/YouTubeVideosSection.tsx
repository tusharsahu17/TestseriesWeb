'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, ExternalLink, ListVideo, Play } from 'lucide-react';
import { formatDisplayDate } from '../../services/dashboardService';
import type {
  YouTubePlaylistItem,
  YouTubeVideoItem,
} from '../../app/api/youtube/route';

type ActiveTab = 'playlists' | 'videos';

export function YouTubeVideosSection() {
  const [videos, setVideos] = useState<YouTubeVideoItem[]>([]);
  const [playlists, setPlaylists] = useState<YouTubePlaylistItem[]>([]);
  const [activeTab, setActiveTab] = useState<ActiveTab>('playlists');
  const [selectedVideoId, setSelectedVideoId] = useState<string | null>(null);
  const [selectedPlaylistId, setSelectedPlaylistId] = useState<string | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [playlistsError, setPlaylistsError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/youtube')
      .then(async (res) => {
        if (!res.ok) throw new Error('Failed to load videos');
        return res.json();
      })
      .then(
        (data: {
          videos?: YouTubeVideoItem[];
          playlists?: YouTubePlaylistItem[];
          playlistsError?: string;
        }) => {
          if (!active) return;
          const videoList = data.videos ?? [];
          const playlistList = data.playlists ?? [];
          setVideos(videoList);
          setPlaylists(playlistList);
          setPlaylistsError(data.playlistsError ?? null);

          if (playlistList.length > 0) {
            setSelectedPlaylistId((prev) => prev ?? playlistList[0].id);
            setActiveTab('playlists');
          } else {
            setActiveTab('videos');
          }

          if (videoList.length > 0) {
            setSelectedVideoId((prev) => prev ?? videoList[0].id);
          }
        },
      )
      .catch(() => {
        if (active) setError('Unable to load channel videos right now.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selectedPlaylist = playlists.find(
    (playlist) => playlist.id === selectedPlaylistId,
  );
  const embedSrc =
    activeTab === 'playlists' && selectedPlaylistId
      ? `https://www.youtube.com/embed/videoseries?list=${selectedPlaylistId}`
      : activeTab === 'videos' && selectedVideoId
        ? `https://www.youtube.com/embed/${selectedVideoId}`
        : null;

  return (
    <div className="dashboard-card">
      <div className="dashboard-card-header flex-wrap gap-3">
        <div>
          <h3 className="inline-flex items-center gap-2">
            <Play size={16} className="text-rose-600" />
            Video Lectures &amp; Playlists
          </h3>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Watch playlists and latest uploads from @tushar17sahu06.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {!loading && !error && (
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              <button
                type="button"
                onClick={() => setActiveTab('playlists')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  activeTab === 'playlists'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <ListVideo size={13} />
                Playlists ({playlists.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('videos')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  activeTab === 'videos'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <Play size={13} />
                Latest Videos ({videos.length})
              </button>
            </div>
          )}
          <a
            href="https://www.youtube.com/@tushar17sahu06/playlists"
            target="_blank"
            rel="noopener noreferrer"
            className="dashboard-view-all inline-flex items-center gap-1"
          >
            Open YouTube Channel
            <ArrowRight size={13} />
          </a>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 py-8 text-center text-xs text-slate-500">
          {error}
        </div>
      ) : loading ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 py-8 text-center text-xs text-slate-500">
          Loading channel playlists &amp; videos...
        </div>
      ) : activeTab === 'playlists' && playlists.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 py-8 text-center text-xs text-slate-500">
          {playlistsError
            ? `Unable to load playlists: ${playlistsError}`
            : 'No public playlists found on this channel yet.'}
        </div>
      ) : activeTab === 'videos' && videos.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 py-8 text-center text-xs text-slate-500">
          No videos found on this channel yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 flex flex-col gap-2">
            <div className="relative w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-950 aspect-video">
              {embedSrc && (
                <iframe
                  key={embedSrc}
                  className="h-full w-full"
                  src={embedSrc}
                  title="YouTube video player - @tushar17sahu06"
                  loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                />
              )}
            </div>
            {activeTab === 'playlists' && selectedPlaylist && (
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-800">
                    {selectedPlaylist.title}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {selectedPlaylist.itemCount}{' '}
                    {selectedPlaylist.itemCount === 1 ? 'video' : 'videos'} in
                    this playlist
                  </p>
                </div>
                <a
                  href={selectedPlaylist.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-indigo-600 hover:text-indigo-700"
                >
                  Open Playlist
                  <ExternalLink size={12} />
                </a>
              </div>
            )}
          </div>

          <div className="flex flex-col gap-2 max-h-[360px] overflow-y-auto pr-1">
            {activeTab === 'playlists'
              ? playlists.map((playlist) => {
                  const isSelected = playlist.id === selectedPlaylistId;
                  return (
                    <button
                      key={playlist.id}
                      type="button"
                      onClick={() => setSelectedPlaylistId(playlist.id)}
                      className={`flex items-center gap-3 rounded-xl border p-2 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-indigo-500 bg-indigo-50/70'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                        {playlist.thumbnail ? (
                          <img
                            src={playlist.thumbnail}
                            alt={playlist.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-slate-400">
                            <ListVideo size={18} />
                          </div>
                        )}
                        <span className="absolute bottom-1 right-1 inline-flex items-center gap-0.5 rounded bg-slate-950/80 px-1.5 py-0.5 text-[10px] font-medium text-white">
                          <ListVideo size={10} />
                          {playlist.itemCount}
                        </span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-slate-800">
                          {playlist.title}
                        </p>
                        <p className="mt-0.5 text-[10px] text-slate-400">
                          {playlist.itemCount}{' '}
                          {playlist.itemCount === 1 ? 'video' : 'videos'}
                        </p>
                      </div>
                    </button>
                  );
                })
              : videos.map((video) => {
                  const isSelected = video.id === selectedVideoId;
                  return (
                    <button
                      key={video.id}
                      type="button"
                      onClick={() => setSelectedVideoId(video.id)}
                      className={`flex items-center gap-3 rounded-xl border p-2 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-indigo-500 bg-indigo-50/70'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <img
                        src={video.thumbnail}
                        alt={video.title}
                        className="h-14 w-24 shrink-0 rounded-lg object-cover bg-slate-100"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-slate-800">
                          {video.title}
                        </p>
                        {video.published && (
                          <p className="mt-0.5 text-[10px] text-slate-400">
                            {formatDisplayDate(video.published)}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
          </div>
        </div>
      )}
    </div>
  );
}
