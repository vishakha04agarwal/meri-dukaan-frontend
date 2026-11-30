export const LANG_STORAGE_KEY = 'md_app_lang_v1';
export const DARK_STORAGE_KEY = 'md_app_dark_v1';

export function getSavedLanguage(fallback = 'hi') {
  try {
    const v =
      localStorage.getItem(LANG_STORAGE_KEY) ||
      localStorage.getItem('lang') ||
      localStorage.getItem('md_lang') ||
      fallback;
    return v === 'en' ? 'en' : 'hi';
  } catch {
    return fallback;
  }
}

export function saveLanguagePreference(lang) {
  const normalized = lang === 'en' ? 'en' : 'hi';
  try {
    localStorage.setItem(LANG_STORAGE_KEY, normalized);
    localStorage.setItem('lang', normalized);
    localStorage.setItem('md_lang', normalized);
    document.documentElement.setAttribute('lang', normalized);
    window.dispatchEvent(new CustomEvent('md-lang-changed', { detail: { lang: normalized } }));
  } catch {}
  return normalized;
}

export function getSavedDarkMode(fallback = false) {
  try {
    const raw =
      localStorage.getItem(DARK_STORAGE_KEY) ??
      localStorage.getItem('darkMode') ??
      localStorage.getItem('md_dark');
    if (raw === null || raw === undefined) return Boolean(fallback);
    if (typeof raw === 'boolean') return raw;
    return raw === 'true' || raw === '1';
  } catch {
    return Boolean(fallback);
  }
}

export function applyDarkModePreference(isDark) {
  const dark = Boolean(isDark);
  try {
    localStorage.setItem(DARK_STORAGE_KEY, dark ? 'true' : 'false');
    localStorage.setItem('darkMode', dark ? 'true' : 'false');
    localStorage.setItem('md_dark', dark ? 'true' : 'false');

    const root = document.documentElement;
    const body = document.body;

    root.classList.toggle('dark', dark);
    body.classList.toggle('dark', dark);
    root.setAttribute('data-theme', dark ? 'dark' : 'light');
    body.setAttribute('data-theme', dark ? 'dark' : 'light');

    const vars = dark
      ? {
          '--bg': '#0b1120',
          '--card': '#111827',
          '--card-2': '#1e293b',
          '--txt': '#f8fafc',
          '--muted': '#94a3b8',
          '--border': '#334155',
          '--surface': '#0f172a'
        }
      : {
          '--bg': '#f8fafc',
          '--card': '#ffffff',
          '--card-2': '#f1f5f9',
          '--txt': '#0f172a',
          '--muted': '#64748b',
          '--border': '#e2e8f0',
          '--surface': '#ffffff'
        };

    for (const [k, val] of Object.entries(vars)) {
      root.style.setProperty(k, val);
      body.style.setProperty(k, val);
    }

    body.style.backgroundColor = vars['--bg'];
    body.style.color = vars['--txt'];

    window.dispatchEvent(new CustomEvent('md-dark-changed', { detail: { dark } }));
  } catch {}
  return dark;
}
