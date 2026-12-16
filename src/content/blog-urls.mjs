const translations = new Map([
  ['first-guitar-practice', 'pervoe-zanyatie-na-gitare'],
  ['clean-chord-changes', 'kak-menyat-akkordy'],
  ['guitar-calluses-fingertips', 'mozoli-na-paltsakh-gitarista'],
  ['how-to-practise-with-metronome', 'kak-zanimatsya-s-metronomom'],
  ['learn-songs-by-ear', 'kak-podobrat-pesnyu-na-sluh'],
  ['strumming-patterns-basics', 'boy-na-gitare-dlya-nachinayushchih'],
  ['buy-first-guitar', 'kak-vybrat-pervuyu-gitaru'],
  ['guitar-practice-plan', 'plan-zanyatiy-na-gitare'],
  ['online-guitar-lesson-setup', 'podgotovka-k-onlayn-uroku-gitary'],
  ['play-through-mistakes', 'kak-igrat-bez-ostanovok-posle-oshibki'],
  ['tune-your-guitar', 'kak-nastroit-gitaru'],
  ['read-guitar-tabs', 'kak-chitat-taby'],
  ['first-fingerpicking-pattern', 'pervyy-perebor-na-gitare'],
  ['easy-f-chord', 'akkord-fa-bez-barre'],
  ['guitar-pick-control', 'kak-igrat-mediatorom'],
  ['capo-and-transposition', 'kak-polzovatsya-kapodastrom'],
  ['sing-and-play-guitar', 'kak-pet-i-igrat-na-gitare'],
  ['count-six-eight', 'razmer-shest-vosmyh'],
  ['mute-unused-strings', 'kak-glushit-struny'],
  ['find-notes-on-fretboard', 'noty-na-grife-gitary'],
  ['first-guitar-solo', 'pervoe-solo-na-gitare'],
  ['twelve-bar-blues', 'blyuz-na-dvenadtsat-taktov'],
  ['major-and-minor-chords', 'mazhor-i-minor-na-sluh'],
  ['record-acoustic-guitar-phone', 'zapis-gitary-na-telefon'],
  ['guitar-duet-arrangement', 'kak-igrat-na-dvuh-gitarah'],
  ['practise-difficult-guitar-passages', 'kak-razobrat-slozhnyy-fragment'],
  ['hammer-ons-and-pull-offs', 'legato-na-gitare'],
  ['guitar-dynamics', 'dinamika-na-gitare'],
  ['memorise-guitar-songs', 'kak-zapomnit-akkordy-pesni'],
]);

/** @param {string} slug @param {string} lang */
export function articleSlug(slug, lang) {
  return lang === 'ru' ? translations.get(slug) ?? slug : slug;
}

export const translatedPaths = new Map();
for (const [en, ru] of translations) {
  const paths = { en: '/blog/' + en + '/', ru: '/ru/blog/' + ru + '/' };
  translatedPaths.set(paths.en, paths);
  translatedPaths.set(paths.ru, paths);
}
