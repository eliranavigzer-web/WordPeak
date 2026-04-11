/**
 * WhatsApp link generator.
 *
 * Generates a `wa.me` link with a pre-filled message.
 * The template is centralized here so it's easy to edit.
 *
 * NOTE: We don't pre-fill a phone number — the user picks
 * the contact in WhatsApp. To target a specific number,
 * change the URL to `https://wa.me/${phoneNumber}?text=...`
 */

// ─── Message Templates ──────────────────────────────────────────

// Edit these templates to change the WhatsApp message content.
// Available placeholders: {name}, {xp}, {streak}, {achievement}

const TEMPLATES = {
  he: {
    claimReward:
      'היי! 🎉\nאני {{name}} ואני לומד/ת אנגלית ב-EnglishApp!\n' +
      'צברתי {{xp}} נקודות ניסיון ורצף של {{streak}} ימים! 🔥\n' +
      'מגיע לי פרס? 🎁',
    achievementShare:
      'היי! 🏆\nאני {{name}} והשגתי הישג חדש ב-EnglishApp!\n' +
      '{{achievement}}\n' +
      'כבר יש לי {{xp}} נקודות ו-{{streak}} ימים ברצף!',
  },
  en: {
    claimReward:
      'Hey! 🎉\nI\'m {{name}} and I\'m learning English on EnglishApp!\n' +
      'I\'ve earned {{xp}} XP and a {{streak}}-day streak! 🔥\n' +
      'Can I get a reward? 🎁',
    achievementShare:
      'Hey! 🏆\nI\'m {{name}} and I just unlocked a new achievement on EnglishApp!\n' +
      '{{achievement}}\n' +
      'I now have {{xp}} XP and a {{streak}}-day streak!',
  },
} as const;

// ─── Overtake Templates ────────────────────────────────────────

const OVERTAKE_TEMPLATES = {
  he: 'היי {{rivalName}}! 🏃‍♀️💨\nעברתי אותך ב-EnglishApp!\nאני עכשיו במקום {{rank}}! בוא תנסה לתפוס אותי 😎',
  en: 'Hey {{rivalName}}! 🏃‍♀️💨\nI just overtook you on EnglishApp!\nI\'m now in position #{{rank}}! Try to catch me 😎',
} as const;

// ─── Public API ─────────────────────────────────────────────────

interface ClaimRewardParams {
  name: string;
  xp: number;
  streak: number;
  lang: 'he' | 'en';
}

interface ShareAchievementParams extends ClaimRewardParams {
  achievementTitle: string;
}

function fillTemplate(template: string, vars: Record<string, string | number>): string {
  let result = template;
  for (const [key, value] of Object.entries(vars)) {
    result = result.replaceAll(`{{${key}}}`, String(value));
  }
  return result;
}

export function buildClaimRewardLink(params: ClaimRewardParams): string {
  const template = TEMPLATES[params.lang].claimReward;
  const message = fillTemplate(template, {
    name: params.name,
    xp: params.xp,
    streak: params.streak,
  });
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function buildAchievementShareLink(params: ShareAchievementParams): string {
  const template = TEMPLATES[params.lang].achievementShare;
  const message = fillTemplate(template, {
    name: params.name,
    xp: params.xp,
    streak: params.streak,
    achievement: params.achievementTitle,
  });
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

// ─── Overtake ──────────────────────────────────────────────────

interface OvertakeParams {
  rivalName: string;
  rank: number;
  lang: 'he' | 'en';
}

export function buildOvertakeLink(params: OvertakeParams): string {
  const template = OVERTAKE_TEMPLATES[params.lang];
  const message = fillTemplate(template, {
    rivalName: params.rivalName,
    rank: params.rank,
  });
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}
