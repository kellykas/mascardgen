import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import type { CardDetails } from './card-model';

const BUCKET = 'card-assets';
const STORAGE_PREFIX = 'storage:';
const IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const CARD_KEYS = [
  'name', 'id', 'sport', 'team', 'rank', 'sex', 'dateOfBirth', 'technicalLevel',
  'dateOfIssue', 'expiry', 'organization', 'subtitle', 'backTitle', 'expiryLabel',
  'idLabel', 'nameLabel', 'sexLabel', 'dobLabel', 'beltLabel', 'technicalLabel',
  'signatureLabel', 'issueLabel', 'returnText', 'authority', 'role', 'photo',
  'signature', 'holderSignature', 'logo', 'flag', 'watermark',
] as const satisfies readonly (keyof CardDetails)[];

const ASSET_KEYS = ['photo', 'signature', 'holderSignature', 'logo', 'flag', 'watermark'] as const;

type AssetKey = (typeof ASSET_KEYS)[number];
type HorizontalPosition = 'left' | 'center' | 'right';
type VerticalPosition = 'top' | 'middle' | 'bottom';

export interface CardDesign {
  theme: string;
  wmStrength: number;
  wmSize: number;
  wmX: HorizontalPosition;
  wmY: VerticalPosition;
}

export interface SavedCardSummary {
  id: string;
  title: string;
  updatedAt: string;
}

export interface LoadedSavedCard {
  id: string;
  card: CardDetails;
  design: CardDesign;
}

export const defaultCardDesign: CardDesign = {
  theme: 'midnight', wmStrength: 10, wmSize: 100, wmX: 'center', wmY: 'middle',
};

function recordFrom(value: Json): Record<string, Json | undefined> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid saved card data');
  return value;
}

export function parseCardData(value: Json): CardDetails {
  const record = recordFrom(value);
  const card = {} as CardDetails;
  for (const key of CARD_KEYS) {
    const field = record[key];
    if (typeof field !== 'string') throw new Error(`Invalid saved card field: ${key}`);
    card[key] = field;
  }
  return card;
}

function boundedNumber(value: Json | undefined, fallback: number, min: number, max: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
}

export function parseDesignData(value: Json): CardDesign {
  const record = recordFrom(value);
  const theme = typeof record['theme'] === 'string' && record['theme'] ? record['theme'] : defaultCardDesign.theme;
  const wmX = record['wmX'] === 'left' || record['wmX'] === 'right' ? record['wmX'] : 'center';
  const wmY = record['wmY'] === 'top' || record['wmY'] === 'bottom' ? record['wmY'] : 'middle';
  return {
    theme,
    wmStrength: boundedNumber(record['wmStrength'], defaultCardDesign.wmStrength, 2, 60),
    wmSize: boundedNumber(record['wmSize'], defaultCardDesign.wmSize, 40, 200),
    wmX,
    wmY,
  };
}

export function savedCardTitle(card: CardDetails): string {
  return card.name.trim() || card.id.trim() || 'Untitled card';
}

function extensionFor(type: string): string {
  if (type === 'image/png') return 'png';
  if (type === 'image/webp') return 'webp';
  return 'jpg';
}

async function imageBlob(value: string): Promise<Blob> {
  const response = await fetch(value);
  if (!response.ok) throw new Error('An image could not be prepared for storage');
  const blob = await response.blob();
  if (!IMAGE_TYPES.has(blob.type) || blob.size > MAX_IMAGE_SIZE) throw new Error('An image is not a supported JPG, PNG, or WebP under 5 MB');
  return blob;
}

async function storeImage(userId: string, cardId: string, key: AssetKey, value: string): Promise<string> {
  if (!value || value === 'uganda' || value.startsWith(STORAGE_PREFIX)) return value;
  const blob = await imageBlob(value);
  const path = `${userId}/${cardId}/${key}.${extensionFor(blob.type)}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: blob.type, upsert: true });
  if (error) throw error;
  return `${STORAGE_PREFIX}${path}`;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Image conversion failed'));
    reader.onerror = () => reject(new Error('Image conversion failed'));
    reader.readAsDataURL(blob);
  });
}

async function loadImage(value: string): Promise<string> {
  if (!value.startsWith(STORAGE_PREFIX)) return value;
  const { data, error } = await supabase.storage.from(BUCKET).download(value.slice(STORAGE_PREFIX.length));
  if (error) throw error;
  return blobToDataUrl(data);
}

export async function saveSavedCard(
  savedCardId: string | null,
  card: CardDetails,
  design: CardDesign,
  userId: string,
): Promise<string> {
  const id = savedCardId ?? crypto.randomUUID();
  const storedCard = { ...card };
  for (const key of ASSET_KEYS) {
    storedCard[key] = await storeImage(userId, id, key, card[key]);
  }

  const payload = {
    user_id: userId,
    title: savedCardTitle(card),
    card_data: storedCard as unknown as NonNullable<Json>,
    design_data: design as unknown as NonNullable<Json>,
    updated_at: new Date().toISOString(),
  };
  const result = savedCardId
    ? await supabase.from('saved_cards').update(payload).eq('id', id).eq('user_id', userId).select('id').single()
    : await supabase.from('saved_cards').insert({ id, ...payload }).select('id').single();
  if (result.error) throw result.error;
  return result.data.id;
}

export async function listSavedCards(): Promise<SavedCardSummary[]> {
  const { data, error } = await supabase
    .from('saved_cards')
    .select('id, title, updated_at')
    .order('updated_at', { ascending: false })
    .order('id', { ascending: true })
    .limit(100);
  if (error) throw error;
  return data.map((row) => ({ id: row.id, title: row.title, updatedAt: row.updated_at }));
}

export async function loadSavedCard(id: string): Promise<LoadedSavedCard> {
  const { data, error } = await supabase.from('saved_cards').select('id, card_data, design_data').eq('id', id).single();
  if (error) throw error;
  const card = parseCardData(data.card_data);
  for (const key of ASSET_KEYS) card[key] = await loadImage(card[key]);
  return { id: data.id, card, design: parseDesignData(data.design_data) };
}

export async function deleteSavedCard(id: string, userId: string): Promise<void> {
  const { error } = await supabase.from('saved_cards').delete().eq('id', id).eq('user_id', userId);
  if (error) throw error;

  const folder = `${userId}/${id}`;
  const { data } = await supabase.storage.from(BUCKET).list(folder);
  if (data?.length) await supabase.storage.from(BUCKET).remove(data.map((file) => `${folder}/${file.name}`));
}
