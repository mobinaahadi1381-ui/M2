// Dynamic SVG Cover Generator for zero broken images

export function generateBookCoverSvg(title: string, author: string, genre: string = 'کتابینو'): string {
  const safeTitle = title.replace(/[<>&"]/g, '');
  const safeAuthor = author.replace(/[<>&"]/g, '');
  const safeGenre = genre.replace(/[<>&"]/g, '');

  const svgString = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 450" width="100%" height="100%">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0f172a" />
      <stop offset="50%" stop-color="#1e293b" />
      <stop offset="100%" stop-color="#0f172a" />
    </linearGradient>
    <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#f59e0b" />
      <stop offset="100%" stop-color="#d97706" />
    </linearGradient>
  </defs>

  <!-- Background -->
  <rect width="300" height="450" fill="url(#bgGrad)" rx="8" />

  <!-- Book Spine Border -->
  <rect x="0" y="0" width="18" height="450" fill="#020617" opacity="0.6" rx="4" />
  <line x1="18" y1="0" x2="18" y2="450" stroke="#334155" stroke-width="1.5" />

  <!-- Geometric Decorative Frame -->
  <rect x="30" y="24" width="245" height="402" fill="none" stroke="#334155" stroke-width="1.5" rx="4" />
  <rect x="36" y="30" width="233" height="390" fill="none" stroke="#1e293b" stroke-width="1" rx="2" />

  <!-- Library Header Badge -->
  <rect x="90" y="45" width="125" height="24" rx="12" fill="#1e293b" stroke="#475569" stroke-width="1" />
  <text x="152" y="61" fill="#94a3b8" font-family="Vazirmatn, sans-serif" font-size="11" font-weight="600" text-anchor="middle">
    کتابینو | ${safeGenre}
  </text>

  <!-- Title & Author in Center Frame -->
  <rect x="45" y="110" width="215" height="180" rx="6" fill="#090d16" stroke="#3b82f6" stroke-width="1" opacity="0.9" />
  
  <text x="152" y="165" fill="#f8fafc" font-family="Vazirmatn, sans-serif" font-size="18" font-weight="bold" text-anchor="middle">
    ${safeTitle.length > 20 ? safeTitle.slice(0, 19) + '...' : safeTitle}
  </text>

  <line x1="80" y1="190" x2="225" y2="190" stroke="#3b82f6" stroke-width="1.5" stroke-dasharray="4,4" />

  <text x="152" y="225" fill="#cbd5e1" font-family="Vazirmatn, sans-serif" font-size="13" font-weight="500" text-anchor="middle">
    اثر ${safeAuthor.length > 22 ? safeAuthor.slice(0, 21) + '...' : safeAuthor}
  </text>

  <!-- Academic Emblem -->
  <circle cx="152" cy="355" r="28" fill="#1e293b" stroke="#60a5fa" stroke-width="1.5" />
  <path d="M140 355 L152 343 L164 355 L152 367 Z" fill="none" stroke="#60a5fa" stroke-width="2" />

  <!-- Footer Brand -->
  <text x="152" y="410" fill="#64748b" font-family="Vazirmatn, sans-serif" font-size="10" font-weight="400" text-anchor="middle">
    سامانه مدیریت هوشمند کتابخانه
  </text>
</svg>
  `.trim();

  return `data:image/svg+xml;utf8,${encodeURIComponent(svgString)}`;
}
