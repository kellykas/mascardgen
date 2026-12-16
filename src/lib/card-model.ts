export interface CardDetails {
  name: string;
  id: string;
  sport: string;
  team: string;
  rank: string;
  sex: string;
  dateOfBirth: string;
  technicalLevel: string;
  dateOfIssue: string;
  expiry: string;
  organization: string;
  subtitle: string;
  backTitle: string;
  expiryLabel: string;
  idLabel: string;
  nameLabel: string;
  sexLabel: string;
  dobLabel: string;
  beltLabel: string;
  technicalLabel: string;
  signatureLabel: string;
  issueLabel: string;
  returnText: string;
  authority: string;
  role: string;
  photo: string;
  signature: string;
  holderSignature: string;
  logo: string;
  flag: string;
  watermark: string;
}

const QR_FIELDS: ReadonlyArray<readonly [string, keyof CardDetails]> = [
  ['name', 'name'],
  ['id', 'id'],
  ['sex', 'sex'],
  ['dateOfBirth', 'dateOfBirth'],
  ['belt', 'rank'],
  ['technicalLevel', 'technicalLevel'],
  ['sport', 'sport'],
  ['team', 'team'],
  ['organization', 'organization'],
  ['licenseTitle', 'subtitle'],
  ['dateOfIssue', 'dateOfIssue'],
  ['expiry', 'expiry'],
];

export function cardQrPayload(card: CardDetails): string {
  const payload: Record<string, string> = {};
  for (const [key, field] of QR_FIELDS) {
    const value = card[field];
    if (typeof value !== 'string' || !value.trim()) continue;
    payload[key] = value.trim();
  }
  return JSON.stringify(payload);
}

export function cardFilename(id: string): string {
  return `athlete-card-${id.trim().replace(/[^a-zA-Z0-9_-]/g, '-') || 'untitled'}`;
}

export function formatExpiry(value: string): string {
  if (!value) return 'Not specified';
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime()) ? 'Not specified' : date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatNumericDate(value: string): string {
  if (!value) return '';
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '.');
}
