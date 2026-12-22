import { describe, expect, it } from 'vitest';
import { youtubeLink } from './requests';

describe('YouTube links for a move the app does not know', () => {
  it('accepts the usual forms and stores one short form', () => {
    for (const u of ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'https://youtu.be/dQw4w9WgXcQ?si=abc', 'https://m.youtube.com/watch?v=dQw4w9WgXcQ&t=42s', 'https://youtube.com/shorts/dQw4w9WgXcQ', '  http://www.youtube.com/embed/dQw4w9WgXcQ '])
      expect(youtubeLink(u)).toBe('https://youtu.be/dQw4w9WgXcQ');
  });
  it('refuses anything that is not one YouTube video', () => {
    for (const u of ['', 'pull-up video', 'https://example.com/watch?v=dQw4w9WgXcQ', 'https://youtube.com.evil.io/watch?v=dQw4w9WgXcQ', 'javascript:alert(1)', 'https://www.youtube.com/watch?v=short', 'https://www.youtube.com/@channel', 'https://youtu.be/dQw4w9WgXcQ/extra<script>'])
      expect(youtubeLink(u)).toBeNull();
  });
  it('matches what the server accepts', () => {
    expect(youtubeLink('https://youtu.be/dQw4w9WgXcQ')).toMatch(/^https:\/\/(www\.youtube\.com\/(watch\?v=|shorts\/)|youtu\.be\/)[A-Za-z0-9_-]{11}$/);
  });
});
