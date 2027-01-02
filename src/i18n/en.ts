import { site, type Lang } from '../config/site';
import { formatApproxGbp, formatUsd, passLessonPrice } from '../lib/pricing';

const { single, pass4, pass8 } = site.offers;

const en = {
  lang: 'en' as Lang,
  path: '/',
  locale: 'en_US',
  alternate: { lang: 'ru', path: '/ru/', locale: 'ru_RU', short: 'RU', long: 'Русская версия' },

  meta: {
    title: 'Online Guitar Lessons, Free 30-Min First Lesson | GuitarWithMax',
    description:
      `One-on-one online guitar lessons over Zoom for beginners and beyond. Learn the songs you love with guitarist Maksim Ramashka. Free 30-minute first lesson, then ${formatUsd(single)}/hour.`,
    ogImageAlt: 'Maksim Ramashka playing guitar on stage',
    serviceName: 'Online Guitar Lessons, Free 30-Minute First Lesson',
    offers: {
      first: 'First lesson (30 minutes)',
      single: 'Single lesson, 1 hour',
      pass4: '4-lesson pass',
      pass8: '8-lesson pass',
    },
  },

  nav: {
    label: 'Main',
    toggle: 'Menu',
    how: 'How it works',
    lesson: 'Lessons',
    about: 'About me',
    prices: 'Prices',
    faq: 'FAQ',
    contact: 'Contact',
  },

  hero: {
    title: 'Online guitar lessons where you\u00a0play\u00a0from day\u00a0one',
    lead: "Learn to play the songs you love and understand what you're playing.",
    fact: 'Free 30-minute first lesson',
    book: 'Book a free lesson',
    stickyBook: 'Free lesson',
    photoAlt: 'Guitar teacher Max playing on stage with a double bass player and a drummer',
  },

  who: {
    title: "Who it's for",
    lead: 'Every lesson is built around you, not around a fixed course.',
    rows: [
      { icon: 'sprout' as const, title: 'Complete beginners', text: "Never held a guitar? We start with posture, the first chords and a simple song. Within a few weeks you'll be playing it." },
      { icon: 'trending-up' as const, title: 'Self-taught players who hit a wall', text: 'You know chords from YouTube, but it sounds stiff. We fix technique and work on rhythm and timing.' },
      { icon: 'rotate-ccw' as const, title: 'Adults coming back to music', text: 'You played years ago or always wanted to. Flexible schedule, no exams, no pressure.' },
      { icon: 'headphones' as const, title: 'Teens from 12', text: "Rock, pop and fingerstyle on songs they already love. That's what keeps them practising." },
    ],
  },


  how: {
    title: 'How it works',
    lead: 'You need a guitar, a phone or laptop, and headphones.',
    photoAlt: 'Online guitar lesson over video call: teacher and student on a laptop screen',
    steps: [
      { id: 'pick-time', title: 'Pick a time', text: 'Any free slot in the calendar.' },
      { id: 'free-lesson', featured: true, title: 'Free first lesson', text: '30 minutes: I hear you play and we set a goal.' },
      { id: 'plan', title: 'Your own plan', text: 'Songs, techniques and a realistic timeline.' },
      { id: 'regular', title: 'Regular lessons', text: 'An hour each. Notes and tabs afterwards, and you can message me between lessons.' },
    ],
  },

  lesson: {
    title: 'What a lesson looks like',
    lead: 'Every lesson is built around a song you want to play.',
    flow: [
      { photo: 'lesson-1' as const, title: 'Pick a song', text: 'You choose a song you love: pop, rock, blues, jazz, bossa nova or fingerstyle. It becomes our material for the next few lessons.' },
      { photo: 'lesson-2' as const, title: 'Work it out by ear', text: 'We figure it out together instead of just copying tabs. Your ear gets better with every song.' },
      { photo: 'lesson-3' as const, title: "See how it's built", text: 'Chords, rhythm and the theory behind them, in plain words, so you understand what you play.' },
      { photo: 'lesson-4' as const, title: 'Play it in time', text: 'We play it through until it sounds like music: steady rhythm, clean changes, no stopping at every mistake.' },
    ],
  },

  play: {
    title: 'Hear me play',
    lead: 'A club gig, duos with singers and Chitlins con Carne by Kenny Burrell.',
    labels: {
      club: 'Play video: club gig',
      burrell: 'Play video: Chitlins con Carne',
      duo1: 'Play video: Mood Indigo duo',
      duo2: 'Play video: duo with a singer',
    },
  },
  about: {
    title: "Hi, I'm Max",
    photoAlt: 'Max, guitar teacher, playing on stage',
    stats: [
      { value: '10+', label: 'years on guitar' },
      { value: '100+', label: 'gigs and jams' },
      { value: '3', label: 'instruments' },
    ],
    milestones: [
      { time: '2015', title: 'Started on my own', text: 'A cheap guitar, chord charts from websites and YouTube lessons for my favourite songs.' },
      { time: '2022', title: 'Lead guitar in a rock band', text: "Rehearsals in our drummer's garage, then gigs at festivals and city celebrations." },
      { time: '2023', title: 'Switched to jazz', text: 'Standards, swing, bossa nova, blues. I learned by ear, transcribing solos straight from records.' },
      { time: '2023 – now', title: 'Gigs in different countries', text: 'Jazz bars, jam sessions and a weekly jam I ran myself. Trumpet and bass along the way.' },
    ],
    values: [
      'What matters most to me in music is playing together: listening to each other, locking into a groove and feeling free to say something of your own. Playing should be a joy, not a chore.',
      "That's what I want for my students: to love how they sound, understand what they play, figure songs out by ear and play with other people.",
    ],
    more: 'More about me',
    goal: "Each lesson is planned around your goal, whether that's playing around a campfire, accompanying your own singing or joining a band.",
    facts: [
      { icon: 'languages' as const, text: 'Lessons in English and Russian' },
      { icon: 'guitar' as const, text: 'Acoustic, classical and electric guitar' },
      { icon: 'music' as const, text: 'Chords and tabs, no sheet music required' },
    ],
  },

  prices: {
    title: 'Price',
    photoAlt: 'Guitar teacher Max sitting and playing a hollow-body electric guitar',
    lead: "Pay per lesson or save with a pass. Reschedule for free with 24 hours' notice.",
    items: [
      { offer: 'first', title: 'First lesson', price: 'Free', gbp: '', note: '30 minutes', gbpNote: '', text: "Get to know each other, hear where you are and set a goal. If it's not for you, you don't owe anything." },
      { offer: 'single', title: 'Single lesson', price: formatUsd(single), gbp: formatApproxGbp(single), note: 'per hour', gbpNote: '', text: 'A one-hour lesson with notes, tabs and messaging between lessons.' },
      { offer: 'pass4', title: 'Pass: 4 lessons', price: formatUsd(pass4), gbp: formatApproxGbp(pass4), note: `${formatUsd(passLessonPrice(4))} per lesson`, gbpNote: `${formatUsd(passLessonPrice(4))} / ${formatApproxGbp(passLessonPrice(4))} per lesson`, text: 'Four one-hour lessons. A good rhythm of one lesson a week.' },
      { offer: 'pass8', title: 'Pass: 8 lessons', price: formatUsd(pass8), gbp: formatApproxGbp(pass8), note: `${formatUsd(passLessonPrice(8))} per lesson`, gbpNote: `${formatUsd(passLessonPrice(8))} / ${formatApproxGbp(passLessonPrice(8))} per lesson`, text: 'Eight one-hour lessons, for two lessons a week or a longer stretch.' },
    ],
  },

  reviews: {
    title: 'What students say',
    items: [
      { initials: 'JH', name: 'James H.', location: 'Bristol, UK', text: 'I picked up my guitar on and off for years using YouTube tabs, but I never really understood what I was playing. After a couple of months of 1-on-1 Zoom lessons with Max, my rhythm tightened up and I can actually play through full songs cleanly. He explains things simply and always tailors each lesson to the music I want to learn.' },
      { initials: 'SM', name: 'Sarah M.', location: 'Manchester, UK', text: "I started from complete scratch at 34 and was worried online lessons might feel impersonal. Max makes every 1-on-1 Zoom session relaxed and super clear, so I always know exactly what to practise between lessons. Three weeks in, I'm smoothly switching chords and playing my favourite acoustic songs." },
      { initials: 'DK', name: 'David K.', location: 'London, UK', text: "I'd been stuck playing the same pentatonic shapes on electric guitar for years and wanted to finally improvise over blues and rock backing tracks. Max broke down fretboard logic and phrasing in our 1-on-1 Zoom lessons without drowning me in dry theory. Within a month my solos started sounding musical." },
    ],
  },

  faq: {
    title: 'Questions',
    items: [
      { q: 'Do I need my own guitar?', a: "Yes. If you don't have one yet, book the free lesson first and I'll help you choose a good guitar for your budget." },
      { q: 'Acoustic, classical or electric?', a: "Any of them. We'll pick based on the music you want to play." },
      { q: 'Do online lessons really work?', a: 'Yes. I see your hands on camera, correct technique as you play and send you everything we cover. A phone on a stand is enough.' },
      {
        q: 'What do I need for an online lesson?',
        a: "A guitar, a phone or laptop with a camera and a stable internet connection. Put the camera so I can see both hands. Headphones help but aren't required.",
      },
      { q: 'How quickly will I make progress?', a: 'It depends on how much you practise. With 15–20 minutes a day, most beginners play their first full song within a few weeks.' },
      { q: 'Do I need to read music?', a: 'No. We use chord charts and tabs.' },
      {
        id: 'zoom-prep',
        q: 'How should I prepare for my Zoom lesson?',
        a: 'Install Zoom ahead of time, check your camera and microphone, and set up a quiet space with good light.',
        link: { href: '/lesson-prep/', label: 'How to prepare for your Zoom lesson' },
      },
    ],
  },

  final: {
    title: 'Start with a free 30-minute lesson.',
    text: 'Pick a time in the calendar and tell me what music you want to play. We meet on Zoom.',
    photoAlt: 'Guitar teacher Max playing under stage lights',
  },

  booking: {
    title: 'Free lesson',
    descriptionShort: 'To hold the lesson, the meeting will need to be confirmed. I’ll message you on the messenger you choose to confirm. Pick it and leave your username or phone. Zoom link after confirmation. Wishes go in Additional notes.',
    duration: '30 min',
    location: 'Zoom Video',
    timeZone: 'Timezone',
    hour12: '12h',
    hour24: '24h',
    prevMonth: 'Previous month',
    nextMonth: 'Next month',
    today: 'Today',
    loading: 'Loading available times…',
    empty: 'No free times this month.',
    pickDay: 'Choose a day to see times.',
    changeDay: 'Choose another day',
    name: 'Your name',
    email: 'Email address',
    messenger: 'Where should I message you to confirm the booking?',
    contact: 'Your contact for confirmation (username or phone number)',
    contactPlaceholder: '@username or +1...',
    notes: 'Additional notes',
    notesPlaceholder: 'Please share anything that will help prepare for the lesson.',
    confirm: 'Confirm',
    back: 'Back',
    close: 'Close',
    submitting: 'Booking…',
    taken: 'That time is no longer free. Please pick another.',
    invalid: 'Enter your name, email, and contact for confirmation.',
    failed: 'Could not book this time. Try again.',
    problemLink: 'Something not working?',
  },
  problem: {
    title: 'Something not working?',
    lead: 'Briefly describe what broke on the site. If you want a reply, choose where to write.',
    delivery: 'I’ll reply using the method you choose.',
    what: 'What happened?',
    whatPlaceholder: 'The booking calendar does not open.',
    channel: 'Where should I reply?',
    email: 'Your email',
    instagram: 'Instagram username',
    whatsapp: 'WhatsApp number with country code',
    telegram: 'Telegram username',
    send: 'Send',
    sending: 'Sending…',
    sent: 'Thanks. I got the message.',
    invalid: 'Describe what happened and leave a contact.',
    failed: 'Could not send. Try again.',
    close: 'Close',
  },
  bookingConfirmation: {
    title: 'You sent a booking request',
    description: 'Maxim will confirm your lesson. The Zoom link will be sent after confirmation.',
    prepLink: 'How to prepare for your Zoom lesson',
    contactTitle: 'Any questions? Send me a message.',
    backToHome: 'Back to home',
  },
  lessonPrep: {
    title: 'Prepare for your online lesson',
    description: 'Install Zoom, check your camera and microphone, and set up a quiet space before your guitar lesson.',
    intro: 'A few minutes of setup help the lesson start on time and keep the focus on playing.',
    equipmentTitle: 'What do you need for an online lesson?',
    equipmentText:
      'A guitar, a phone or laptop with a camera, and a stable internet connection. Position the camera so both hands are visible. Headphones are more comfortable but optional.',
    zoomGuide: 'Zoom setup guide: install the app, check your camera and microphone',
    zoomAudioTitle: 'On your computer (Windows / macOS)',
    zoomAudioSteps: [
      'Open Zoom → click your profile picture → Settings → Audio.',
      'Turn off automatic microphone volume adjustment (set the level manually if needed).',
      'Under microphone modes, choose “Original Sound for Musicians”.',
      'If available, enable “High-fidelity music mode” (disables some processing and increases the bitrate; works best over a wired connection with headphones).',
      'During a call, click the arrow next to the microphone icon and make sure the mode is active.',
    ],
    checklistTitle: 'Before the lesson',
    points: [
      'Install the Zoom app on your phone or computer ahead of time.',
      'Test your camera and microphone in Zoom before the lesson starts.',
      'Find a quiet spot with good light and room to sit with your guitar.',
      'Have your guitar ready and tuned.',
      'Use headphones or speakers so you can hear me clearly.',
    ],
  },
  blogContents: 'In this article',
  blog: {
    indexTitle: 'Guitar blog',
    indexDescription: 'How to choose your first guitar, learn songs and plan your practice.',
    page: 'Page',
    allArticles: 'All articles',
    home: 'Home',
    name: 'Blog',
    breadcrumbs: 'Breadcrumbs',
    pages: 'Blog pages',
    previous: 'Previous',
    next: 'Next',
    article: 'article',
    articles: 'articles',
    articleFew: 'articles',
    articleMany: 'articles',
  },
  social: {
    email: 'Email',
    title: 'Me on social media',
    message: 'Message me',
  },

  consent: {
    title: 'We use cookies',
    text: 'They help us analyse traffic and measure ads. By clicking “Accept all”, you agree to the use of cookies.',
    more: 'Privacy policy',
    accept: 'Accept all',
    decline: 'Decline',
    settings: 'Cookie settings',
  },

  footer: {
    tagline: 'Private online guitar lessons with a professional musician. Acoustic, classical and electric guitar, any level, in English or Russian.',
    menuLabel: 'Menu',
    menuTitle: 'Menu',
    infoTitle: 'Information',
    contactTitle: 'Contact',
  },
};

export default en;
export type Dictionary = typeof en;
