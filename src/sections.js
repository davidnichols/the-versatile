// The story section: the Instagram embed and the full talk, each loaded only when needed.

/**
 * Load Instagram's embed script only when the story section comes near the viewport.
 * Until it loads (or if it is blocked or embedding is off), the blockquote shows a link card to the Reel.
 */
export function lazyInstagram(section) {
  let done = false;
  const box = section.querySelector('.video');
  // Instagram adds its iframe beside the card and sizes it only once the post has loaded. Show it
  // (and drop the card) only then; if the post refuses embedding, the card stays and nothing breaks.
  new MutationObserver(() => {
    const f = box.querySelector('iframe');
    if (f && f.offsetHeight > 120) { box.classList.add('embedded'); box.querySelector('blockquote')?.remove(); }
  }).observe(box, { subtree: true, childList: true, attributes: true, attributeFilter: ['style', 'height'] });
  const load = () => {
    if (done) return;
    done = true;
    const s = document.createElement('script');
    s.src = 'https://www.instagram.com/embed.js';
    s.async = true;
    s.onload = () => window.instgrm?.Embeds?.process();
    document.body.appendChild(s);
  };
  if (!('IntersectionObserver' in window)) return load();
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); load(); } }, { rootMargin: '600px 0px' });
  io.observe(section);
}

/**
 * The full talk sits in a closed <details>. Its YouTube player (privacy-enhanced domain) is created
 * only when someone opens it, so it costs nothing until then. The "Open on YouTube" link works without JS.
 */
export function lazyYouTube(details) {
  details.addEventListener('toggle', () => {
    const box = details.querySelector('.talk-frame');
    if (!details.open || box.firstChild) return;
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${box.dataset.yt}?rel=0`;
    f.title = box.dataset.title;
    f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.allowFullscreen = true;
    box.appendChild(f);
  });
}
