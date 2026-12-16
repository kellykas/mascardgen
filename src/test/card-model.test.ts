import { describe, it, expect } from 'vitest';
import { cardQrPayload, cardFilename, formatExpiry, type CardDetails } from '../lib/card-model';

const fullCard = {
  name: 'Alex Morgan', id: 'ATH-0042', sex: 'F', dateOfBirth: '1996-04-01', rank: '1st Dan', technicalLevel: 'Level 3',
  team: 'City Team', dateOfIssue: '2026-01-05', expiry: '2027-12-31', sport: 'Judo',
  organization: 'City Sports Club', subtitle: 'OFFICIALS LICENSE 2026',
  backTitle: 'ATHLETE CARD', expiryLabel: 'VALID TO', idLabel: 'ID Number :', nameLabel: 'Name:', sexLabel: 'Sex :',
  dobLabel: 'DOB :', beltLabel: 'Belt :', technicalLabel: 'Technical :', signatureLabel: 'Signed', issueLabel: 'Issued',
  returnText: 'Return to the club.', authority: 'Jo Bloggs', role: 'Director',
  photo: 'data:image/png;base64,AAA', signature: 'data:image/png;base64,BBB', holderSignature: 'data:image/png;base64,CCC',
  logo: 'data:image/png;base64,DDD', flag: 'uganda', watermark: 'data:image/png;base64,EEE',
} as CardDetails;

describe('card data', () => {
  it('carries the athlete identity in the QR code', () => {
    expect(JSON.parse(cardQrPayload(fullCard))).toEqual({
      name: 'Alex Morgan', id: 'ATH-0042', sex: 'F', dateOfBirth: '1996-04-01', belt: '1st Dan', technicalLevel: 'Level 3',
      sport: 'Judo', team: 'City Team', organization: 'City Sports Club', licenseTitle: 'OFFICIALS LICENSE 2026',
      dateOfIssue: '2026-01-05', expiry: '2027-12-31',
    });
  });
  it('leaves out labels, the return text, the authority, the role and the images', () => {
    const payload = JSON.parse(cardQrPayload(fullCard));
    for (const key of ['backTitle', 'expiryLabel', 'idLabel', 'nameLabel', 'sexLabel', 'dobLabel', 'beltLabel', 'technicalLabel', 'signatureLabel', 'issueLabel', 'returnText', 'authority', 'role', 'photo', 'signature', 'holderSignature', 'logo', 'flag', 'watermark']) {
      expect(Object.keys(payload)).not.toContain(key);
    }
    expect(Object.keys(payload)).toHaveLength(12);
  });
  it('drops fields that are empty or only spaces, and trims the rest', () => {
    const card = { name: '  Alex Morgan ', id: '', rank: '   ', returnText: 'x' } as CardDetails;
    expect(JSON.parse(cardQrPayload(card))).toEqual({ name: 'Alex Morgan' });
  });
  it('makes filenames safe for user-entered IDs', () => {
    expect(cardFilename('ATH/0042')).toBe('athlete-card-ATH-0042');
    expect(cardFilename('')).toBe('athlete-card-untitled');
  });
  it('shows an expiry date without shifting the day', () => {
    expect(formatExpiry('2027-12-31')).toBe('31 Dec 2027');
    expect(formatExpiry('')).toBe('Not specified');
  });
});
