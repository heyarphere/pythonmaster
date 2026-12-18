// Apply before paint. A visitor can change the preference in any PyPath header.
(() => {
  const key = 'pypath.theme';
  function apply(value) {
    const light = value === 'light';
    document.documentElement.dataset.theme = light ? 'light' : 'dark';
    document.querySelectorAll('[data-theme-switch]').forEach(button => {
      button.textContent = light ? '☾' : '☀';
      button.title = button.ariaLabel = light ? 'Switch to dark mode' : 'Switch to light mode';
    });
  }
  // Secondary pages keep their form state when launching course search.
  document.addEventListener('keydown',event=>{
    if(document.getElementById('lookup')||!(event.ctrlKey||event.metaKey)||event.key.toLowerCase()!=='k')return;
    event.preventDefault();
    const url=new URL(/\/(lessons|resources|projects|repos)\//.test(location.pathname)?'../?search=1':'./?search=1',location.href);
    window.open(url,'_blank','noopener');
  });
  let preference;
  try { preference = localStorage.getItem(key); } catch {}
  apply(preference);
  document.addEventListener('DOMContentLoaded', () => apply(document.documentElement.dataset.theme));
  document.addEventListener('click', event => {
    if (!event.target.closest('[data-theme-switch]')) return;
    const value = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    apply(value);
    try { localStorage.setItem(key,value); } catch {}
  });
  window.addEventListener('storage', event => { if (event.key === key) apply(event.newValue); });
})();
