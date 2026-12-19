/* =========================================================
   放学别走 · 校园日常 Vlog 评论区
   功能：播放/双击点赞视频、添加主评论、添加回复、显示所有评论、
        查找评论、删除评论、点赞评论、表情回应、贴纸配图、本地持久化
   ========================================================= */
(function () {
  'use strict';

  const STORAGE_KEY = 'douyin-comments-campus-v2';
  const MAX_LEN = 120;
  const VIDEO_LIKE_BASE = 28400;
  const EMOJIS = ['😂', '🥹', '❤️', '🔥', '✨', '🌙', '🎧', '😭', '🥰', '👏', '💯', '🫶', '😍', '🤍', '💗', '🌸'];
  const REACTION_OPTIONS = ['😂', '🥹', '❤️', '🔥', '✨', '👏'];

  function defaultPlaceholder() {
    return window.innerWidth <= 1400 ? '说点什么…' : '说点什么，和大家聊聊…';
  }

  /* ---------- 头像生成（离线 SVG） ---------- */
  function shade(hex, ratio) {
    const num = parseInt(hex.replace('#', ''), 16);
    const r = Math.max(0, Math.min(255, Math.round(((num >> 16) & 255) * ratio)));
    const g = Math.max(0, Math.min(255, Math.round(((num >> 8) & 255) * ratio)));
    const b = Math.max(0, Math.min(255, Math.round((num & 255) * ratio)));
    return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
  }

  function makeAvatar(o) {
    const style = o.style || 'short';
    const accessory = o.accessory || 'none';
    const accent = o.accent || '#25f4ee';
    const eyes = o.eyes || 'open';
    const skinShade = shade(o.skin || '#ffd8cc', 0.9);

    const backHair = (style === 'long')
      ? '<path d="M17 48 C15 20 33 10 50 10 C67 10 85 20 83 48 C84 68 86 86 80 99 L64 99 L64 52 H36 L36 99 L20 99 C14 86 16 68 17 48 Z" fill="url(#hair)"/>'
      : (style === 'bob')
        ? '<path d="M19 48 C17 22 33 11 50 11 C67 11 83 22 81 48 L82 78 C74 87 66 82 64 74 L64 50 H36 L36 74 C34 82 26 87 18 78 Z" fill="url(#hair)"/>'
        : (style === 'bun')
          ? '<circle cx="50" cy="14" r="12" fill="url(#hair)"/><path d="M23 50 C21 25 35 13 50 13 C65 13 79 25 77 50 L76 66 H24 Z" fill="url(#hair)"/>'
          : '';

    const frontHair = (style === 'long')
      ? '<path d="M25 50 C23 24 36 13 50 13 C65 13 78 24 75 50 C73 38 67 29 59 24 C55 34 41 35 33 42 C29 44 27 47 25 50 Z" fill="url(#hair)"/>'
      : (style === 'bob')
        ? '<path d="M25 50 C23 24 36 13 50 13 C65 13 78 24 75 50 C71 40 68 33 62 28 C55 36 43 38 33 34 C29 38 27 44 25 50 Z" fill="url(#hair)"/>'
        : '<path d="M27 46 C24 24 37 14 50 14 C65 14 76 24 73 45 C68 35 61 30 53 28 C46 36 36 38 27 46 Z" fill="url(#hair)"/><path d="M27 44 C27 50 28 54 30 58 C31 51 31 47 32 43 Z" fill="url(#hair)"/><path d="M73 44 C73 50 72 54 70 58 C69 51 69 47 68 43 Z" fill="url(#hair)"/>';

    const eyeHtml = (eyes === 'happy')
      ? '<path d="M36.5 51.5 Q40.5 47 44.5 51.5" fill="none" stroke="#2a2038" stroke-width="2.2" stroke-linecap="round"/><path d="M55.5 51.5 Q59.5 47 63.5 51.5" fill="none" stroke="#2a2038" stroke-width="2.2" stroke-linecap="round"/>'
      : '<ellipse cx="40.5" cy="50" rx="2.5" ry="3.3" fill="#2a2038"/><circle cx="41.4" cy="48.8" r=".9" fill="#fff"/><ellipse cx="59.5" cy="50" rx="2.5" ry="3.3" fill="#2a2038"/><circle cx="60.4" cy="48.8" r=".9" fill="#fff"/>';

    const mouthHtml = (eyes === 'happy')
      ? '<path d="M45.6 58 Q50 64.5 54.4 58 Z" fill="#bf4b63"/>'
      : '<path d="M46.5 59 Q50 62.6 53.5 59" fill="none" stroke="#b84a63" stroke-width="1.9" stroke-linecap="round"/>';

    let accessoryHtml = '';
    if (accessory === 'headphones') {
      accessoryHtml = `<path d="M24 49 C24 21 76 21 76 49" fill="none" stroke="${accent}" stroke-width="4.2" stroke-linecap="round"/><rect x="19" y="43" width="10.5" height="17" rx="5.2" fill="${accent}"/><rect x="70.5" y="43" width="10.5" height="17" rx="5.2" fill="${accent}"/><rect x="22" y="47" width="2.2" height="7" rx="1.1" fill="rgba(255,255,255,.45)"/><rect x="73.5" y="47" width="2.2" height="7" rx="1.1" fill="rgba(255,255,255,.45)"/>`;
    } else if (accessory === 'glasses') {
      accessoryHtml = '<g fill="rgba(255,255,255,.1)" stroke="#2a2038" stroke-width="1.6"><circle cx="40.5" cy="50" r="7"/><circle cx="59.5" cy="50" r="7"/><path d="M47.5 50h5M33.5 49l-4-2M66.5 49l4-2" fill="none"/></g>';
    } else if (accessory === 'clip') {
      accessoryHtml = `<path d="m31.5 31 4.5-4.5M35.5 34.5l4.5-4.5" fill="none" stroke="${accent}" stroke-width="2.6" stroke-linecap="round"/>`;
    } else if (accessory === 'star') {
      accessoryHtml = `<path d="m33.5 24 1.5 3.1 3.4.4-2.5 2.4.6 3.4-3-1.7-3 1.7.6-3.4-2.5-2.4 3.4-.4Z" fill="${accent}" stroke="rgba(0,0,0,.18)" stroke-width=".5"/>`;
    }

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${o.bg[0]}"/><stop offset="1" stop-color="${o.bg[1]}"/></linearGradient>
        <linearGradient id="hair" x1="0" y1="0" x2="0.8" y2="1"><stop offset="0" stop-color="${o.hair[0]}"/><stop offset="1" stop-color="${o.hair[1]}"/></linearGradient>
      </defs>
      <rect width="100" height="100" fill="url(#bg)"/>
      <circle cx="83" cy="18" r="28" fill="rgba(255,255,255,.16)"/>
      <circle cx="14" cy="88" r="32" fill="rgba(0,0,0,.1)"/>
      ${backHair}
      <path d="M9 103 C12 84 28 77 50 77 C72 77 88 84 91 103 Z" fill="${o.top}"/>
      <path d="M39 79 Q50 88 61 79" fill="none" stroke="rgba(160,120,210,.28)" stroke-width="2.4" stroke-linecap="round"/>
      <rect x="43" y="63" width="14" height="17" rx="6" fill="${skinShade}"/>
      <circle cx="28.5" cy="51" r="4.6" fill="${o.skin}"/>
      <circle cx="71.5" cy="51" r="4.6" fill="${o.skin}"/>
      <ellipse cx="50" cy="48" rx="21" ry="23" fill="${o.skin}"/>
      ${frontHair}
      <path d="M36.5 43.5 Q40.5 41.8 44 43.2" fill="none" stroke="#3a2a44" stroke-width="1.4" stroke-linecap="round" opacity=".55"/>
      <path d="M56 43.2 Q59.5 41.8 63.5 43.5" fill="none" stroke="#3a2a44" stroke-width="1.4" stroke-linecap="round" opacity=".55"/>
      ${eyeHtml}
      <ellipse cx="34.5" cy="57.5" rx="4.6" ry="2.3" fill="${o.blush}" opacity=".55"/>
      <ellipse cx="65.5" cy="57.5" rx="4.6" ry="2.3" fill="${o.blush}" opacity=".55"/>
      ${mouthHtml}
      ${accessoryHtml}
    </svg>`;

    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  }

  const AVATARS = {
    me: makeAvatar({ bg: ['#ff8cbd', '#84acff'], hair: ['#2a1b4a', '#43286f'], skin: '#ffd9cd', top: '#ffffff', style: 'bob', eyes: 'open', accessory: 'headphones', accent: '#24c9e8', blush: '#ff8fa8' }),
    host: makeAvatar({ bg: ['#9ed8ff', '#ffa7cd'], hair: ['#2c2038', '#4d3160'], skin: '#ffd9cc', top: '#ffffff', style: 'bob', eyes: 'happy', accessory: 'clip', accent: '#ff6b9d', blush: '#ff8cae' }),
    desk: makeAvatar({ bg: ['#ffd28a', '#ff8fb1'], hair: ['#6b3a2e', '#a35d47'], skin: '#ffe0d2', top: '#fff8f0', style: 'long', eyes: 'happy', accessory: 'clip', accent: '#63c7ff', blush: '#ff8f98' }),
    azhe: makeAvatar({ bg: ['#8fb8ff', '#6a7bff'], hair: ['#1d2544', '#34437a'], skin: '#ffd9ca', top: '#f4f8ff', style: 'short', eyes: 'open', accessory: 'glasses', blush: '#ff9aa6' }),
    puff: makeAvatar({ bg: ['#ffe7a3', '#ffa9c2'], hair: ['#6b4130', '#9c6244'], skin: '#ffe2cf', top: '#fff6ea', style: 'bun', eyes: 'happy', accessory: 'none', blush: '#ff9c8a' }),
    planet: makeAvatar({ bg: ['#c9b4ff', '#88a8ff'], hair: ['#32235c', '#5b3ea0'], skin: '#ffd9d0', top: '#ffffff', style: 'long', eyes: 'open', accessory: 'star', accent: '#ffe07a', blush: '#ff8fb5' }),
    mountain: makeAvatar({ bg: ['#a8ead9', '#79b7ff'], hair: ['#22303a', '#3c5560'], skin: '#ffdccd', top: '#ffffff', style: 'short', eyes: 'happy', accessory: 'none', blush: '#ff9c9c' }),
    orange: makeAvatar({ bg: ['#ffc48a', '#ff97a8'], hair: ['#7a3a20', '#b05a2c'], skin: '#ffdecb', top: '#fff5e6', style: 'short', eyes: 'open', accessory: 'none', blush: '#ff8f8f' }),
    taro: makeAvatar({ bg: ['#e0c8ff', '#a7a5ff'], hair: ['#3a2358', '#6a4894'], skin: '#ffe0d8', top: '#fbf5ff', style: 'bun', eyes: 'happy', accessory: 'clip', accent: '#ffffff', blush: '#ff8fbf' }),
  };

  const AUTHORS = {
    me: { name: '青春不喂狗' },
    host: { name: '小满同学' },
    desk: { name: '同桌小林' },
    azhe: { name: '三班的阿哲' },
    puff: { name: '奶油泡芙' },
    planet: { name: '一颗小行星' },
    mountain: { name: '山止川行' },
    orange: { name: '阿橘' },
    taro: { name: '芋泥波波' },
  };

  function authorName(key) {
    return (AUTHORS[key] && AUTHORS[key].name) || '抖音用户';
  }

  function authorAvatar(key) {
    return AVATARS[key] || AVATARS.me;
  }

  /* ---------- 贴纸配图（离线 SVG） ---------- */
  function stickerUri(svg) {
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  }

  const STICKER_SVGS = {
    sunset: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 140">
      <defs><linearGradient id="a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9cc6"/><stop offset=".55" stop-color="#ffd3b8"/><stop offset="1" stop-color="#b9ccff"/></linearGradient></defs>
      <rect width="200" height="140" fill="url(#a)"/>
      <circle cx="142" cy="58" r="38" fill="#fff4c2" opacity=".24"/><circle cx="142" cy="58" r="25" fill="#fff4c2" opacity=".96"/>
      <g fill="#fff" opacity=".74"><ellipse cx="44" cy="36" rx="24" ry="7"/><ellipse cx="60" cy="29" rx="14" ry="6"/><ellipse cx="174" cy="86" rx="24" ry="6"/></g>
      <path d="M0 108 Q42 90 86 104 T168 99 T200 106 V140 H0Z" fill="#9a84e3" opacity=".72"/>
      <path d="M0 123 Q60 111 120 123 T200 121 V140 H0Z" fill="#7a66c9" opacity=".82"/>
      <g><rect x="20" y="86" width="48" height="34" rx="3" fill="#fff8ea"/><rect x="22" y="78" width="44" height="9" rx="2" fill="#ff92ba"/><rect x="26" y="95" width="8" height="8" rx="1.5" fill="#ffd98a"/><rect x="40" y="95" width="8" height="8" rx="1.5" fill="#ffd98a"/><rect x="54" y="95" width="8" height="8" rx="1.5" fill="#ffd98a"/><rect x="26" y="107" width="8" height="7" rx="1.5" fill="#ffd98a"/><rect x="40" y="107" width="8" height="7" rx="1.5" fill="#ffd98a"/></g>
      <g fill="#fff"><circle cx="24" cy="22" r="2"/><circle cx="88" cy="18" r="1.5"/><circle cx="176" cy="26" r="2"/><circle cx="114" cy="42" r="1.3"/></g>
      <path d="m96 24 2.2 5 5 2.2-5 2.2-2.2 5-2.2-5-5-2.2 5-2.2Z" fill="#fff" opacity=".9"/>
    </svg>`,
    sakura: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 140">
      <defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#cdeaff"/><stop offset=".55" stop-color="#ffe3f2"/><stop offset="1" stop-color="#fff1d6"/></linearGradient></defs>
      <rect width="200" height="140" fill="url(#a)"/>
      <circle cx="32" cy="106" r="30" fill="#fff" opacity=".26"/><circle cx="174" cy="34" r="24" fill="#fff" opacity=".3"/>
      <path d="M-8 36 C36 46 66 68 102 64 C128 61 148 48 174 56" fill="none" stroke="#9b667f" stroke-width="5" stroke-linecap="round"/>
      <path d="M62 58 C52 46 46 38 36 32 M116 62 C126 78 134 88 148 96 M146 52 C154 44 162 40 170 38" fill="none" stroke="#9b667f" stroke-width="3.4" stroke-linecap="round"/>
      <g transform="translate(44 38)"><g fill="#ffb1d2"><circle cx="0" cy="-8" r="6"/><circle cx="7.6" cy="-2.5" r="6"/><circle cx="4.7" cy="6.5" r="6"/><circle cx="-4.7" cy="6.5" r="6"/><circle cx="-7.6" cy="-2.5" r="6"/></g><circle r="3.2" fill="#fff3b5"/></g>
      <g transform="translate(102 62) scale(.9)"><g fill="#ffa9cd"><circle cx="0" cy="-8" r="6"/><circle cx="7.6" cy="-2.5" r="6"/><circle cx="4.7" cy="6.5" r="6"/><circle cx="-4.7" cy="6.5" r="6"/><circle cx="-7.6" cy="-2.5" r="6"/></g><circle r="3.2" fill="#fff3b5"/></g>
      <g transform="translate(146 92) scale(1.08)"><g fill="#ffbcd9"><circle cx="0" cy="-8" r="6"/><circle cx="7.6" cy="-2.5" r="6"/><circle cx="4.7" cy="6.5" r="6"/><circle cx="-4.7" cy="6.5" r="6"/><circle cx="-7.6" cy="-2.5" r="6"/></g><circle r="3.2" fill="#fff3b5"/></g>
      <g transform="translate(168 44) scale(.72)"><g fill="#ffb1d2"><circle cx="0" cy="-8" r="6"/><circle cx="7.6" cy="-2.5" r="6"/><circle cx="4.7" cy="6.5" r="6"/><circle cx="-4.7" cy="6.5" r="6"/><circle cx="-7.6" cy="-2.5" r="6"/></g><circle r="3.2" fill="#fff3b5"/></g>
      <g fill="#ffc4dd"><ellipse cx="76" cy="24" rx="5" ry="3" transform="rotate(-28 76 24)"/><ellipse cx="122" cy="114" rx="6" ry="3.5" transform="rotate(24 122 114)"/><ellipse cx="30" cy="86" rx="4.5" ry="2.8" transform="rotate(-40 30 86)"/><ellipse cx="184" cy="78" rx="4.5" ry="2.6" transform="rotate(32 184 78)"/></g>
      <g fill="#fff"><circle cx="70" cy="86" r="1.8"/><circle cx="182" cy="104" r="2"/><circle cx="112" cy="24" r="1.6"/></g>
    </svg>`,
    milktea: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 140">
      <defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3dc"/><stop offset="1" stop-color="#ffe1ee"/></linearGradient></defs>
      <rect width="200" height="140" fill="url(#a)"/>
      <circle cx="38" cy="34" r="23" fill="#fff" opacity=".55"/><circle cx="170" cy="102" r="28" fill="#ffd0e4" opacity=".62"/><circle cx="26" cy="110" r="14" fill="#ffe2b8" opacity=".7"/>
      <path d="M112 46 132 12" stroke="#ff7fae" stroke-width="7" stroke-linecap="round"/><path d="M114 42 124 26" stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>
      <rect x="60" y="36" width="84" height="14" rx="7" fill="#fff" stroke="#ffb4d0" stroke-width="3"/>
      <path d="M67 50 H137 L128 121 C127 128 122 132 115 132 H89 C82 132 77 128 76 121 Z" fill="#fff9f2" stroke="#ffa9c9" stroke-width="3"/>
      <path d="M73 78 H132 L128 116 C127 124 122 127 115 127 H89 C82 127 78 124 77 116 Z" fill="#f6c5a8" opacity=".58"/>
      <g fill="#7a4a3f" opacity=".9"><circle cx="87" cy="118" r="5"/><circle cx="100" cy="121" r="5"/><circle cx="113" cy="118" r="5"/><circle cx="94" cy="109" r="4.5"/><circle cx="107" cy="109" r="4.5"/><circle cx="121" cy="111" r="4"/></g>
      <path d="M87 88q3.5-3.5 7 0M106 88q3.5-3.5 7 0" fill="none" stroke="#7a4a63" stroke-width="2.3" stroke-linecap="round"/>
      <circle cx="83" cy="95" r="3.4" fill="#ff9ab8" opacity=".7"/><circle cx="117" cy="95" r="3.4" fill="#ff9ab8" opacity=".7"/>
      <path d="M96 94q4 4 8 0" fill="none" stroke="#7a4a63" stroke-width="2" stroke-linecap="round"/>
      <path d="M100 67c-3-5-10-2-7 3l7 7 7-7c3-5-4-8-7-3Z" fill="#ff7fae"/>
      <g fill="#fff"><path d="m38 54 2 4.5 4.5 2-4.5 2-2 4.5-2-4.5-4.5-2 4.5-2Z" opacity=".95"/><path d="m164 36 1.6 3.6 3.6 1.6-3.6 1.6-1.6 3.6-1.6-3.6-3.6-1.6 3.6-1.6Z" opacity=".9"/></g>
    </svg>`,
    cat: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 140">
      <defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9edff"/><stop offset=".55" stop-color="#f0e6ff"/><stop offset="1" stop-color="#ffe5f3"/></linearGradient></defs>
      <rect width="200" height="140" fill="url(#a)"/>
      <circle cx="34" cy="30" r="22" fill="#fff" opacity=".5"/><circle cx="170" cy="108" r="28" fill="#fff" opacity=".42"/>
      <path d="M22 122 C60 112 140 112 178 122" fill="none" stroke="#c8b4ee" stroke-width="5" stroke-linecap="round" opacity=".6"/>
      <path d="M62 64 58 30 88 48Z" fill="#fffaf5" stroke="#ffc0d8" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M138 64 142 30 112 48Z" fill="#fffaf5" stroke="#ffc0d8" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M66 55 64 39 80 48Z" fill="#ffc0d8"/><path d="M134 55 136 39 120 48Z" fill="#ffc0d8"/>
      <path d="M56 80 C56 58 76 48 100 48 C124 48 144 58 144 80 C144 104 126 118 100 118 C74 118 56 104 56 80Z" fill="#fffaf5" stroke="#ffc0d8" stroke-width="3.5"/>
      <path d="M78 82q6-6 12 0M110 82q6-6 12 0" fill="none" stroke="#6f4d7c" stroke-width="3.4" stroke-linecap="round"/>
      <ellipse cx="72" cy="94" rx="7" ry="4" fill="#ffb3cf" opacity=".75"/><ellipse cx="128" cy="94" rx="7" ry="4" fill="#ffb3cf" opacity=".75"/>
      <path d="M95 92h10l-5 5Z" fill="#ff8fb8"/>
      <path d="M100 97q-4 5-8 1M100 97q4 5 8 1" fill="none" stroke="#6f4d7c" stroke-width="2" stroke-linecap="round"/>
      <path d="M56 88 36 84M56 96 38 98M144 88l20-4M144 96l18 2" fill="none" stroke="#c8a6d8" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M76 118 C76 108 88 108 88 118M112 118 C112 108 124 108 124 118" fill="#fffaf5" stroke="#ffc0d8" stroke-width="3"/>
      <g fill="#fff"><path d="m36 46 2 4.5 4.5 2-4.5 2-2 4.5-2-4.5-4.5-2 4.5-2Z" opacity=".95"/><path d="m164 56 1.7 3.7 3.7 1.7-3.7 1.7-1.7 3.7-1.7-3.7-3.7-1.7 3.7-1.7Z" opacity=".9"/></g>
    </svg>`,
  };

  const STICKERS = {
    sunset: { name: '晚霞收藏家', src: stickerUri(STICKER_SVGS.sunset) },
    sakura: { name: '樱花味的春天', src: stickerUri(STICKER_SVGS.sakura) },
    milktea: { name: '草莓牛奶', src: stickerUri(STICKER_SVGS.milktea) },
    cat: { name: '窗台小猫', src: stickerUri(STICKER_SVGS.cat) },
  };
  const STICKER_ORDER = ['sunset', 'sakura', 'milktea', 'cat'];

  /* ---------- 初始数据（校园日常 Vlog 主题） ---------- */
  function createSeedState() {
    const now = Date.now();
    const h = 60 * 60 * 1000;
    return {
      version: 2,
      comments: [
        {
          id: 'c_desk',
          authorKey: 'desk',
          content: '最后一节课的晚霞也太好看了吧！我们班窗户正好对着操场，全班都在偷偷拍照。',
          createdAt: now - 2.1 * h,
          location: '上海',
          likes: 12480,
          liked: false,
          reactions: [{ emoji: '😂', count: 24, mine: false }, { emoji: '❤️', count: 8, mine: false }],
          replies: [
            { id: 'r_desk_1', authorKey: 'host', content: '哈哈被发现了，我也在拍！晚霞只有十分钟，青春也只有一次呀。', createdAt: now - 1.8 * h, location: '上海', likes: 862, liked: false, reactions: [{ emoji: '❤️', count: 32, mine: false }] },
            { id: 'r_desk_2', authorKey: 'orange', content: '同一个世界同一个教室，老师还在讲台上讲高数。', createdAt: now - 1.4 * h, location: '广东', likes: 126, liked: false, reactions: [{ emoji: '😂', count: 15, mine: false }] },
            { id: 'r_desk_3', authorKey: 'desk', replyTo: '小满同学', content: '被作者回复了！！明天帮你占靠窗的位置。', createdAt: now - 1.1 * h, location: '上海', likes: 248, liked: false, reactions: [] },
          ],
        },
        {
          id: 'c_azhe',
          authorKey: 'azhe',
          content: 'BGM 一响我就知道，这是属于我们的夏天。',
          createdAt: now - 1.6 * h,
          location: '江苏',
          likes: 6421,
          liked: false,
          reactions: [{ emoji: '🔥', count: 16, mine: false }, { emoji: '🥹', count: 6, mine: false }],
          replies: [
            { id: 'r_azhe_1', authorKey: 'taro', content: '求 BGM 名字！', createdAt: now - 1.2 * h, location: '四川', likes: 86, liked: false, reactions: [] },
            { id: 'r_azhe_2', authorKey: 'azhe', replyTo: '芋泥波波', content: '《晚风告白》，校园广播站最近一直在放。', createdAt: now - 0.9 * h, location: '江苏', likes: 54, liked: false, reactions: [{ emoji: '✨', count: 4, mine: false }] },
          ],
        },
        {
          id: 'c_puff',
          authorKey: 'puff',
          content: '食堂二楼的草莓牛奶和晚霞一样甜，建议大家下课都去试试。',
          createdAt: now - 3.4 * h,
          location: '福建',
          likes: 3186,
          liked: false,
          authorLiked: true,
          sticker: 'milktea',
          reactions: [{ emoji: '❤️', count: 12, mine: false }, { emoji: '😂', count: 3, mine: false }],
          replies: [],
        },
        {
          id: 'c_me',
          authorKey: 'me',
          content: '这个评论区已经做成网页版啦：添加、回复、显示全部、搜索、点赞、删除都能用，快来试试 👇',
          createdAt: now - 0.5 * h,
          location: '上海',
          likes: 1520,
          liked: false,
          reactions: [{ emoji: '👏', count: 9, mine: false }, { emoji: '😂', count: 4, mine: false }],
          replies: [
            { id: 'r_me_1', authorKey: 'host', content: '这就是那个什么抖音作业？完成度很高。', createdAt: now - 0.4 * h, location: '上海', likes: 168, liked: false, reactions: [] },
            { id: 'r_me_2', authorKey: 'desk', replyTo: '青春不喂狗', content: '试了，点赞的时候会冒小爱心，好可爱！', createdAt: now - 0.2 * h, location: '上海', likes: 96, liked: false, reactions: [{ emoji: '❤️', count: 5, mine: false }] },
          ],
        },
        {
          id: 'c_planet',
          authorKey: 'planet',
          content: '看到操场那一幕突然想起高中晚自习，原来青春真的会发光。',
          createdAt: now - 4.6 * h,
          location: '四川',
          likes: 986,
          liked: false,
          sticker: 'sunset',
          reactions: [{ emoji: '🥹', count: 7, mine: false }],
          replies: [],
        },
        {
          id: 'c_mountain',
          authorKey: 'mountain',
          content: '求封面！想拿来当聊天背景～',
          createdAt: now - 5.2 * h,
          location: '重庆',
          likes: 642,
          liked: false,
          reactions: [{ emoji: '✨', count: 5, mine: false }],
          replies: [
            { id: 'r_mountain_1', authorKey: 'host', content: '封面放在主页动态里啦，自取～', createdAt: now - 4.8 * h, location: '上海', likes: 88, liked: false, reactions: [] },
          ],
        },
      ],
    };
  }

  /* ---------- 本地存储 ---------- */
  function isValidState(data) {
    if (!data || data.version !== 2 || !Array.isArray(data.comments)) return false;
    const validItem = (item) => item && typeof item.id === 'string' && typeof item.content === 'string' && typeof item.authorKey === 'string';
    return data.comments.every((c) => validItem(c) && Array.isArray(c.replies) && c.replies.every(validItem));
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (isValidState(parsed)) return parsed;
      }
    } catch (err) {
      /* 忽略存储异常，回退到初始数据 */
    }
    return createSeedState();
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      /* 忽略隐私模式等场景下的存储异常 */
    }
  }

  /* ---------- 工具函数 ---------- */
  const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (ch) => ESC_MAP[ch]);
  }

  function normalize(value) {
    return String(value == null ? '' : value).toLowerCase();
  }

  function getTokens() {
    const trimmed = normalize(query).trim();
    return trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
  }

  function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function highlight(text, tokens) {
    if (!tokens || !tokens.length) return esc(text);
    const sorted = tokens.slice().sort((a, b) => b.length - a.length);
    const re = new RegExp(`(${sorted.map(escapeRegExp).join('|')})`, 'gi');
    return String(text)
      .split(re)
      .map((part, index) => (index % 2 === 1 ? `<mark>${esc(part)}</mark>` : esc(part)))
      .join('');
  }

  function formatCount(n) {
    const num = Number(n) || 0;
    if (num <= 0) return '赞';
    if (num < 10000) return String(num);
    return `${(num / 10000).toFixed(1).replace(/\.0$/, '')}万`;
  }

  function formatTime(ts) {
    const value = Number(ts) || 0;
    const diff = Math.max(0, Date.now() - value);
    if (diff < 60 * 1000) return '刚刚';
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}分钟前`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}小时前`;
    const days = Math.floor(hours / 24);
    if (days === 1) return '昨天';
    if (days < 7) return `${days}天前`;
    const date = new Date(value);
    return `${date.getMonth() + 1}月${date.getDate()}日`;
  }

  let idCounter = 0;
  function uid(prefix) {
    idCounter += 1;
    return `${prefix}_${Date.now().toString(36)}_${idCounter.toString(36)}`;
  }

  function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function stickerName(key) {
    return key && STICKERS[key] ? STICKERS[key].name : '';
  }

  function commentHaystack(comment) {
    return `${comment.content} ${authorName(comment.authorKey)} ${stickerName(comment.sticker)}`;
  }

  function replyHaystack(reply) {
    return `${reply.content} ${authorName(reply.authorKey)} ${reply.replyTo || ''} ${stickerName(reply.sticker)}`;
  }

  function matchesTokens(haystack, tokens) {
    if (!tokens.length) return true;
    const target = normalize(haystack);
    return tokens.every((token) => target.includes(token));
  }

  function findTarget(parentId, id) {
    const comment = state.comments.find((c) => c.id === parentId);
    if (!comment) return null;
    if (id === parentId) {
      return { comment, isReply: false, item: comment, author: { name: authorName(comment.authorKey) } };
    }
    const reply = comment.replies.find((r) => r.id === id);
    if (!reply) return null;
    return { comment, isReply: true, item: reply, author: { name: authorName(reply.authorKey) } };
  }

  /* ---------- DOM 引用 ---------- */
  const els = {};
  function cacheElements() {
    const ids = [
      'phone', 'campusVideo', 'videoPlayBtn', 'muteBtn', 'videoSearchBtn', 'videoProgress', 'heartLayer',
      'sheetToggle', 'totalCount', 'headSub', 'showAllBtn', 'showAllLabel', 'searchBox', 'searchInput',
      'searchClear', 'resultHint', 'commentScroll', 'commentList', 'composer', 'replyBanner',
      'replyTargetName', 'cancelReplyBtn', 'stickerPreview', 'stickerPreviewImg', 'stickerPreviewName',
      'removeStickerBtn', 'emojiPanel', 'stickerPanel', 'composerAvatar', 'editorWrap', 'commentInput',
      'emojiTrigger', 'stickerTrigger', 'sendBtn', 'sendLabel', 'charCount', 'deleteModal', 'modalTitle',
      'modalDesc', 'modalCancel', 'modalConfirm', 'toastRegion', 'railAvatar', 'followBtn', 'videoLikeBtn',
      'videoLikeCount', 'railCommentBtn', 'videoFavBtn', 'videoFavCount', 'videoShareBtn', 'railCommentCount',
    ];
    ids.forEach((id) => { els[id] = document.getElementById(id); });
    els.sortTabs = Array.from(document.querySelectorAll('.sort-tab'));
    els.sortWrap = document.querySelector('.sort-tabs');
  }

  /* ---------- 页面状态 ---------- */
  let sortMode = 'hot';
  let query = '';
  let expandAll = false;
  const expandedIds = new Set();
  let replyTarget = null;
  let highlightId = null;
  let pendingDelete = null;
  let lastDeleted = null;
  let lastFocused = null;
  let modalCloseTimer = null;
  let toastTimer = null;
  let reactionPicker = null;
  let pendingSticker = null;
  let sheetCollapsed = false;
  let following = false;
  let videoLiked = false;
  let videoFav = false;
  let videoFavCount = 6421;
  let lastVideoTap = 0;
  let videoClickTimer = null;

  /* ---------- 渲染：评论列表 ---------- */
  function renderBadges(item) {
    let html = '';
    if (item.authorKey === 'host') html += '<span class="badge badge-author">作者</span>';
    if (item.authorKey === 'me') html += '<span class="badge badge-me">我</span>';
    if (item.authorLiked) html += '<span class="badge badge-author-like"><svg class="icon" aria-hidden="true"><use href="#i-heart"></use></svg>作者赞过</span>';
    return html;
  }

  function renderLikeButton(item, parentId, id) {
    const liked = !!item.liked;
    const likes = Number(item.likes) || 0;
    return `<button class="like-btn${liked ? ' is-liked' : ''}" type="button" data-action="like" data-parent="${esc(parentId)}" data-id="${esc(id)}" aria-pressed="${liked}" aria-label="${liked ? '取消点赞' : '点赞'}，当前 ${likes} 个赞"><svg class="icon" aria-hidden="true"><use href="#i-heart"></use></svg><span class="like-count">${formatCount(likes)}</span></button>`;
  }

  function renderReactions(item, parentId, id) {
    const reactions = Array.isArray(item.reactions) ? item.reactions : [];
    const pickerOpen = !!(reactionPicker && reactionPicker.parentId === parentId && reactionPicker.id === id);
    let html = '<div class="reaction-bar">';
    reactions.forEach((r) => {
      if (!r || !r.emoji) return;
      const count = Number(r.count) || 0;
      if (count <= 0 && !r.mine) return;
      html += `<button class="reaction-chip${r.mine ? ' is-mine' : ''}" type="button" data-action="react" data-parent="${esc(parentId)}" data-id="${esc(id)}" data-emoji="${esc(r.emoji)}" aria-pressed="${!!r.mine}" aria-label="${r.mine ? '取消' : '添加'}表情回应 ${esc(r.emoji)}，当前 ${count} 个"><span class="reaction-emoji">${esc(r.emoji)}</span><span class="reaction-count">${count}</span></button>`;
    });
    html += `<button class="reaction-add" type="button" data-action="open-reactions" data-parent="${esc(parentId)}" data-id="${esc(id)}" aria-label="添加表情回应" aria-expanded="${pickerOpen}"><svg class="icon" aria-hidden="true"><use href="#i-smile-plus"></use></svg></button></div>`;
    if (pickerOpen) {
      html += `<div class="reaction-picker" role="group" aria-label="选择表情回应">${REACTION_OPTIONS.map((e) => `<button class="reaction-picker-btn" type="button" data-action="react" data-parent="${esc(parentId)}" data-id="${esc(id)}" data-emoji="${esc(e)}" aria-label="表情回应 ${esc(e)}">${esc(e)}</button>`).join('')}</div>`;
    }
    return html;
  }

  function renderSticker(item) {
    const key = item.sticker;
    if (!key || !STICKERS[key]) return '';
    const sticker = STICKERS[key];
    return `<figure class="comment-sticker"><img src="${sticker.src}" alt="贴纸：${esc(sticker.name)}" loading="lazy"><figcaption>${esc(sticker.name)}</figcaption></figure>`;
  }

  function renderReply(reply, parentId, tokens, freshId) {
    const name = authorName(reply.authorKey);
    const freshClass = freshId === reply.id ? ' is-fresh' : '';
    const replyToHtml = reply.replyTo
      ? `<span class="reply-to">回复 <b>@${tokens.length ? highlight(reply.replyTo, tokens) : esc(reply.replyTo)}</b>：</span>`
      : '';
    const contentHtml = tokens.length ? highlight(reply.content, tokens) : esc(reply.content);
    const textHtml = (reply.replyTo || reply.content)
      ? `<p class="reply-text">${replyToHtml}${contentHtml}</p>`
      : '';
    const timeText = `${formatTime(reply.createdAt)}${reply.location ? ` · ${esc(reply.location)}` : ''}`;

    return `<div class="reply${freshClass}" data-comment-id="${esc(reply.id)}">
      <img class="avatar avatar-sm" src="${authorAvatar(reply.authorKey)}" alt="${esc(name)}的头像" loading="lazy">
      <div class="reply-main">
        <div class="reply-head">
          <span class="author-name">${esc(name)}</span>${renderBadges(reply)}
        </div>
        ${textHtml}
        ${renderSticker(reply)}
        <div class="reply-meta">
          <span class="meta-time">${timeText}</span>
          <div class="meta-actions">
            <button class="text-action reply-action" type="button" data-action="reply" data-parent="${esc(parentId)}" data-id="${esc(reply.id)}" aria-label="回复 ${esc(name)}">
              <svg class="icon" aria-hidden="true"><use href="#i-reply"></use></svg><span>回复</span>
            </button>
            <button class="text-action delete-action" type="button" data-action="delete" data-parent="${esc(parentId)}" data-id="${esc(reply.id)}" aria-label="删除 ${esc(name)} 的回复">
              <svg class="icon" aria-hidden="true"><use href="#i-trash"></use></svg><span>删除</span>
            </button>
            ${renderLikeButton(reply, parentId, reply.id)}
          </div>
        </div>
        ${renderReactions(reply, parentId, reply.id)}
      </div>
    </div>`;
  }

  function renderThread(thread, tokens, isSearch, freshId) {
    const c = thread.comment;
    const name = authorName(c.authorKey);
    const freshClass = freshId === c.id ? ' is-fresh' : '';
    const contentHtml = tokens.length ? highlight(c.content, tokens) : esc(c.content);
    const textHtml = c.content ? `<p class="comment-text">${contentHtml}</p>` : '';
    const timeText = `${formatTime(c.createdAt)}${c.location ? ` · ${esc(c.location)}` : ''}`;

    let visibleReplies = [];
    let repliesVisible = false;
    if (isSearch) {
      visibleReplies = thread.replies;
      repliesVisible = visibleReplies.length > 0;
    } else if (expandAll || expandedIds.has(c.id)) {
      visibleReplies = c.replies;
      repliesVisible = visibleReplies.length > 0;
    }

    let toggleHtml = '';
    if (!isSearch && c.replies.length > 0 && !expandAll) {
      const isOpen = expandedIds.has(c.id);
      toggleHtml = `<button class="replies-toggle" type="button" data-action="toggle-replies" data-id="${esc(c.id)}" aria-expanded="${isOpen}">
        <span>${isOpen ? '收起回复' : `展开 ${c.replies.length} 条回复`}</span>
        <svg class="icon" aria-hidden="true"><use href="#i-chevron"></use></svg>
      </button>`;
    }

    let repliesHtml = '';
    if (repliesVisible) {
      repliesHtml = `<div class="replies" role="group" aria-label="${visibleReplies.length} 条回复">
        ${visibleReplies.map((r) => renderReply(r, c.id, tokens, freshId)).join('')}
      </div>`;
    }

    return `<article class="comment${freshClass}" data-comment-id="${esc(c.id)}">
      <img class="avatar" src="${authorAvatar(c.authorKey)}" alt="${esc(name)}的头像" loading="lazy">
      <div class="comment-main">
        <div class="comment-head">
          <span class="author-name">${esc(name)}</span>${renderBadges(c)}
        </div>
        ${textHtml}
        ${renderSticker(c)}
        <div class="comment-meta">
          <span class="meta-time">${timeText}</span>
          <div class="meta-actions">
            <button class="text-action reply-action" type="button" data-action="reply" data-parent="${esc(c.id)}" data-id="${esc(c.id)}" aria-label="回复 ${esc(name)}">
              <svg class="icon" aria-hidden="true"><use href="#i-reply"></use></svg><span>回复</span>
            </button>
            <button class="text-action delete-action" type="button" data-action="delete" data-parent="${esc(c.id)}" data-id="${esc(c.id)}" aria-label="删除 ${esc(name)} 的评论">
              <svg class="icon" aria-hidden="true"><use href="#i-trash"></use></svg><span>删除</span>
            </button>
            ${renderLikeButton(c, c.id, c.id)}
          </div>
        </div>
        ${renderReactions(c, c.id, c.id)}
        ${toggleHtml}
        ${repliesHtml}
      </div>
    </article>`;
  }

  function renderEmpty(isSearch, total) {
    if (isSearch) {
      return `<div class="empty-state">
        <div class="empty-icon" aria-hidden="true"><svg class="icon"><use href="#i-search"></use></svg></div>
        <h3>没有找到相关评论</h3>
        <p>换个关键词试试，或清除搜索查看全部 ${total} 条评论。</p>
        <button class="empty-action" type="button" data-action="clear-search">清除搜索</button>
      </div>`;
    }
    return `<div class="empty-state">
      <div class="empty-icon" aria-hidden="true"><svg class="icon"><use href="#i-comment"></use></svg></div>
      <h3>还没有评论</h3>
      <p>来抢个沙发，说说你的第一感受吧。</p>
      <button class="empty-action" type="button" data-action="focus-composer">写下第一条评论</button>
    </div>`;
  }

  function render() {
    const tokens = getTokens();
    const isSearch = tokens.length > 0;

    els.searchClear.hidden = query.length === 0;
    els.searchBox.classList.toggle('has-query', query.length > 0);

    els.showAllBtn.classList.toggle('is-active', expandAll);
    els.showAllBtn.setAttribute('aria-pressed', String(expandAll));
    els.showAllLabel.textContent = expandAll ? '收起回复' : '显示所有评论';

    const mainCount = state.comments.length;
    const replyCount = state.comments.reduce((sum, c) => sum + c.replies.length, 0);
    const total = mainCount + replyCount;
    els.totalCount.textContent = String(total);
    els.railCommentCount.textContent = formatCount(total);
    els.headSub.textContent = `${mainCount} 条主评论 · ${replyCount} 条回复 · 已自动保存`;

    const threads = [];
    let matchCount = 0;
    state.comments.forEach((comment) => {
      const parentMatch = !isSearch || matchesTokens(commentHaystack(comment), tokens);
      const matchedReplies = isSearch
        ? comment.replies.filter((r) => matchesTokens(replyHaystack(r), tokens))
        : comment.replies;
      if (isSearch && !parentMatch && matchedReplies.length === 0) return;
      if (isSearch) matchCount += (parentMatch ? 1 : 0) + matchedReplies.length;
      threads.push({
        comment,
        parentMatch,
        replies: isSearch ? (parentMatch ? comment.replies : matchedReplies) : comment.replies,
      });
    });

    if (sortMode === 'new') {
      threads.sort((a, b) => (Number(b.comment.createdAt) || 0) - (Number(a.comment.createdAt) || 0));
    } else {
      threads.sort((a, b) => (Number(b.comment.likes) || 0) - (Number(a.comment.likes) || 0));
    }

    if (isSearch) {
      els.resultHint.textContent = matchCount > 0 ? `找到 ${matchCount} 条相关评论` : '没有匹配到评论';
    } else {
      els.resultHint.textContent = `${mainCount} 条主评论 · ${replyCount} 条回复`;
    }

    const freshId = highlightId;
    highlightId = null;

    if (threads.length === 0) {
      els.commentList.innerHTML = renderEmpty(isSearch, total);
    } else {
      els.commentList.innerHTML = threads
        .map((thread) => renderThread(thread, tokens, isSearch, freshId))
        .join('');
    }

    if (freshId) {
      const target = Array.from(els.commentList.querySelectorAll('[data-comment-id]'))
        .find((el) => el.dataset.commentId === freshId);
      if (target) {
        requestAnimationFrame(() => scrollElementIntoView(target));
      }
    }
  }

  function syncSortTabs() {
    els.sortTabs.forEach((tab) => {
      const active = tab.dataset.sort === sortMode;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-pressed', String(active));
    });
  }

  function scrollElementIntoView(el) {
    const scrollRect = els.commentScroll.getBoundingClientRect();
    const elRect = el.getBoundingClientRect();
    const targetTop = els.commentScroll.scrollTop + (elRect.top - scrollRect.top) - 10;
    els.commentScroll.scrollTo({
      top: Math.max(0, targetTop),
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  }

  /* ---------- 评论输入区 ---------- */
  function autoResizeInput() {
    els.commentInput.style.height = 'auto';
    els.commentInput.style.height = `${Math.min(els.commentInput.scrollHeight, 80)}px`;
  }

  function updateStickerPreview() {
    if (pendingSticker && STICKERS[pendingSticker]) {
      const sticker = STICKERS[pendingSticker];
      els.stickerPreviewImg.src = sticker.src;
      els.stickerPreviewName.textContent = sticker.name;
      els.stickerPreview.hidden = false;
    } else {
      els.stickerPreview.hidden = true;
      els.stickerPreviewImg.removeAttribute('src');
      els.stickerPreviewName.textContent = '';
    }
  }

  function updateComposerState() {
    const len = els.commentInput.value.length;
    const hasContent = els.commentInput.value.trim().length > 0 || !!pendingSticker;
    els.charCount.textContent = `${len}/${MAX_LEN}`;
    els.charCount.classList.toggle('is-near', len >= MAX_LEN - 10);
    els.sendBtn.classList.toggle('is-disabled', !hasContent);
    els.sendBtn.setAttribute('aria-disabled', String(!hasContent));
  }

  function closeEmojiPanel() {
    if (!els.emojiPanel.hidden) {
      els.emojiPanel.hidden = true;
      els.emojiTrigger.setAttribute('aria-expanded', 'false');
    }
  }

  function closeStickerPanel() {
    if (!els.stickerPanel.hidden) {
      els.stickerPanel.hidden = true;
      els.stickerTrigger.setAttribute('aria-expanded', 'false');
    }
  }

  function closeFloatingPanels() {
    closeEmojiPanel();
    closeStickerPanel();
  }

  function clearComposer() {
    els.commentInput.value = '';
    pendingSticker = null;
    updateStickerPreview();
    buildStickerPanel();
    closeFloatingPanels();
    autoResizeInput();
    updateComposerState();
  }

  function resetReplyTarget() {
    replyTarget = null;
    els.replyBanner.hidden = true;
    els.replyTargetName.textContent = '';
    els.commentInput.placeholder = defaultPlaceholder();
    els.sendLabel.textContent = '发送';
    els.sendBtn.setAttribute('aria-label', '发送评论');
  }

  function setReplyTarget(btn) {
    const target = findTarget(btn.dataset.parent, btn.dataset.id);
    if (!target) {
      showToast('这条评论已经不存在了');
      return;
    }
    closeFloatingPanels();
    replyTarget = {
      parentId: btn.dataset.parent,
      targetId: btn.dataset.id,
      targetName: target.author.name,
    };
    els.replyBanner.hidden = false;
    els.replyTargetName.textContent = `@${target.author.name}`;
    els.commentInput.placeholder = `回复 @${target.author.name}…`;
    els.sendLabel.textContent = '回复';
    els.sendBtn.setAttribute('aria-label', `回复 ${target.author.name}`);
    els.commentInput.focus();
  }

  function shakeEditor() {
    els.editorWrap.classList.remove('is-shaking');
    void els.editorWrap.offsetWidth;
    els.editorWrap.classList.add('is-shaking');
  }

  function submitComment() {
    const text = els.commentInput.value.trim();
    const stickerKey = pendingSticker && STICKERS[pendingSticker] ? pendingSticker : '';
    if (!text && !stickerKey) {
      shakeEditor();
      els.commentInput.focus();
      showToast('写点什么，或者选张贴纸再发送吧');
      return;
    }

    const isReply = !!replyTarget;
    const base = {
      authorKey: 'me',
      content: text,
      createdAt: Date.now(),
      location: '上海',
      likes: 0,
      liked: false,
      reactions: [],
    };
    if (stickerKey) base.sticker = stickerKey;

    if (isReply) {
      const target = replyTarget;
      const parent = state.comments.find((c) => c.id === target.parentId);
      if (!parent) {
        resetReplyTarget();
        showToast('原评论已被删除，无法回复');
        return;
      }
      const newReply = { id: uid('r'), ...base };
      if (target.targetId !== target.parentId) newReply.replyTo = target.targetName;
      parent.replies.push(newReply);
      if (query) {
        query = '';
        els.searchInput.value = '';
      }
      expandedIds.add(parent.id);
      reactionPicker = null;
      highlightId = newReply.id;
      resetReplyTarget();
      saveState();
      render();
      clearComposer();
      showToast('回复已发布');
      return;
    }

    const newComment = { id: uid('c'), ...base, replies: [] };
    state.comments.unshift(newComment);
    if (query) {
      query = '';
      els.searchInput.value = '';
    }
    if (sortMode !== 'new') {
      sortMode = 'new';
      syncSortTabs();
    }
    reactionPicker = null;
    highlightId = newComment.id;
    saveState();
    render();
    clearComposer();
    els.commentScroll.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    showToast('评论已发布');
  }

  /* ---------- 表情快捷回应 ---------- */
  function toggleReaction(parentId, id, emoji) {
    const target = findTarget(parentId, id);
    if (!target) return;
    const item = target.item;
    if (!Array.isArray(item.reactions)) item.reactions = [];
    const existing = item.reactions.find((r) => r && r.emoji === emoji);
    if (!existing) {
      item.reactions.push({ emoji, count: 1, mine: true });
    } else if (existing.mine) {
      existing.mine = false;
      existing.count = Math.max(0, (Number(existing.count) || 0) - 1);
      if (existing.count === 0) {
        item.reactions = item.reactions.filter((r) => r !== existing);
      }
    } else {
      existing.mine = true;
      existing.count = (Number(existing.count) || 0) + 1;
    }
    reactionPicker = null;
    saveState();
    render();
  }

  function toggleReactionPicker(parentId, id) {
    if (reactionPicker && reactionPicker.parentId === parentId && reactionPicker.id === id) {
      reactionPicker = null;
    } else {
      reactionPicker = { parentId, id };
    }
    render();
  }

  /* ---------- 贴纸选择 ---------- */
  function buildStickerPanel() {
    els.stickerPanel.innerHTML = STICKER_ORDER.map((key) => {
      const sticker = STICKERS[key];
      const selected = pendingSticker === key;
      return `<button class="sticker-option${selected ? ' is-selected' : ''}" type="button" data-sticker="${key}" aria-pressed="${selected}" aria-label="选择贴纸 ${esc(sticker.name)}">
        <img src="${sticker.src}" alt="">
        <span>${esc(sticker.name)}</span>
      </button>`;
    }).join('');
  }

  function toggleStickerPanel(forceOpen) {
    const shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : els.stickerPanel.hidden;
    if (shouldOpen) {
      closeEmojiPanel();
      buildStickerPanel();
    }
    els.stickerPanel.hidden = !shouldOpen;
    els.stickerTrigger.setAttribute('aria-expanded', String(shouldOpen));
  }

  function selectSticker(key) {
    if (!STICKERS[key]) return;
    pendingSticker = pendingSticker === key ? null : key;
    updateStickerPreview();
    buildStickerPanel();
    updateComposerState();
    closeStickerPanel();
    els.commentInput.focus();
  }

  function removePendingSticker() {
    pendingSticker = null;
    updateStickerPreview();
    buildStickerPanel();
    updateComposerState();
    els.commentInput.focus();
  }

  /* ---------- 表情面板 ---------- */
  function buildEmojiPanel() {
    els.emojiPanel.innerHTML = EMOJIS
      .map((emoji) => `<button class="emoji-btn" type="button" data-emoji="${emoji}" aria-label="插入表情 ${emoji}">${emoji}</button>`)
      .join('');
  }

  function toggleEmojiPanel(forceOpen) {
    const shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : els.emojiPanel.hidden;
    if (shouldOpen) closeStickerPanel();
    els.emojiPanel.hidden = !shouldOpen;
    els.emojiTrigger.setAttribute('aria-expanded', String(shouldOpen));
  }

  function insertEmoji(emoji) {
    const input = els.commentInput;
    const start = typeof input.selectionStart === 'number' ? input.selectionStart : input.value.length;
    const end = typeof input.selectionEnd === 'number' ? input.selectionEnd : input.value.length;
    const value = input.value;
    const next = value.slice(0, start) + emoji + value.slice(end);
    if (next.length > MAX_LEN) {
      showToast(`最多输入 ${MAX_LEN} 个字符`);
      return;
    }
    input.value = next;
    const caret = start + emoji.length;
    input.focus();
    input.setSelectionRange(caret, caret);
    autoResizeInput();
    updateComposerState();
  }

  /* ---------- 点赞 ---------- */
  function spawnHeartParticles(btn) {
    if (prefersReducedMotion()) return;
    for (let i = 0; i < 6; i += 1) {
      const particle = document.createElement('span');
      particle.className = 'heart-particle';
      particle.textContent = '♥';
      particle.setAttribute('aria-hidden', 'true');
      const angle = (-Math.PI / 2) + (Math.random() - 0.5) * 1.7;
      const distance = 24 + Math.random() * 26;
      particle.style.setProperty('--tx', `${(Math.cos(angle) * distance).toFixed(1)}px`);
      particle.style.setProperty('--ty', `${(Math.sin(angle) * distance - 8).toFixed(1)}px`);
      particle.style.setProperty('--rot', `${((Math.random() - 0.5) * 70).toFixed(0)}deg`);
      particle.style.setProperty('--size', `${(8 + Math.random() * 7).toFixed(1)}px`);
      particle.style.setProperty('--delay', `${(Math.random() * 0.08).toFixed(2)}s`);
      particle.style.right = `${(4 + Math.random() * 12).toFixed(0)}px`;
      btn.appendChild(particle);
      window.setTimeout(() => particle.remove(), 1050);
    }
  }

  function toggleLike(btn) {
    const target = findTarget(btn.dataset.parent, btn.dataset.id);
    if (!target) return;
    const item = target.item;
    const liked = !item.liked;
    const likes = Math.max(0, (Number(item.likes) || 0) + (liked ? 1 : -1));
    item.liked = liked;
    item.likes = likes;
    saveState();

    btn.classList.toggle('is-liked', liked);
    btn.setAttribute('aria-pressed', String(liked));
    btn.setAttribute('aria-label', `${liked ? '取消点赞' : '点赞'}，当前 ${likes} 个赞`);

    const countEl = btn.querySelector('.like-count');
    if (countEl) {
      countEl.textContent = formatCount(likes);
      countEl.classList.remove('bump');
      void countEl.offsetWidth;
      if (liked) countEl.classList.add('bump');
    }

    if (liked) {
      btn.classList.remove('just-liked');
      void btn.offsetWidth;
      btn.classList.add('just-liked');
      spawnHeartParticles(btn);
    } else {
      btn.classList.remove('just-liked');
    }
  }

  /* ---------- 视频播放与双击点赞 ---------- */
  function updateVideoPlayState() {
    const video = els.campusVideo;
    if (!video) return;
    const paused = !!video.paused;
    els.phone.classList.toggle('is-paused', paused);
    els.videoPlayBtn.setAttribute('aria-label', paused ? '播放视频' : '暂停视频');
  }

  function playVideo() {
    const video = els.campusVideo;
    if (!video) return;
    const promise = video.play();
    if (promise && typeof promise.catch === 'function') {
      promise.catch(() => { updateVideoPlayState(); });
    }
  }

  function pauseVideo() {
    if (els.campusVideo) els.campusVideo.pause();
  }

  function toggleVideoPlay() {
    if (!els.campusVideo) return;
    if (els.campusVideo.paused) playVideo();
    else pauseVideo();
  }

  function updateProgress() {
    const video = els.campusVideo;
    if (!video) return;
    const duration = video.duration;
    let pct = 0;
    if (duration && isFinite(duration) && duration > 0) {
      pct = Math.min(100, Math.max(0, (video.currentTime / duration) * 100));
    }
    els.videoProgress.style.width = `${pct.toFixed(2)}%`;
  }

  function pulseVideoHeart() {
    els.videoLikeBtn.classList.remove('just-liked');
    void els.videoLikeBtn.offsetWidth;
    els.videoLikeBtn.classList.add('just-liked');
  }

  function setVideoLiked(liked) {
    videoLiked = !!liked;
    const count = VIDEO_LIKE_BASE + (videoLiked ? 1 : 0);
    els.videoLikeBtn.classList.toggle('is-liked', videoLiked);
    els.videoLikeBtn.setAttribute('aria-pressed', String(videoLiked));
    els.videoLikeBtn.setAttribute('aria-label', `${videoLiked ? '取消点赞视频' : '点赞视频'}，当前 ${count} 个赞`);
    els.videoLikeCount.textContent = formatCount(count);
    if (videoLiked) pulseVideoHeart();
    else els.videoLikeBtn.classList.remove('just-liked');
  }

  function spawnBurstHearts(clientX, clientY) {
    if (prefersReducedMotion()) return;
    const rect = els.heartLayer.getBoundingClientRect();
    let x = clientX - rect.left;
    let y = clientY - rect.top;
    if (!Number.isFinite(x) || !Number.isFinite(y) || x <= 0 || y <= 0 || x > rect.width || y > rect.height) {
      x = rect.width * 0.5;
      y = rect.height * 0.26;
    }
    for (let i = 0; i < 10; i += 1) {
      const heart = document.createElement('span');
      heart.className = 'burst-heart';
      heart.textContent = '♥';
      heart.setAttribute('aria-hidden', 'true');
      heart.style.left = `${x + (Math.random() - 0.5) * 34}px`;
      heart.style.top = `${y + (Math.random() - 0.5) * 24}px`;
      heart.style.setProperty('--fs', `${(16 + Math.random() * 20).toFixed(0)}px`);
      heart.style.setProperty('--bx', `${((Math.random() - 0.5) * 130).toFixed(0)}px`);
      heart.style.setProperty('--by', `${(-36 - Math.random() * 96).toFixed(0)}px`);
      heart.style.setProperty('--br', `${((Math.random() - 0.5) * 70).toFixed(0)}deg`);
      heart.style.setProperty('--bs', `${(0.75 + Math.random() * 0.85).toFixed(2)}`);
      heart.style.setProperty('--delay', `${(Math.random() * 0.08).toFixed(2)}s`);
      els.heartLayer.appendChild(heart);
      window.setTimeout(() => heart.remove(), 1150);
    }
  }

  function triggerDoubleLike(clientX, clientY) {
    if (!videoLiked) {
      setVideoLiked(true);
    } else {
      pulseVideoHeart();
    }
    spawnBurstHearts(clientX, clientY);
  }

  function handleVideoClick(e) {
    if (els.phone.classList.contains('video-error')) return;
    const now = performance.now();
    if (now - lastVideoTap < 300) {
      window.clearTimeout(videoClickTimer);
      videoClickTimer = null;
      lastVideoTap = 0;
      triggerDoubleLike(e.clientX, e.clientY);
      return;
    }
    lastVideoTap = now;
    const x = e.clientX;
    const y = e.clientY;
    window.clearTimeout(videoClickTimer);
    videoClickTimer = window.setTimeout(() => {
      videoClickTimer = null;
      lastVideoTap = 0;
      toggleVideoPlay();
    }, 250);
  }

  function setMuted(muted) {
    if (els.campusVideo) els.campusVideo.muted = !!muted;
    els.muteBtn.classList.toggle('is-unmuted', !muted);
    els.muteBtn.setAttribute('aria-label', muted ? '打开声音' : '静音');
    els.muteBtn.title = muted ? '打开声音' : '静音';
  }

  function setSheetCollapsed(value) {
    sheetCollapsed = !!value;
    els.phone.classList.toggle('is-sheet-collapsed', sheetCollapsed);
    els.sheetToggle.setAttribute('aria-expanded', String(!sheetCollapsed));
    const label = sheetCollapsed ? '展开评论面板' : '收起评论面板';
    els.sheetToggle.setAttribute('aria-label', label);
    els.sheetToggle.title = label;
  }

  function initVideo() {
    const video = els.campusVideo;
    if (!video) return;
    video.muted = true;
    ['play', 'playing'].forEach((ev) => video.addEventListener(ev, updateVideoPlayState));
    ['pause', 'ended'].forEach((ev) => video.addEventListener(ev, updateVideoPlayState));
    video.addEventListener('timeupdate', updateProgress);
    video.addEventListener('loadedmetadata', updateProgress);
    video.addEventListener('error', () => {
      els.phone.classList.add('video-error');
      els.phone.classList.add('is-paused');
    });
    video.addEventListener('click', handleVideoClick);
    els.videoPlayBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      playVideo();
    });
    updateVideoPlayState();
    const promise = video.play();
    if (promise && typeof promise.catch === 'function') {
      promise.catch(() => updateVideoPlayState());
    }
  }

  /* ---------- 删除与撤销 ---------- */
  function openDeleteModal(btn) {
    const target = findTarget(btn.dataset.parent, btn.dataset.id);
    if (!target) {
      showToast('这条评论已经不存在了');
      return;
    }
    const replyCount = target.isReply ? 0 : target.comment.replies.length;
    pendingDelete = {
      parentId: btn.dataset.parent,
      id: btn.dataset.id,
      isReply: target.isReply,
    };

    els.modalTitle.textContent = target.isReply ? '删除这条回复？' : '删除这条评论？';
    if (replyCount > 0) {
      els.modalDesc.textContent = `这条评论下的 ${replyCount} 条回复也会一并删除，删除后无法恢复。`;
    } else {
      els.modalDesc.textContent = target.isReply
        ? '删除后无法恢复，确定要删除这条回复吗？'
        : '删除后无法恢复，确定要删除这条评论吗？';
    }

    lastFocused = document.activeElement;
    window.clearTimeout(modalCloseTimer);
    els.deleteModal.hidden = false;
    requestAnimationFrame(() => els.deleteModal.classList.add('is-open'));
    els.modalCancel.focus();
  }

  function closeDeleteModal() {
    if (els.deleteModal.hidden) return;
    els.deleteModal.classList.remove('is-open');
    pendingDelete = null;
    window.clearTimeout(modalCloseTimer);
    modalCloseTimer = window.setTimeout(() => {
      els.deleteModal.hidden = true;
      if (lastFocused && document.contains(lastFocused) && typeof lastFocused.focus === 'function') {
        try {
          lastFocused.focus({ preventScroll: true });
        } catch (err) {
          lastFocused.focus();
        }
      }
      lastFocused = null;
    }, 200);
  }

  function performDelete(pending) {
    const target = findTarget(pending.parentId, pending.id);
    if (!target) {
      showToast('这条评论已经不存在了');
      return;
    }

    let snapshot;
    if (target.isReply) {
      const index = target.comment.replies.findIndex((r) => r.id === pending.id);
      if (index < 0) return;
      const [removed] = target.comment.replies.splice(index, 1);
      snapshot = { type: 'reply', parentId: target.comment.id, index, item: removed };
    } else {
      const index = state.comments.findIndex((c) => c.id === pending.id);
      if (index < 0) return;
      const [removed] = state.comments.splice(index, 1);
      expandedIds.delete(removed.id);
      snapshot = { type: 'comment', index, item: removed };
    }

    if (replyTarget && replyTarget.parentId === pending.parentId) {
      resetReplyTarget();
    }
    if (reactionPicker && reactionPicker.parentId === pending.parentId) {
      reactionPicker = null;
    }

    lastDeleted = snapshot;
    saveState();
    render();
    showToast(snapshot.type === 'reply' ? '回复已删除' : '评论已删除', {
      actionLabel: '撤销',
      onAction: undoDelete,
      duration: 5200,
    });
  }

  function undoDelete() {
    const snapshot = lastDeleted;
    lastDeleted = null;
    if (!snapshot) return;

    if (snapshot.type === 'reply') {
      const parent = state.comments.find((c) => c.id === snapshot.parentId);
      if (!parent) {
        showToast('原评论已不存在，无法恢复');
        return;
      }
      const index = Math.min(snapshot.index, parent.replies.length);
      parent.replies.splice(index, 0, snapshot.item);
      expandedIds.add(parent.id);
      highlightId = snapshot.item.id;
    } else {
      const index = Math.min(snapshot.index, state.comments.length);
      state.comments.splice(index, 0, snapshot.item);
      highlightId = snapshot.item.id;
    }

    if (query) {
      query = '';
      els.searchInput.value = '';
    }
    saveState();
    render();
    showToast('已恢复');
  }

  /* ---------- 提示条 ---------- */
  function hideToast(toast) {
    if (!toast || !toast.isConnected) return;
    toast.classList.remove('is-visible');
    window.setTimeout(() => {
      if (toast.isConnected) toast.remove();
    }, 240);
  }

  function showToast(message, options) {
    const opts = options || {};
    const actionLabel = opts.actionLabel;
    const onAction = opts.onAction;
    const duration = typeof opts.duration === 'number' ? opts.duration : (actionLabel ? 5200 : 2600);

    window.clearTimeout(toastTimer);
    els.toastRegion.innerHTML = '';

    const toast = document.createElement('div');
    toast.className = `toast${actionLabel ? ' has-action' : ''}`;
    toast.setAttribute('role', 'status');
    toast.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-spark"></use></svg><span class="toast-text"></span>';
    toast.querySelector('.toast-text').textContent = message;

    if (actionLabel) {
      const actionBtn = document.createElement('button');
      actionBtn.type = 'button';
      actionBtn.className = 'toast-action';
      actionBtn.textContent = actionLabel;
      actionBtn.addEventListener('click', () => {
        window.clearTimeout(toastTimer);
        if (toast.isConnected) toast.remove();
        if (typeof onAction === 'function') onAction();
      });
      toast.appendChild(actionBtn);
    }

    els.toastRegion.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('is-visible'));
    toastTimer = window.setTimeout(() => hideToast(toast), duration);
  }

  /* ---------- 搜索 / 排序 / 展开 / 抽屉 ---------- */
  function focusSearch() {
    closeFloatingPanels();
    if (sheetCollapsed) setSheetCollapsed(false);
    els.searchInput.focus();
    els.searchInput.select();
  }

  function focusComposer() {
    closeFloatingPanels();
    if (sheetCollapsed) setSheetCollapsed(false);
    els.commentInput.focus({ preventScroll: true });
  }

  function clearSearch() {
    query = '';
    els.searchInput.value = '';
    els.commentScroll.scrollTop = 0;
    render();
  }

  function setSort(mode) {
    if (mode !== 'hot' && mode !== 'new') return;
    if (sortMode === mode) return;
    sortMode = mode;
    syncSortTabs();
    els.commentScroll.scrollTop = 0;
    render();
  }

  function toggleReplies(id) {
    if (expandedIds.has(id)) expandedIds.delete(id);
    else expandedIds.add(id);
    render();
  }

  /* ---------- 事件绑定 ---------- */
  function bindEvents() {
    // 评论列表：事件委托
    els.commentList.addEventListener('click', (e) => {
      const trigger = e.target.closest('[data-action]');
      if (!trigger || !els.commentList.contains(trigger)) return;
      const action = trigger.dataset.action;
      if (action === 'like') {
        toggleLike(trigger);
      } else if (action === 'reply') {
        setReplyTarget(trigger);
      } else if (action === 'delete') {
        openDeleteModal(trigger);
      } else if (action === 'react') {
        toggleReaction(trigger.dataset.parent, trigger.dataset.id, trigger.dataset.emoji);
      } else if (action === 'open-reactions') {
        toggleReactionPicker(trigger.dataset.parent, trigger.dataset.id);
      } else if (action === 'toggle-replies') {
        toggleReplies(trigger.dataset.id);
      } else if (action === 'clear-search') {
        clearSearch();
        focusSearch();
      } else if (action === 'focus-composer') {
        focusComposer();
      }
    });

    // 搜索
    els.searchInput.addEventListener('input', (e) => {
      query = e.target.value;
      els.commentScroll.scrollTop = 0;
      render();
    });

    els.searchClear.addEventListener('click', () => {
      clearSearch();
      els.searchInput.focus();
    });

    // 排序
    els.sortWrap.addEventListener('click', (e) => {
      const tab = e.target.closest('.sort-tab');
      if (tab) setSort(tab.dataset.sort);
    });

    // 显示所有评论 / 收起回复
    els.showAllBtn.addEventListener('click', () => {
      if (query) {
        query = '';
        els.searchInput.value = '';
        expandAll = true;
        els.commentScroll.scrollTop = 0;
        render();
        return;
      }
      if (expandAll) {
        expandAll = false;
        expandedIds.clear();
      } else {
        expandAll = true;
      }
      render();
    });

    // 输入框
    els.commentInput.addEventListener('input', () => {
      autoResizeInput();
      updateComposerState();
    });

    els.commentInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
        e.preventDefault();
        submitComment();
      }
    });

    els.sendBtn.addEventListener('click', submitComment);

    // 取消回复
    els.cancelReplyBtn.addEventListener('click', () => {
      resetReplyTarget();
      els.commentInput.focus();
    });

    // 表情与贴纸面板
    els.emojiTrigger.addEventListener('click', () => toggleEmojiPanel());
    els.emojiPanel.addEventListener('click', (e) => {
      const btn = e.target.closest('.emoji-btn');
      if (btn) insertEmoji(btn.dataset.emoji);
    });

    els.stickerTrigger.addEventListener('click', () => toggleStickerPanel());
    els.stickerPanel.addEventListener('click', (e) => {
      const btn = e.target.closest('.sticker-option');
      if (btn) selectSticker(btn.dataset.sticker);
    });
    els.removeStickerBtn.addEventListener('click', removePendingSticker);

    document.addEventListener('click', (e) => {
      const inEmoji = e.target.closest('#emojiPanel') || e.target.closest('#emojiTrigger');
      const inSticker = e.target.closest('#stickerPanel') || e.target.closest('#stickerTrigger');
      if (!inEmoji) closeEmojiPanel();
      if (!inSticker) closeStickerPanel();
    });

    // 删除确认弹窗
    els.modalCancel.addEventListener('click', closeDeleteModal);
    els.modalConfirm.addEventListener('click', () => {
      const pending = pendingDelete;
      closeDeleteModal();
      if (pending) performDelete(pending);
    });
    els.deleteModal.addEventListener('click', (e) => {
      if (e.target === els.deleteModal) closeDeleteModal();
    });

    // 评论抽屉收起 / 展开
    els.sheetToggle.addEventListener('click', () => setSheetCollapsed(!sheetCollapsed));

    // 视频区交互
    els.followBtn.addEventListener('click', () => {
      following = !following;
      els.followBtn.classList.toggle('is-following', following);
      els.followBtn.setAttribute('aria-pressed', String(following));
      els.followBtn.setAttribute('aria-label', following ? '取消关注作者' : '关注作者');
      els.followBtn.title = following ? '已关注，点击取消' : '关注作者';
      showToast(following ? '已关注 @小满同学' : '已取消关注');
    });

    els.videoLikeBtn.addEventListener('click', () => {
      const next = !videoLiked;
      setVideoLiked(next);
      if (next) spawnHeartParticles(els.videoLikeBtn);
    });

    els.videoFavBtn.addEventListener('click', () => {
      videoFav = !videoFav;
      videoFavCount += videoFav ? 1 : -1;
      els.videoFavBtn.classList.toggle('is-faved', videoFav);
      els.videoFavBtn.setAttribute('aria-pressed', String(videoFav));
      els.videoFavBtn.setAttribute('aria-label', videoFav ? '取消收藏视频' : '收藏视频');
      els.videoFavCount.textContent = formatCount(videoFavCount);
      showToast(videoFav ? '已收藏视频' : '已取消收藏');
    });

    els.videoShareBtn.addEventListener('click', async () => {
      const shareText = '放学后的操场，晚霞把教学楼染成了粉色。— 小满同学';
      let copied = false;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(shareText);
          copied = true;
        }
      } catch (err) {
        copied = false;
      }
      showToast(copied ? '分享文案已复制到剪贴板' : '分享文案：晚霞把教学楼染成了粉色。');
    });

    els.railCommentBtn.addEventListener('click', focusComposer);
    els.videoSearchBtn.addEventListener('click', focusSearch);

    els.muteBtn.addEventListener('click', () => {
      const nextMuted = !els.campusVideo.muted;
      setMuted(nextMuted);
      showToast(nextMuted ? '已静音' : '已打开声音');
    });

    // 品牌标识占位链接
    const brand = document.querySelector('.brand');
    if (brand) brand.addEventListener('click', (e) => e.preventDefault());

    // 窗口尺寸变化时，同步小屏下的输入框占位文案
    window.addEventListener('resize', () => {
      if (!replyTarget) els.commentInput.placeholder = defaultPlaceholder();
    });

    // 全局快捷键：/ 聚焦搜索，Esc 关闭浮层
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!els.deleteModal.hidden) {
          closeDeleteModal();
          return;
        }
        if (!els.emojiPanel.hidden || !els.stickerPanel.hidden) {
          closeFloatingPanels();
          return;
        }
        if (document.activeElement === els.searchInput) {
          e.preventDefault();
          if (query) clearSearch();
          else els.searchInput.blur();
        }
        return;
      }

      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const target = e.target;
        const tag = target && target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || (target && target.isContentEditable)) return;
        if (!els.deleteModal.hidden) return;
        e.preventDefault();
        focusSearch();
      }
    });
  }

  /* ---------- 启动 ---------- */
  function init() {
    cacheElements();
    buildEmojiPanel();
    buildStickerPanel();
    els.composerAvatar.src = AVATARS.me;
    els.railAvatar.src = AVATARS.host;
    resetReplyTarget();
    updateStickerPreview();
    bindEvents();
    syncSortTabs();
    updateComposerState();
    autoResizeInput();
    initVideo();
    setMuted(true);
    setSheetCollapsed(false);
    saveState();
    render();
  }

  init();
})();
