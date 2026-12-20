const storageKey = 'gunglove_site_language';
const textEntries = Array.from(document.querySelectorAll('[data-ko]'), (element) => ({
  element,
  en: element.textContent,
  ko: element.dataset.ko,
}));
const attributeEntries = ['label', 'alt'].flatMap((name) => {
  const attribute = name === 'label' ? 'aria-label' : name;
  return Array.from(document.querySelectorAll(`[data-ko-${name}]`), (element) => ({
    element,
    attribute,
    en: element.getAttribute(attribute),
    ko: element.getAttribute(`data-ko-${name}`),
  }));
});
const languageButtons = document.querySelectorAll('[data-language]');

function initialLanguage() {
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved === 'en' || saved === 'ko') return saved;
  } catch {
    // The browser's language is still available when storage is blocked.
  }
  const locales = navigator.languages || [navigator.language];
  const supported = locales.find((locale) => /^(en|ko)([-_]|$)/i.test(locale));
  return supported?.toLowerCase().startsWith('ko') ? 'ko' : 'en';
}

function setLanguage(language) {
  document.documentElement.lang = language;
  document.title = language === 'ko'
    ? 'GUNGLOVE — 총기 복싱 로그라이트'
    : 'GUNGLOVE — Gun-Boxing Roguelite';

  for (const entry of textEntries) {
    entry.element.textContent = entry[language];
  }
  for (const entry of attributeEntries) {
    entry.element.setAttribute(entry.attribute, entry[language]);
  }
  for (const button of languageButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.language === language));
  }
}

setLanguage(initialLanguage());

for (const button of languageButtons) {
  button.addEventListener('click', () => {
    const language = button.dataset.language;
    setLanguage(language);
    try {
      localStorage.setItem(storageKey, language);
    } catch {
      // The selection applies immediately even if it cannot be persisted.
    }
  });
}
