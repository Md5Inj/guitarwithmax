const article = document.querySelector<HTMLElement>('[data-blog-view]');
if (article) {
  const { blogLang: lang, blogView: slug } = article.dataset;
  void fetch('/api/blog-view', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lang, slug }),
    keepalive: true,
  }).catch(() => {});
}
