import { describe, it, expect } from 'vitest';
import { cardQrPayload, cardFilename, formatExpiry, type CardDetails } from '../lib/card-model';

describe('card data', () => {
  it('includes the editable organization and athlete information in the QR code', () => {
    const card = { name: 'Alex Morgan', id: 'ATH-0042', organization: 'City Sports Club', sport: 'Judo', expiry: '2027-12-31' } as CardDetails;
    expect(JSON.parse(cardQrPayload(card))).toEqual({ name: 'Alex Morgan', id: 'ATH-0042', organization: 'City Sports Club', sport: 'Judo', expiry: '2027-12-31' });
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
