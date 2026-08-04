// Sistem tarafından korunan ve kullanımı yasaklanan kullanıcı adları
export const RESERVED_USERNAMES = [
  // Sistem & Popcron yetkilileri
  'admin', 'administrator', 'popcron', 'popcron_official', 'popcron_app',
  'support', 'destek', 'help', 'yardim', 'info', 'bilgi',
  'mod', 'moderator', 'moderator_tr', 'sys', 'system', 'root',
  'null', 'undefined', 'api', 'dev', 'developer', 'official',
  'bot', 'security', 'guvenlik', 'staff', 'team', 'ekip',
  'terms', 'privacy', 'sozlesme', 'gizlilik', 'helpdesk',
  'contact', 'iletisim', 'feedback', 'geribildirim',

  // Genel Argo & Hakaret (TR & EN Standart)
  'fuck', 'shit', 'bitch', 'asshole', 'bastard', 'crap',
  'sik', 'sikerim', 'amk', 'aq', 'orospu', 'pic', 'göt', 'got', 'yarrak', 'amcik',
  'kahpe', 'puşt', 'pust', 'yarram', 'ibne', 'dalrak', 'yarrok',

  // Dini ve Kutsal Değerler & Hassas Terimler (İstismar ve provokasyonu önlemek için)
  'allah', 'tanri', 'god', 'peygamber', 'muhammed', 'isa', 'musa', 'din', 'islam',
  'hristiyan', 'yahudi', 'kuran', 'incil', 'zebur', 'tevrat', 'cami', 'kilise',
  'havra', 'seytan', 'satan', 'deccal', 'melek', 'ateist', 'deist', 'muptezel'
];

/**
 * Kullanıcı adının sistemce izin verilip verilmediğini kontrol eder.
 * @param {string} username 
 * @returns {{ allowed: boolean, reason?: string }}
 */
export function validateUsernameAllowed(username) {
  if (!username) {
    return { allowed: false, reason: 'Kullanıcı adı boş olamaz.' };
  }

  const cleaned = username.toLowerCase().trim();

  if (cleaned.length < 3) {
    return { allowed: false, reason: 'Kullanıcı adı en az 3 karakter olmalıdır.' };
  }

  if (cleaned.length > 20) {
    return { allowed: false, reason: 'Kullanıcı adı en fazla 20 karakter olabilir.' };
  }

  if (!/^[a-z0-9_]+$/.test(cleaned)) {
    return { allowed: false, reason: 'Kullanıcı adı sadece küçük İngilizce harfler, rakamlar ve alt tire (_) içerebilir.' };
  }

  // Tam eşleşme veya parça kontrolü (Örn: admin_123 veya popcron_destek)
  const isReserved = RESERVED_USERNAMES.some(reserved => {
    return cleaned === reserved || cleaned.startsWith(reserved + '_') || cleaned.endsWith('_' + reserved);
  });

  if (isReserved) {
    return { allowed: false, reason: 'Bu kullanıcı adı korumalıdır veya kullanımına izin verilmemektedir.' };
  }

  return { allowed: true };
}
