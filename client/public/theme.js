// Apply the saved preference before the page paints, including on a hard reload.
(() => {
  let saved;
  try {
    saved = localStorage.getItem('illinois-spaces-theme');
  } catch {
    // Browsing still works when storage is unavailable.
  }
  const theme = saved === 'light' || saved === 'dark'
    ? saved
    : window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
})();
