import { describe, expect, it } from 'vitest';
import { defaultCardDesign, parseCardData, parseDesignData, savedCardTitle } from '@/lib/saved-cards';
import type { CardDetails } from '@/lib/card-model';

const card: CardDetails = {
  name: '  Amina Okello  ', id: 'ATH-001', sport: 'Taekwon-Do', team: 'Kampala Club', rank: '', sex: 'F',
  dateOfBirth: '1998-04-12', technicalLevel: '', dateOfIssue: '2026-12-16', expiry: '2027-12-31',
  organization: 'Example Federation', subtitle: 'ATHLETE CARD', backTitle: 'ATHLETE IDENTIFICATION CARD',
  expiryLabel: 'DATE OF EXPIRY', idLabel: 'ID Number :', nameLabel: 'Name:', sexLabel: 'Sex :',
  dobLabel: 'Date of Birth :', beltLabel: 'Belt Level :', technicalLabel: 'Technical Level :',
  signatureLabel: 'Holder’s Signature', issueLabel: 'Date of Issue', returnText: 'Return to the issuer.',
  authority: 'Alex Morgan', role: 'Director', photo: '', signature: '', holderSignature: '', logo: '',
  flag: 'uganda', watermark: '',
};

describe('saved card data', () => {
  it('uses the athlete name as the saved card title', () => {
    expect(savedCardTitle(card)).toBe('Amina Okello');
  });

  it('falls back to the athlete ID and then an untitled name', () => {
    expect(savedCardTitle({ ...card, name: '' })).toBe('ATH-001');
    expect(savedCardTitle({ ...card, name: '', id: ' ' })).toBe('Untitled card');
  });

  it('round-trips every editable card field', () => {
    expect(parseCardData({ ...card })).toEqual(card);
  });

  it('keeps saved appearance settings and rejects malformed card data', () => {
    const design = { ...defaultCardDesign, theme: 'forest', wmStrength: 25, wmX: 'left' };
    expect(parseDesignData({ ...design })).toEqual(design);
    expect(() => parseCardData({ name: 'Incomplete card' })).toThrow('Invalid saved card field');
  });
});
