// Strip HTML tags and normalize spaces
export function sanitizeText(text: string | null | undefined): string {
  if (!text) return '';
  // Basic HTML entity encoding and tag stripping
  return text
    .replace(/<[^>]*>?/gm, '') // Strip tags
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/\s+/g, ' ') // Normalize spaces
    .trim();
}

// Validate URL against XSS payloads and malformed inputs
export function validateUrl(urlStr: string | null | undefined): string | null {
  if (!urlStr) return null;
  try {
    const url = new URL(urlStr);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return null;
    }
    // Prevent javascript: or data: payloads
    return url.href;
  } catch {
    return null;
  }
}

// Validate email regex (basic RFC format check)
export function isValidEmail(email: string): boolean {
  const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return EMAIL_REGEX.test(email);
}
