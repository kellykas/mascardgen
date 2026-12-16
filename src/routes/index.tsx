import { createFileRoute, useHydrated } from '@tanstack/react-router';
import { useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, ArrowRight, BadgeCheck, Check, ChevronDown, CircleHelp, CreditCard, FileImage, FileText, Fingerprint, ImagePlus, Info, Layers2, LayoutTemplate, LockKeyhole, MoreHorizontal, Plus, Printer, RotateCcw, ShieldCheck, SlidersHorizontal, Sparkles, Type, Upload, UserRound, X } from 'lucide-react';
import QRCode from 'qrcode';
import samplePhotoUrl from '../assets/sample-athlete.png';
import sampleLogoUrl from '../assets/sample-logo.png';
import { cardQrPayload, formatExpiry, formatNumericDate, type CardDetails } from '../lib/card-model';
import { exportCard } from '../lib/card-export';

export const Route = createFileRoute('/')({
  head: () => ({ meta: [
    { title: 'Athlete ID Studio — Create your athlete cards' },
    { name: 'description', content: 'Design personalized, two-sided athlete ID cards with photos and QR codes. Download print-ready PDFs and images.' },
    { property: 'og:title', content: 'Athlete ID Studio' },
    { property: 'og:description', content: 'Your athletes. Your identity. Professional ID cards made simple.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  component: Index,
});

const initialCard: CardDetails = {
  name: 'MUKWANA KARIM', id: 'UTF/R/00023', sport: 'Taekwon-Do', team: 'Uganda Taekwon-Do Federation', rank: '', sex: 'M', dateOfBirth: '1989-05-03', technicalLevel: '', dateOfIssue: '2026-12-15', expiry: '2027-12-31',
  organization: 'UGANDA TAEKWON-DO FEDERATION', subtitle: 'OFFICIALS LICENSE 2026',
  backTitle: 'ATHLETE IDENTIFICATION CARD', expiryLabel: 'DATE OF EXPIRY',
  idLabel: 'ID Number :', nameLabel: 'Name:', sexLabel: 'Sex :', dobLabel: 'Date of Birth :', beltLabel: 'Belt Level :', technicalLabel: 'Technical Level :', signatureLabel: 'Holder’s Signature', issueLabel: 'Date of Issue',
  returnText: 'This card is the property of your sports organization.\nIf found, please return to the issuing organization.',
  authority: 'Alex Morgan', role: 'Director of Sports', photo: samplePhotoUrl, signature: '', holderSignature: '', logo: sampleLogoUrl, flag: 'uganda', watermark: sampleLogoUrl,
};

function FlagIcon() {
  return <svg viewBox="0 0 200 130" width="40" height="26" aria-hidden="true" focusable="false">
    <rect width="200" height="130" fill="#000" />
    <rect y="21.67" width="200" height="21.66" fill="#fcdc04" />
    <rect y="43.33" width="200" height="21.67" fill="#d90000" />
    <rect y="65" width="200" height="21.67" fill="#000" />
    <rect y="86.67" width="200" height="21.66" fill="#fcdc04" />
    <rect y="108.33" width="200" height="21.67" fill="#d90000" />
    <circle cx="100" cy="65" r="26" fill="#fff" />
  </svg>;
}

function UgandaFlag() {
  return <svg className="fc-flag" viewBox="0 0 200 130" aria-hidden="true" focusable="false">
    <rect width="200" height="130" fill="#000" />
    <rect y="21.67" width="200" height="21.66" fill="#fcdc04" />
    <rect y="43.33" width="200" height="21.67" fill="#d90000" />
    <rect y="65" width="200" height="21.67" fill="#000" />
    <rect y="86.67" width="200" height="21.66" fill="#fcdc04" />
    <rect y="108.33" width="200" height="21.67" fill="#d90000" />
    <circle cx="100" cy="65" r="26" fill="#fff" />
    <path d="M90 67c5-2 10-3 16-1 1-6 6-11 12-12l2 5c-4 1-7 4-8 8 4 1 7 4 8 8-7 3-16 3-24 1-4-1-7-4-6-9z" fill="#9b9b9b" stroke="#444" strokeWidth="1.6" />
    <path d="M104 57c1-5 4-10 8-13l8 2-7 3c-1 4-3 8-5 11z" fill="#b0b0b0" stroke="#444" strokeWidth="1.4" />
    <path d="M107 47l-6 1 5-3z" fill="#111" />
    <path d="M114 44l3-4 2 5z" fill="#d61f26" />
  </svg>;
}

function Index() {
  const hydrated = useHydrated();
  const [card, setCard] = useState<CardDetails>(initialCard);
  const [qr, setQr] = useState('');
  const [theme, setTheme] = useState('midnight');
  const [wmStrength, setWmStrength] = useState(10);
  const [wmSize, setWmSize] = useState(100);
  const [wmX, setWmX] = useState<'left' | 'center' | 'right'>('center');
  const [wmY, setWmY] = useState<'top' | 'middle' | 'bottom'>('middle');
  const [format, setFormat] = useState<'pdf' | 'png'>('pdf');
  const [side, setSide] = useState<'front' | 'back'>('front');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [help, setHelp] = useState(false);
  const [openSection, setOpenSection] = useState('athlete');
  const frontRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLDivElement>(null);
  const photoRef = useRef<HTMLInputElement>(null);
  const signatureRef = useRef<HTMLInputElement>(null);
  const holderSignatureRef = useRef<HTMLInputElement>(null);
  const logoRef = useRef<HTMLInputElement>(null);
  const flagRef = useRef<HTMLInputElement>(null);
  const watermarkRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(cardQrPayload(card), { width: 240, margin: 0, errorCorrectionLevel: 'M' }).then((url) => { if (active) setQr(url); }).catch(() => { if (active) setQr(''); });
    return () => { active = false; };
  }, [card.name, card.id, card.organization, card.sport, card.expiry]);

  function update(key: keyof CardDetails, value: string) { setCard((current) => ({ ...current, [key]: value })); setNotice(''); }
  function upload(file: File | undefined, key: 'photo' | 'signature' | 'holderSignature' | 'logo' | 'flag' | 'watermark') {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { setNotice('Please choose a JPG, PNG, or WebP image.'); return; }
    if (file.size > 5 * 1024 * 1024) { setNotice('Please choose an image smaller than 5 MB.'); return; }
    const reader = new FileReader();
    reader.onload = () => { if (typeof reader.result === 'string') update(key, reader.result); };
    reader.onerror = () => setNotice('The image could not be opened. Please try another file.');
    reader.readAsDataURL(file);
  }
  async function download() {
    if (!frontRef.current || !backRef.current || !qr) return;
    setBusy(true); setNotice('');
    try { await exportCard(frontRef.current, backRef.current, card.id, format, side); setNotice('Your card is ready. Check your downloads.'); }
    catch { setNotice('We couldn’t export the card. Please try again.'); }
    finally { setBusy(false); }
  }
  function newCard() { setCard({ ...initialCard, name: '', id: '', team: '', rank: '', sex: '', dateOfBirth: '', technicalLevel: '', dateOfIssue: '', photo: '', signature: '', holderSignature: '', logo: card.logo, flag: card.flag, watermark: card.watermark, organization: card.organization, subtitle: card.subtitle, backTitle: card.backTitle, expiryLabel: card.expiryLabel, idLabel: card.idLabel, nameLabel: card.nameLabel, sexLabel: card.sexLabel, dobLabel: card.dobLabel, beltLabel: card.beltLabel, technicalLabel: card.technicalLabel, signatureLabel: card.signatureLabel, issueLabel: card.issueLabel, returnText: card.returnText, authority: card.authority, role: card.role }); setOpenSection('athlete'); setNotice('New card started. Add your athlete’s details.'); }
  function field(label: string, key: keyof CardDetails, type = 'text', hint?: string) {
    return <label className="field"><span>{label}</span><input type={type} value={card[key]} onChange={(event) => update(key, event.target.value)} placeholder={hint ?? label} maxLength={key === 'name' || key === 'organization' ? 48 : 65} /></label>;
  }
  function sectionHeader(id: string, number: string, title: string, Icon: typeof UserRound) {
    return <button className="section-toggle" onClick={() => setOpenSection(openSection === id ? '' : id)} aria-expanded={openSection === id}><span className="section-icon"><Icon size={17} /></span><span>{title}</span><span className="section-number">{number}</span><ChevronDown size={16} className={openSection === id ? 'chevron expanded' : 'chevron'} /></button>;
  }

  return <div className="studio-shell">
    <aside className="sidebar">
      <a href="/" className="brand"><span className="brand-icon"><CreditCard size={23} /></span><span>Athlete ID<span className="brand-sub">STUDIO</span></span></a>
      <div className="workspace-label">YOUR WORKSPACE</div>
      <button className="nav-item active" onClick={() => setHelp(false)}><LayoutTemplate size={19} />Card editor<span className="nav-dot" /></button>
      <div className="sidebar-note"><div className="note-icon"><Sparkles size={19} /></div><h3>A little card.<br />A big identity.</h3><p>Give every athlete a card they’re proud to carry.</p><span>Made for your team <ArrowRight size={14} /></span></div>
      <div className="sidebar-bottom"><button className="nav-item" onClick={() => setHelp(true)}><CircleHelp size={19} />How it works<ArrowRight size={15} /></button><div className="workspace-user"><div className="avatar">AS</div><div><strong>Your workspace</strong><span>Personal card studio</span></div><MoreHorizontal size={18} /></div></div>
    </aside>
    <div className="main-shell">
      <header className="topbar"><div className="breadcrumb">Workspace <span>/</span><strong>Card editor</strong></div><div className="topbar-right"><span className="private-label"><LockKeyhole size={13} />Private by design</span><button className="help-circle" aria-label="Open help" onClick={() => setHelp(true)}><CircleHelp size={19} /></button><div className="avatar small">AS</div></div></header>
      <main className="main-content">
        <div className="page-heading"><div><div className="eyebrow"><span />THE CARD WORKSHOP</div><h1>Great athletes. Great IDs.</h1><p>Create a professional athlete card, one detail at a time.</p></div><button className="button secondary new-card" onClick={newCard}><Plus size={17} />New card</button></div>
        <div className="editor-layout">
          <section className="editor-panel"><div className="panel-title"><div><h2>Make it yours</h2><p>The details behind the identity.</p></div><SlidersHorizontal size={20} /></div>
            <div className="editor-section">{sectionHeader('athlete', '01', 'Athlete details', UserRound)}{openSection === 'athlete' && <div className="section-body">
              <label className="field"><span>Athlete photo <span className="optional">Optional</span></span></label>
              <div className="photo-upload"><div className="photo-thumb">{card.photo ? <img src={card.photo} alt="Athlete photo" width={64} height={74} /> : <UserRound size={26} />}</div><div><button className="upload-button" onClick={() => photoRef.current?.click()}><Upload size={14} />Upload photo</button><p>JPG, PNG or WebP · Max 5 MB</p>{card.photo && <button className="text-button" onClick={() => update('photo', '')}>Remove photo</button>}</div></div>
              <input ref={photoRef} className="hidden" aria-label="Upload athlete photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => upload(e.target.files?.[0], 'photo')} />
              <label className="field"><span>Organization logo <span className="optional">Optional</span></span></label>
              <div className="photo-upload"><div className="photo-thumb logo-thumb">{card.logo ? <img src={card.logo} alt="Organization logo" /> : <ShieldCheck size={26} />}</div><div><button className="upload-button" onClick={() => logoRef.current?.click()}><Upload size={14} />Upload logo</button><p>JPG, PNG or WebP · Max 5 MB</p>{card.logo && <button className="text-button" onClick={() => update('logo', '')}>Remove logo</button>}</div></div>
              <input ref={logoRef} className="hidden" aria-label="Upload organization logo" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => upload(e.target.files?.[0], 'logo')} />
              {field('Full name', 'name')}
              <div className="field-row">{field('Sex', 'sex')}{field('Date of birth', 'dateOfBirth', 'date')}</div>
              {field('Athlete ID', 'id')}<div className="field-hint"><Fingerprint size={12} />A unique identifier for this athlete.</div>
              <div className="field-row">{field('Belt level', 'rank')}{field('Technical level', 'technicalLevel')}</div>
              <div className="field-row">{field('Date of issue', 'dateOfIssue', 'date')}{field('Expiry date', 'expiry', 'date')}</div>
              {field('Sport / discipline', 'sport')}{field('Team / club', 'team')}
              <label className="field"><span>Holder’s signature <span className="optional">Optional</span></span></label>
              <div className="photo-upload"><div className="photo-thumb signature-thumb">{card.holderSignature ? <img src={card.holderSignature} alt="Holder signature" /> : <ImagePlus size={26} />}</div><div><button className="upload-button" onClick={() => holderSignatureRef.current?.click()}><Upload size={14} />{card.holderSignature ? 'Replace signature' : 'Upload signature'}</button><p>JPG, PNG or WebP · Max 5 MB</p>{card.holderSignature && <button className="text-button" onClick={() => update('holderSignature', '')}>Remove signature</button>}</div></div>
              <input ref={holderSignatureRef} className="hidden" aria-label="Upload holder signature image" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => upload(e.target.files?.[0], 'holderSignature')} />
              <div className="mini-tip"><Info size={15} /><span>Your details appear on the card as you type.</span></div>
            </div>}</div>
            <div className="editor-section">{sectionHeader('organization', '02', 'Organization & signature', ShieldCheck)}{openSection === 'organization' && <div className="section-body">
              {field('Organization name', 'organization')}{field('Card subtitle', 'subtitle')}
              <label className="field"><span>Return instructions</span><textarea value={card.returnText} maxLength={220} rows={4} onChange={(e) => update('returnText', e.target.value)} /></label>
              {field('Authorized by', 'authority')}{field('Authority title', 'role')}
              <button className="button secondary w-full" onClick={() => signatureRef.current?.click()}><ImagePlus size={16} />{card.signature ? 'Replace authorized signature' : 'Upload authorized signature'}</button><p className="field-hint">Use a transparent PNG for the best result.</p>
              {card.signature && <button className="text-button" onClick={() => update('signature', '')}>Remove authorized signature</button>}
              <input ref={signatureRef} className="hidden" aria-label="Upload authorized signature image" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => upload(e.target.files?.[0], 'signature')} />
            </div>}</div>
            <div className="editor-section">{sectionHeader('design', '03', 'Card appearance', Layers2)}{openSection === 'design' && <div className="section-body"><label className="field"><span>Header color</span></label><div className="theme-options">{['midnight', 'forest', 'ocean', 'crimson', 'violet', 'amber'].map((color) => <button key={color} className={`theme-option ${color} ${theme === color ? 'selected' : ''}`} aria-label={`${color} card theme`} aria-pressed={theme === color} onClick={() => setTheme(color)}>{theme === color && <Check size={18} />}</button>)}</div><p className="field-hint">A clean, two-sided layout inspired by your reference card.</p>
              <label className="field"><span>Flag image <span className="optional">Optional</span></span></label>
              <div className="photo-upload"><div className="photo-thumb flag-thumb">{card.flag && card.flag !== 'uganda' ? <img src={card.flag} alt="Flag" /> : <FlagIcon />}</div><div><button className="upload-button" onClick={() => flagRef.current?.click()}><Upload size={14} />Upload flag</button><p>JPG, PNG or WebP · Max 5 MB</p>{card.flag && card.flag !== 'uganda' && <button className="text-button" onClick={() => update('flag', 'uganda')}>Use default flag</button>}</div></div>
              <input ref={flagRef} className="hidden" aria-label="Upload flag image" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => upload(e.target.files?.[0], 'flag')} />
              <label className="field"><span>Watermark image <span className="optional">Optional</span></span></label>
              <div className="photo-upload"><div className="photo-thumb logo-thumb">{card.watermark ? <img src={card.watermark} alt="Watermark" /> : <ImagePlus size={26} />}</div><div><button className="upload-button" onClick={() => watermarkRef.current?.click()}><Upload size={14} />Upload watermark</button><p>JPG, PNG or WebP · Max 5 MB</p>{card.watermark && <button className="text-button" onClick={() => update('watermark', '')}>Remove watermark</button>}</div></div>
              <input ref={watermarkRef} className="hidden" aria-label="Upload watermark image" type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => upload(e.target.files?.[0], 'watermark')} />
              <label className="range-field"><span>Watermark strength <strong>{wmStrength}%</strong></span><input type="range" aria-label="Watermark strength" min={2} max={60} step={1} value={wmStrength} onChange={(e) => setWmStrength(Number(e.target.value))} /></label>
              <label className="range-field"><span>Watermark size <strong>{wmSize}%</strong></span><input type="range" aria-label="Watermark size" min={40} max={200} step={5} value={wmSize} onChange={(e) => setWmSize(Number(e.target.value))} /></label>
              <div className="field-row"><label className="field"><span>Watermark position</span><select aria-label="Watermark horizontal position" value={wmX} onChange={(e) => setWmX(e.target.value as 'left' | 'center' | 'right')}><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></select></label><label className="field"><span>&nbsp;</span><select aria-label="Watermark vertical position" value={wmY} onChange={(e) => setWmY(e.target.value as 'top' | 'middle' | 'bottom')}><option value="top">Top</option><option value="middle">Middle</option><option value="bottom">Bottom</option></select></label></div>
              <div className="mini-tip"><CreditCard size={16} /><span>Standard wallet size<br /><strong>85.6 × 54 mm (CR80)</strong></span></div></div>}</div>
            <div className="editor-section">{sectionHeader('labels', '04', 'Card labels & text', Type)}{openSection === 'labels' && <div className="section-body">
              {field('Back title', 'backTitle')}
              <div className="field-row">{field('ID label', 'idLabel')}{field('Name label', 'nameLabel')}</div>
              <div className="field-row">{field('Sex label', 'sexLabel')}{field('Date of birth label', 'dobLabel')}</div>
              <div className="field-row">{field('Belt label', 'beltLabel')}{field('Technical label', 'technicalLabel')}</div>
              <div className="field-row">{field('Signature label', 'signatureLabel')}{field('Issue date label', 'issueLabel')}</div>
              <div className="field-row">{field('Expiry label', 'expiryLabel')}</div>
            </div>}</div>
            <div className="editor-bottom"><ShieldCheck size={14} />Your information stays in this session.</div>
          </section>
          <section className="preview-panel"><div className="preview-heading"><h2>Live preview</h2><span className="live-pill"><span />Updates as you edit</span></div>
            <div className="preview-stage"><div className="card-side-label"><span>FRONT SIDE</span><span>01 / 02</span></div>
              <div className={`id-card card-front ${theme}`} ref={frontRef} data-testid="card-front">
                {card.watermark && <img className={`fc-watermark wm-x-${wmX} wm-y-${wmY}`} src={card.watermark} alt="" aria-hidden="true" style={{ opacity: wmStrength / 100, transform: `scale(${wmSize / 100})` }} />}
                <div className="fc-top">
                  <div className="fc-logo">{card.logo ? <img src={card.logo} alt="Organization logo" /> : <span>LOGO</span>}</div>
                  <div className="fc-heading"><div className="fc-org">{card.organization || 'YOUR ORGANIZATION'}</div><div className="fc-rule" /></div>
                  {card.flag && card.flag !== 'uganda' ? <img className="fc-flag" src={card.flag} alt="Flag" /> : <UgandaFlag />}
                </div>                <div className="fc-license">{card.subtitle || 'OFFICIALS LICENSE'}</div>
                <div className="fc-idnumber"><span>{card.idLabel || 'ID Number :'}</span><strong>{card.id || 'ATH-0000'}</strong></div>
                <div className="fc-photo">{card.photo ? <img src={card.photo} alt="Card portrait" width={88} height={108} fetchPriority="high" /> : <UserRound size={40} />}</div>
                <div className="fc-details">
                  <div className="fc-row"><span>{card.nameLabel || 'Name:'}</span><strong>{card.name || 'Athlete name'}</strong></div>
                  <div className="fc-row"><span>{card.sexLabel || 'Sex :'}</span><strong>{card.sex}</strong></div>
                  <div className="fc-row"><span>{card.dobLabel || 'Date of Birth :'}</span><strong>{formatNumericDate(card.dateOfBirth)}</strong></div>
                  <div className="fc-row"><span>{card.beltLabel || 'Belt Level :'}</span><strong>{card.rank}</strong></div>
                  <div className="fc-row"><span>{card.technicalLabel || 'Technical Level :'}</span><strong>{card.technicalLevel}</strong></div>
                </div>
                <div className="fc-qr">{qr && <img src={qr} alt="Athlete QR code" width={96} height={96} />}</div>
                <div className="fc-signature">{card.holderSignature && <img src={card.holderSignature} alt="Holder signature" />}<span>{card.signatureLabel || 'Holder’s Signature'}</span></div>
                <div className="fc-issue"><span>{card.issueLabel || 'Date of Issue'}</span><strong>{formatNumericDate(card.dateOfIssue)}</strong></div>
                <div className="fc-bar" />
              </div>
              <div className="card-side-label back-label"><span>BACK SIDE</span><span>02 / 02</span></div>
              <div className={`id-card card-back ${theme}`} ref={backRef} data-testid="card-back"><div className="back-property">{card.returnText}</div><div className="back-content"><div className="back-emblem"><span>{card.backTitle}</span></div><div className="signature-block"><div className="signature-space">{card.signature && <img src={card.signature} alt="Authorized signature" width={126} height={40} />}</div><strong>{card.authority || 'Authorized signatory'}</strong><span>{card.role || 'Authority title'}</span><div className="back-expiry">{card.expiryLabel || 'DATE OF EXPIRY'}<strong>{formatExpiry(card.expiry)}</strong></div></div></div><div className="back-stripe"><span /><span /><span /></div></div>
              <div className="size-caption"><CreditCard size={14} />85.6 × 54 mm<span>·</span>Standard wallet size</div>
            </div>
            <div className="export-panel"><div className="export-title"><span className="export-icon"><ArrowDownToLine size={19} /></span><div><h3>Ready to make it official?</h3><p>A sharp, print-ready card in a click.</p></div></div><div className="export-controls"><label className="export-select"><span className="sr-only">Export format</span><select aria-label="Export format" value={format} onChange={(e) => setFormat(e.target.value as 'pdf' | 'png')}><option value="pdf">PDF · Both sides</option><option value="png">PNG · Single side</option></select><ChevronDown size={15} /></label><button className="button primary" onClick={download} disabled={!hydrated || busy || !qr}><ArrowDownToLine size={16} />{busy ? 'Preparing…' : 'Download card'}</button></div>{format === 'png' && <label className="field png-side"><span>Image side</span><select aria-label="Image side" value={side} onChange={(e) => setSide(e.target.value as 'front' | 'back')}><option value="front">Front side</option><option value="back">Back side</option></select></label>}<div className="print-note"><span><Check size={13} />High resolution <span className="note-separator">·</span>Actual card size</span><button onClick={() => window.print()}><Printer size={14} />Print card</button></div>{notice && <p className="status-message" role="status">{notice}</p>}</div>
            <div className="preview-tip"><Info size={17} /><p><strong>A perfect fit, every time.</strong> When printing, choose “Actual size” or 100% scale. Your card will fit a standard ID holder.</p></div>
          </section>
        </div>
        <footer className="page-footer"><span>Athlete ID Studio <span>·</span> Made for people who move.</span><span><ShieldCheck size={13} />No account needed. No data stored.</span></footer>
      </main>
    </div>
    {help && <div className="modal-overlay" onClick={() => setHelp(false)}><section className="help-modal" role="dialog" aria-modal="true" aria-labelledby="help-title" onClick={(e) => e.stopPropagation()}><button className="modal-close" aria-label="Close help" onClick={() => setHelp(false)}><X size={20} /></button><span className="modal-icon"><CreditCard size={26} /></span><h2 id="help-title">From athlete to ID. In minutes.</h2><p>1. Add your athlete’s photo and details.</p><p>2. Open Organization & signature to add your organization, return instructions, and authorized signatory.</p><p>3. Choose a color under Card appearance.</p><p>4. Download a two-page, actual-size PDF or an image of either side. You can also print both sides on one sheet at 100% scale.</p><div className="mini-tip"><Info size={18} /><span>The QR code contains the athlete details, not a verification link. Cards are not saved; download before leaving.</span></div><button className="button primary" onClick={() => setHelp(false)}>Let’s make a card<ArrowRight size={16} /></button></section></div>}
  </div>;
}
