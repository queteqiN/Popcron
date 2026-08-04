// Bilinen geçici / tek kullanımlık e-posta alan adları (Disposable Email Domains)
export const DISPOSABLE_EMAIL_DOMAINS = new Set([
  '10minutemail.com', '10minutemail.net', 'tempmail.com', 'temp-mail.org',
  'guerrillamail.com', 'guerrillamail.net', 'yopmail.com', 'yopmail.fr',
  'mailinator.com', 'dispostable.com', 'trashmail.com', 'trashmail.net',
  'sharklasers.com', 'getairmail.com', 'throwawaymail.com', 'fakeinbox.com',
  'tempail.com', 'maildrop.cc', 'getnada.com', 'mohmal.com', 'crazymailing.com',
  'tmail.ws', 'byom.de', 'dayrep.com', 'teleworm.us', 'armyspy.com',
  'einrot.com', 'fleckens.hu', 'gustr.com', 'jourrapide.com', 'rhyta.com',
  'superrito.com', 'i4free.com', 'inboxalias.com', 'mytemp.email'
]);

/**
 * E-posta adresinin geçerliliğini ve geçici sağlayıcı olup olmadığını kontrol eder.
 * @param {string} email 
 * @returns {{ valid: boolean, reason?: string }}
 */
export function validateEmail(email) {
  if (!email || typeof email !== 'string') {
    return { valid: false, reason: 'E-posta adresi boş olamaz.' };
  }

  const cleaned = email.toLowerCase().trim();

  // Standart RFC-compliant regex kontrolü
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailRegex.test(cleaned)) {
    return { valid: false, reason: 'Geçerli bir e-posta adresi biçimi girin (örn: isim@domain.com).' };
  }

  const domain = cleaned.split('@')[1];
  if (!domain) {
    return { valid: false, reason: 'Geçersiz e-posta alan adı.' };
  }

  if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) {
    return { valid: false, reason: 'Geçici/tek kullanımlık e-posta adresleri ile kayıt olunamaz. Lütfen gerçek e-posta adresinizi kullanın.' };
  }

  return { valid: true };
}
