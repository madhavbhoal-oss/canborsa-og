/* ------------------------------------------------------------------
 * Canborsa OG Program — editable site content.
 * Change copy, links, tiers and rewards here; no code changes needed.
 * Anything marked EDIT is placeholder text for the program team to confirm.
 * ------------------------------------------------------------------ */
window.OG_CONFIG = {
  programName: 'OG Contributor Program',
  season: 'Season 2',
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

  // "Beyond content" section on the Guidelines page. EDIT freely.
  beyond: [
    { label: 'On-chain activity', icon: 'link', text: 'Use Canborsa for real. Your activity on the platform shows you know the product you talk about.',
      points: ['Trading crypto and real-world asset markets on Canborsa', 'Trying new markets and features as they launch', 'Staying active across the season, not just once'] },
    { label: 'Referrals', icon: 'gift', text: 'Grow the Canborsa community by bringing in people who actually use it.',
      points: ['Invite friends with your Canborsa referral link', 'Referrals who start trading count the most', 'Quality over quantity: no fake or duplicate accounts'] },
    { label: 'Community activity', icon: 'users', text: 'Be the OG people turn to in the Canborsa community.',
      points: ['Help newcomers in Discord, Telegram and on X', 'Share feedback, ideas and bug reports with the team', 'Join and support community events and campaigns'] },
    { label: 'Overall metrics', icon: 'chart', text: 'Your full footprint matters, not a single viral post.',
      points: ['Reach, engagement and conversations your content drives', 'Consistency of contributions across the season', 'Range: contributing across several categories'] },
  ],
  moreYouContribute: {
    title: 'The more you contribute, the more points you earn',
    text: 'Every quality contribution adds to your Total Points. Content, on-chain activity, referrals and community work all stack up, and consistent OGs who show up across categories climb the fastest.',
    pillars: [
      { h: 'Consistency', p: 'Show up every week, not just once.' },
      { h: 'Quality', p: 'Original, accurate, genuinely useful content.' },
      { h: 'Range', p: 'Contribute across content, on-chain and community.' },
    ],
  },

  rules: { // EDIT
    do: [
      'Tag @Canborsa_DEX and keep content accurate and on-topic.',
      'Create original content — your own words, charts and clips.',
      'Submit each piece once through the official submission flow.',
      'Keep it respectful: help newcomers understand Canborsa.',
    ],
    dont: [
      'No fake engagement of any kind. See the zero-tolerance policy below.',
      'No financial promises, price predictions framed as fact, or misleading claims.',
      'No duplicate, recycled or AI-spun spam content.',
      'No impersonating the Canborsa team or other contributors.',
    ],
  },

  // Zero-tolerance policy shown on the Guidelines page. EDIT freely.
  zeroTolerance: {
    title: 'Zero tolerance: fake engagement means an instant ban',
    text: 'The OG program rewards real impact. Any attempt to game the leaderboard leads to an immediate, permanent ban with no warning and no appeal.',
    items: [
      'Bought or bot-generated views, likes, replies, bookmarks or followers',
      'View farming, engagement pods, like-for-like groups or automated activity',
      'Fake, duplicate or self-referral accounts, and alt accounts of any kind',
      'Wash trading or any artificial on-chain activity to inflate stats',
    ],
    outcome: ['Permanent removal from the OG program', 'All points forfeited', 'No rewards, now or in future seasons'],
  },

  faq: [ // EDIT
    { q: 'How often does the leaderboard update?', a: 'The server re-reads the official Google Sheet every 5 minutes. When the sheet changes, the leaderboard updates automatically — no refresh needed.' },
    { q: 'Where do my points come from?', a: 'Points, ranks and contribution weights are calculated in the program\'s Google Sheet. This site displays them exactly as calculated and never re-scores anything.' },
    { q: 'My latest post isn\'t showing yet.', a: 'Submissions are reviewed and added to the sheet by the program team. Once your content is in the sheet, it appears here within 5 minutes.' },
    { q: 'What is Contribution Weight?', a: 'Your share of the program\'s total contribution, as calculated in the sheet. It\'s used when rewards are allocated.' },
    { q: 'Is this the official Canborsa app?', a: 'No. This is the dedicated OG Contributor Program portal. Trading happens on the Canborsa app.' },
  ],
};
