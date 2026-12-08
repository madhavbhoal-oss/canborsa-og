/* ------------------------------------------------------------------
 * Canborsa OG Program — editable site content.
 * Change copy, links, tiers and rewards here; no code changes needed.
 * Anything marked EDIT is placeholder text for the program team to confirm.
 * ------------------------------------------------------------------ */
window.OG_CONFIG = {
  programName: 'OG Contributor Program',
  season: 'Season 1', // EDIT
  pollSeconds: 60,     // how often the browser checks the API for fresh data
  avatars: 'initials', // 'initials' | 'unavatar' (loads X avatars from unavatar.io)

  links: {
    x: 'https://x.com/Canborsa_DEX',
    app: 'https://canborsa.com',
    docs: 'https://canborsa.com', // EDIT: docs URL
    apply: '',                    // EDIT: OG application form URL (leave empty to hide)
    support: '',                  // EDIT: support / Telegram URL
  },

  // Rank-based tiers used on Stats + Rewards pages. EDIT names, ranges and rewards.
  tiers: [
    { id: 'legend',   name: 'Legend',   from: 1,  to: 3,    color: '#F7A928',
      rewards: ['Top-tier reward allocation', 'Featured on Canborsa channels', 'Direct line to the core team'] },
    { id: 'elite',    name: 'Elite',    from: 4,  to: 10,   color: '#E7E7E7',
      rewards: ['Elite reward allocation', 'Early access to new features', 'Exclusive OG role'] },
    { id: 'vanguard', name: 'Vanguard', from: 11, to: 25,   color: '#C98A4B',
      rewards: ['Vanguard reward allocation', 'OG role & community perks'] },
    { id: 'og',       name: 'OG',       from: 26, to: 9999, color: '#8A8A8A',
      rewards: ['OG Contributor recognition', 'Eligibility for future seasons'] },
  ],
  rewardsNote: 'Final reward amounts and distribution dates are announced by the Canborsa team at the end of each season.', // EDIT

  // Scoring categories — descriptive only. The actual point values live in the
  // Google Sheet ("Points Settings") and are never recalculated by this site.
  categories: [
    { key: 'posts',     label: 'Posts',          icon: 'post',     text: 'Original X posts about Canborsa — markets, features, trades, explainers.' },
    { key: 'video',     label: 'Video Content',  icon: 'video',    text: 'Walkthroughs, tutorials and short-form clips showing Canborsa in action.' },
    { key: 'quoteRt',   label: 'Quote RTs',      icon: 'quote',    text: 'Quote reposts of official announcements that add your own insight.' },
    { key: 'spaces',    label: 'X Spaces',       icon: 'mic',      text: 'Hosting or speaking in Spaces that cover Canborsa.' },
    { key: 'views',     label: 'Views',          icon: 'eye',      text: 'Reach your contributions earn across X.' },
    { key: 'likes',     label: 'Likes',          icon: 'heart',    text: 'Engagement your content receives.' },
    { key: 'replies',   label: 'Replies',        icon: 'reply',    text: 'Conversations your content starts.' },
    { key: 'bookmarks', label: 'Bookmarks',      icon: 'bookmark', text: 'Content valuable enough that people save it.' },
  ],

  rules: { // EDIT
    do: [
      'Tag @Canborsa_DEX and keep content accurate and on-topic.',
      'Create original content — your own words, charts and clips.',
      'Submit each piece once through the official submission flow.',
      'Keep it respectful: help newcomers understand Canborsa.',
    ],
    dont: [
      'No bought engagement, bots, or engagement pods.',
      'No financial promises, price predictions framed as fact, or misleading claims.',
      'No duplicate, recycled or AI-spun spam content.',
      'No impersonating the Canborsa team or other contributors.',
    ],
  },

  faq: [ // EDIT
    { q: 'How often does the leaderboard update?', a: 'The server re-reads the official Google Sheet every 5 minutes. When the sheet changes, the leaderboard updates automatically — no refresh needed.' },
    { q: 'Where do my points come from?', a: 'Points, ranks and contribution weights are calculated in the program\'s Google Sheet. This site displays them exactly as calculated and never re-scores anything.' },
    { q: 'My latest post isn\'t showing yet.', a: 'Submissions are reviewed and added to the sheet by the program team. Once your content is in the sheet, it appears here within 5 minutes.' },
    { q: 'What is Contribution Weight?', a: 'Your share of the program\'s total contribution, as calculated in the sheet. It\'s used when rewards are allocated.' },
    { q: 'Is this the official Canborsa app?', a: 'No. This is the dedicated OG Contributor Program portal. Trading happens on the Canborsa app.' },
  ],
};
