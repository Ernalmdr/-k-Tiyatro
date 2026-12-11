// Shared theatrical asset URLs from Stitch Stage Presence & Heritage designs
export const STAGE_ASSETS = {
  maskLogo:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuADngWjuBbmCK-U05mgueNvzzyUiCLrKtWNChFgP7h3rZxHo6sfwIK0i3gULxsqMpzrm0YPP_cGuidQ30Keh9gJA0ThcgYFhCqisyNIW4gegVYpfGSZf5oYWkTAHdkxrcjLjlRy8DH3W2ZcgyjTP040r9LxtHdWXBRpiqb5yCOz8Ca4POaHYUhmchGk-WVfSIerKF-jkJdWI3eIl7yCm6Q06__Mj7XCjPm0k8ZlXUpcONGo5ARFD6JU',
  velvetCurtainHero:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuAay555v3dhbGSpN9Wd81mXxpRw5U4wCBdxqQ0ZJkfJYdDj69IHI-2xC0nCK3LKHsJ8lPzQGi01QLKiOxJB4m5jGonudXTt81AdKfsh8lPEXLPvZbGJaEEJTOwcNP_FJIcjwwEmlRFi2Bdh2t32gT0yCNckwXjXdnmK2TxPj0CszR1NX-haS2xQ_uSN4DQpHf_LSEMHl4b3W2pQUsNlehQ64qx8NPEe1o75AUJ4c1NuhxIz3DFWzfCF',
  auditoriumBackdrop:
    'https://lh3.googleusercontent.com/aida-public/AB6AXuCCCNnWVKKYgLpKrhjkPd5m2l2Q6_Es4JBwoUAgiuNRxSeg1Al5u5EBdd-hXKvFFs-LMrc7BkbV-JcK0FQS0BY0gfat0HQFQhEB8U3Ddme_Zg1DyCOdEGqiyYy3CthoJUmcLVPjgU5r_67tSsArj_u2HfQS83ynxGZvF2kTCNBRBKW0TGixAVy8X46HTYEicyV93yghKbAbY5DlLo-bNdCB5PVe5pdW-nD5vfX6IUQZKSjgfwFS8Ab8',
};

const TR_MONTHS_SHORT = [
  'OCAK',
  'ŞUBAT',
  'MART',
  'NİSAN',
  'MAYIS',
  'HAZİRAN',
  'TEMMUZ',
  'AĞUSTOS',
  'EYLÜL',
  'EKİM',
  'KASIM',
  'ARALIK',
];

export function formatDayNumber(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '20';
  return String(d.getDate()).padStart(2, '0');
}

export function formatMonthUpper(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'MAYIS';
  return TR_MONTHS_SHORT[d.getMonth()] || 'MAYIS';
}

export function formatTimeRange(startIso: string, endIso: string): string {
  const s = new Date(startIso);
  const e = new Date(endIso);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return '18:30 - 21:00';
  const fmt = (d: Date) =>
    `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return `${fmt(s)} - ${fmt(e)}`;
}

export function formatRelativeTimeTr(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Az önce';
  const diffSec = Math.max(0, Math.floor((Date.now() - d.getTime()) / 1000));
  if (diffSec < 60) return 'Az önce';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} dk önce`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} saat önce`;
  const diffDay = Math.floor(diffHour / 24);
  return `${diffDay} gün önce`;
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}
