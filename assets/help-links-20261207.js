/* Add Help to the preserved Home and Product Tour builds. New source builds
   already include this link and do not require this compatibility module. */
const root = document.getElementById('root');
const attached = new MutationObserver(sync);
const isHelp = link => new URL(link.href).pathname.endsWith('/docs.html');
function sync() {
  const header = root.querySelector('header');
  const nav = header?.querySelector('nav');
  const menu = nav?.querySelector('button[aria-label="Menu"]');
  if (menu) {
    menu.dataset.lydiaHelpMobileToggle = '';
    for (const link of nav.querySelectorAll('a')) {
      if (link.textContent.trim() === 'FAQ' || link.textContent.trim() === 'Log in') {
        link.parentElement.dataset.lydiaHelpDesktopLinks = '';
      }
    }
    for (const panel of header.children) {
      if (panel !== nav && panel.querySelector('a[href$="#faq"]')) {
        panel.dataset.lydiaHelpMobileLinks = '';
      }
    }
  }
  for (const region of [header, root.querySelector('footer')]) {
    for (const faq of region?.querySelectorAll('a[href$="#faq"]') ?? []) {
      if (faq.textContent.trim() !== 'FAQ') continue;
      if ([...faq.parentElement.querySelectorAll('a')].some(isHelp)) continue;
      const link = document.createElement('a');
      link.href = './docs.html';
      link.className = faq.className;
      link.textContent = 'Help Centre';
      faq.after(link);
    }
  }
}
if (root) {
  attached.observe(root, { childList: true, subtree: true });
  sync();
}
