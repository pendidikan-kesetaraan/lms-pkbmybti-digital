export interface ConvertedMedia {
  originalUrl: string;
  embedUrl: string;
  provider: 'youtube' | 'gdrive' | 'pdf_direct' | 'video_direct' | 'external';
  thumbnailUrl?: string;
  videoId?: string;
  driveFileId?: string;
  wasConverted: boolean;
  conversionNote?: string;
}

/**
 * Mengekstrak YouTube Video ID dari berbagai variasi URL:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://www.youtube.com/embed/VIDEO_ID
 * - https://www.youtube.com/shorts/VIDEO_ID
 * - https://www.youtube.com/live/VIDEO_ID
 */
export function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const patterns = [
    /(?:youtube\.com\/watch\?.*v=)([a-zA-Z0-9_-]{11})/,
    /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/live\/)([a-zA-Z0-9_-]{11})/,
  ];
  for (const regex of patterns) {
    const match = trimmed.match(regex);
    if (match?.[1]) return match[1];
  }
  return null;
}

/**
 * Mengekstrak Google Drive File ID dari berbagai variasi URL:
 * - https://drive.google.com/file/d/FILE_ID/view?usp=sharing
 * - https://drive.google.com/file/d/FILE_ID/preview
 * - https://drive.google.com/open?id=FILE_ID
 * - https://drive.google.com/uc?id=FILE_ID&export=download
 */
export function extractGoogleDriveId(url: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const patterns = [
    /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/,
    /drive\.google\.com\/open\?.*id=([a-zA-Z0-9_-]+)/,
    /drive\.google\.com\/uc\?.*id=([a-zA-Z0-9_-]+)/,
  ];
  for (const regex of patterns) {
    const match = trimmed.match(regex);
    if (match?.[1]) return match[1];
  }
  return null;
}

/**
 * Auto-Converter Link Media untuk LMS PKBM YBTI:
 * - Mengubah link Google Drive (/view, /open?id=, /uc?id=) -> /preview
 * - Mengubah link Google Docs/Slides/Sheets (/edit) -> /preview
 * - Mengubah link YouTube (watch?v=, youtu.be/, shorts/, live/) -> youtube.com/embed/
 * - Menjaga link PDF/Video langsung agar tampil inline di modal/viewer tanpa pindah tab
 */
export function convertMediaUrl(rawUrl: string, jenis?: 'PDF' | 'Video'): ConvertedMedia {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) {
    return {
      originalUrl: '',
      embedUrl: '',
      provider: 'external',
      wasConverted: false,
    };
  }

  // 1. YouTube
  const ytId = extractYouTubeId(trimmed);
  if (ytId) {
    const embedUrl = `https://www.youtube.com/embed/${ytId}?rel=0&modestbranding=1`;
    const alreadyEmbed = /youtube\.com\/embed\//.test(trimmed);
    return {
      originalUrl: trimmed,
      embedUrl,
      provider: 'youtube',
      videoId: ytId,
      thumbnailUrl: `https://img.youtube.com/vi/${ytId}/hqdefault.jpg`,
      wasConverted: !alreadyEmbed,
      conversionNote: alreadyEmbed
        ? 'Link YouTube embed siap diputar inline'
        : 'Otomatis dikonversi ke YouTube Embed (/embed/)',
    };
  }

  // 2. Google Drive file
  const driveId = extractGoogleDriveId(trimmed);
  if (driveId) {
    const embedUrl = `https://drive.google.com/file/d/${driveId}/preview`;
    const alreadyPreview = /\/preview(\?|$)/.test(trimmed);
    return {
      originalUrl: trimmed,
      embedUrl,
      provider: 'gdrive',
      driveFileId: driveId,
      thumbnailUrl: `https://drive.google.com/thumbnail?id=${driveId}&sz=w800`,
      wasConverted: !alreadyPreview,
      conversionNote: alreadyPreview
        ? 'Link Google Drive preview siap ditampilkan inline'
        : 'Otomatis dikonversi dari Google Drive (/view → /preview)',
    };
  }

  // 3. Google Docs / Slides / Sheets
  if (/docs\.google\.com\/(document|presentation|spreadsheets)\/d\/([a-zA-Z0-9_-]+)/.test(trimmed)) {
    const embedUrl = trimmed.replace(/\/(edit|view)(\?.*)?$/, '/preview');
    return {
      originalUrl: trimmed,
      embedUrl,
      provider: 'gdrive',
      wasConverted: embedUrl !== trimmed,
      conversionNote: 'Otomatis dikonversi ke mode Google Docs Preview (/preview)',
    };
  }

  // 4. Direct MP4 / WebM video
  if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(trimmed)) {
    return {
      originalUrl: trimmed,
      embedUrl: trimmed,
      provider: 'video_direct',
      wasConverted: false,
      conversionNote: 'Video langsung siap diputar di pemutar inline',
    };
  }

  // 5. Local or direct PDF
  if (/\.pdf(\?.*|#.*)?$/i.test(trimmed) || jenis === 'PDF') {
    const hasHash = trimmed.includes('#');
    const embedUrl = hasHash ? trimmed : `${trimmed}#toolbar=1&view=FitH`;
    return {
      originalUrl: trimmed,
      embedUrl,
      provider: 'pdf_direct',
      wasConverted: false,
      conversionNote: 'Dokumen PDF langsung siap dibaca di viewer inline',
    };
  }

  return {
    originalUrl: trimmed,
    embedUrl: trimmed,
    provider: 'external',
    wasConverted: false,
    conversionNote: 'Link media siap dibuka di viewer inline',
  };
}
