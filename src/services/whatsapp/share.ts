/**
 * WhatsApp Share Utility
 *
 * Builds WhatsApp deep links for the "Claim Reward from Parent" feature.
 * Uses the wa.me URL scheme which works on both mobile and desktop.
 */

export interface WhatsAppShareOptions {
  /** The pre-written message to send */
  message: string;
  /** Optional: phone number to pre-fill (with country code, no +) */
  phoneNumber?: string;
}

/**
 * Opens WhatsApp with a pre-filled message.
 * On mobile, opens the WhatsApp app directly.
 * On desktop, opens WhatsApp Web.
 */
export function openWhatsAppShare({ message, phoneNumber }: WhatsAppShareOptions): void {
  const encodedMessage = encodeURIComponent(message);

  const url = phoneNumber
    ? `https://wa.me/${phoneNumber}?text=${encodedMessage}`
    : `https://wa.me/?text=${encodedMessage}`;

  window.open(url, '_blank', 'noopener,noreferrer');
}

/**
 * Builds a celebration message for sharing an achievement.
 */
export function buildAchievementMessage(params: {
  achievementName: string;
  score?: number;
  language: 'he' | 'en';
}): string {
  const { achievementName, score, language } = params;

  if (language === 'he') {
    const scoreText = score !== undefined ? ` עם ציון ${score}%!` : '!';
    return (
      `🎉🏆 סיימתי את "${achievementName}"${scoreText}\n\n` +
      `למדתי אנגלית באפליקציית EnglishApp והצלחתי!\n` +
      `איפה הפרס שלי? 🎁😄`
    );
  }

  const scoreText = score !== undefined ? ` with a score of ${score}%!` : '!';
  return (
    `🎉🏆 I just completed "${achievementName}"${scoreText}\n\n` +
    `I've been learning English on EnglishApp and I nailed it!\n` +
    `Where's my reward? 🎁😄`
  );
}
