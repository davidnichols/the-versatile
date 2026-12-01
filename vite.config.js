import { defineConfig, loadEnv } from 'vite';

// Social previews need absolute URLs. When VITE_SITE_URL is set (the Pages workflow sets it),
// add canonical, og:url and og:image; otherwise fall back to a relative og:image.
function siteUrls(site) {
  const base = (site || '').replace(/\/$/, '');
  return {
    name: 'site-urls',
    transformIndexHtml(html) {
      const tags = base
        ? `<link rel="canonical" href="${base}/">\n<meta property="og:url" content="${base}/">\n<meta property="og:image" content="${base}/og-image.png">`
        : `<meta property="og:image" content="og-image.png">`;
      return html.replace(/<!-- site-urls:.*?-->/, tags);
    },
  };
}

export default defineConfig(({ mode }) => ({
  // Relative base so the build works at a GitHub Pages project address (user.github.io/repo/) or a custom domain.
  base: './',
  plugins: [siteUrls(loadEnv(mode, process.cwd(), '').VITE_SITE_URL)],
  test: { include: ['test/**/*.test.js'] },
}));
