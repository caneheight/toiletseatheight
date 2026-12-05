import {
  calculateToiletProfile,
  evaluateToiletProducts,
  formatFeetInches,
  inchesToCm,
  parseToiletParams,
  serializeToiletParams,
} from './lib/calculator.mjs';
import { buildAmazonUrl } from './lib/affiliate.mjs';
import { AMAZON_AFFILIATE_TAG } from './runtime-config.js';

const els = {
  rimHeight: document.getElementById('in-rim-height'),
  bowlLength: document.getElementById('in-bowl-length'),
  standingHeight: document.getElementById('in-standing-height'),
  heightBadge: document.getElementById('height-badge'),
  weight: document.getElementById('in-weight'),
  mobilityNeed: document.getElementById('in-mobility-need'),
  outRise: document.getElementById('out-rise'),
  outRiseSub: document.getElementById('out-rise-sub'),
  outFinalHeight: document.getElementById('out-final-height'),
  outFinalSub: document.getElementById('out-final-sub'),
  outBowl: document.getElementById('out-bowl'),
  outBowlSub: document.getElementById('out-bowl-sub'),
  outSupport: document.getElementById('out-support'),
  outSupportSub: document.getElementById('out-support-sub'),
  svgWrap: document.getElementById('toilet-svg-wrap'),
  clinicalTip: document.getElementById('clinical-tip'),
  comparisonTbody: document.getElementById('comparison-tbody'),
  reviewCards: document.getElementById('review-cards'),
  printBtn: document.getElementById('print-btn'),
  copyLinkBtn: document.getElementById('copy-link-btn'),
};

let catalog = [];

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function renderToiletSvg(profile) {
  const floorY = 266;
  const pxPerIn = 8.4;
  const rimPx = Math.round(profile.rimHeightIn * pxPerIn);
  const risePx = Math.round(profile.recommendedRiseIn * pxPerIn);
  const rimY = floorY - rimPx;
  const seatTopY = rimY - risePx;

  const isElongated = profile.bowlShape === 'elongated';
  const bowlRx = 42;
  const bowlRy = isElongated ? 64 : 49;
  const bowlCy = isElongated ? 156 : 148;
  const frontLipY = bowlCy + bowlRy;

  const armMarkup = profile.armsRecommended
    ? `
      <path d="M 102 ${seatTopY + 4} V ${seatTopY - 40} H 196" fill="none" stroke="#0369a1" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" />
      <rect x="134" y="${seatTopY - 46}" width="54" height="10" rx="5" fill="#0369a1" />
      <text x="128" y="${seatTopY - 54}" font-size="11" font-weight="700" font-family="monospace" fill="#0369a1">PUSH-OFF ARMS</text>
    `
    : '';

  return `
    <svg viewBox="0 0 560 308" role="img" aria-label="Side view of toilet bowl elevation with added riser and top view of round vs elongated bowl shape">
      <!-- Left side: Elevation & Hip Angle -->
      <rect x="10" y="10" width="342" height="288" rx="14" fill="#ffffff" stroke="#d4e4ea" stroke-width="1.5" />
      <text x="24" y="32" font-size="12" font-weight="700" font-family="monospace" fill="#435e6b">SIDE VIEW · ELEVATION &amp; HIP CLEARANCE</text>

      <!-- Floor line -->
      <line x1="26" y1="${floorY}" x2="334" y2="${floorY}" stroke="#0c232d" stroke-width="3" stroke-linecap="round" />
      <text x="28" y="${floorY + 18}" font-size="11" font-family="monospace" fill="#435e6b">BATHROOM FLOOR</text>

      <!-- Toilet Tank & Base -->
      <rect x="52" y="${rimY - 78}" width="42" height="78" rx="6" fill="#e6f0f4" stroke="#0c232d" stroke-width="2.5" />
      <line x1="60" y1="${rimY - 64}" x2="72" y2="${rimY - 64}" stroke="#0e627a" stroke-width="3" stroke-linecap="round" />
      <path d="M 60 ${rimY} H 206 C 206 ${rimY + 46} 180 ${rimY + 62} 152 ${rimY + 66} L 160 ${floorY} H 76 L 84 ${rimY + 58} C 68 ${rimY + 48} 60 ${rimY + 26} 60 ${rimY} Z" fill="#ffffff" stroke="#0c232d" stroke-width="2.5" />

      <!-- Added Riser Highlight -->
      <rect x="96" y="${seatTopY}" width="112" height="${risePx}" rx="7" fill="#0e627a" fill-opacity="0.18" stroke="#0e627a" stroke-width="2.5" />
      <line x1="98" y1="${seatTopY}" x2="206" y2="${seatTopY}" stroke="#0e627a" stroke-width="4" stroke-linecap="round" />
      ${armMarkup}

      <!-- Knee/Thigh angle indicator -->
      <polyline points="154,${seatTopY - 4} 226,${seatTopY + 14} 234,${floorY - 4}" fill="none" stroke="#0b6b58" stroke-width="3" stroke-dasharray="5 4" stroke-linecap="round" />
      <circle cx="226" cy="${seatTopY + 14}" r="4.5" fill="#0b6b58" />
      <rect x="192" y="42" width="146" height="24" rx="12" fill="#e2f6f0" stroke="#0b6b58" stroke-width="1" />
      <text x="265" y="58" text-anchor="middle" font-size="11.5" font-weight="700" font-family="monospace" fill="#0b6b58">~${profile.estimatedHipAngleDeg}° HIP ANGLE</text>

      <!-- Dimension markers -->
      <line x1="214" y1="${seatTopY}" x2="328" y2="${seatTopY}" stroke="#0e627a" stroke-width="1.5" stroke-dasharray="4 3" />
      <line x1="214" y1="${rimY}" x2="278" y2="${rimY}" stroke="#435e6b" stroke-width="1.2" stroke-dasharray="3 3" />

      <!-- Total Height Dimension -->
      <line x1="308" y1="${seatTopY}" x2="308" y2="${floorY}" stroke="#0e627a" stroke-width="2.5" />
      <circle cx="308" cy="${seatTopY}" r="3.5" fill="#0e627a" />
      <circle cx="308" cy="${floorY}" r="3.5" fill="#0e627a" />
      <text x="298" y="${Math.round((seatTopY + floorY) / 2) - 4}" text-anchor="end" font-size="16" font-weight="800" font-family="monospace" fill="#0e627a">${profile.finalSeatHeightIn}"</text>
      <text x="298" y="${Math.round((seatTopY + floorY) / 2) + 12}" text-anchor="end" font-size="11" font-family="monospace" fill="#435e6b">FINAL</text>

      <!-- Added Rise Callout -->
      <text x="218" y="${Math.round((seatTopY + rimY) / 2) + 4}" font-size="12" font-weight="800" font-family="monospace" fill="#0e627a">+${profile.recommendedRiseIn}" RISE</text>
      <text x="218" y="${Math.min(floorY - 12, rimY + 20)}" font-size="11" font-family="monospace" fill="#435e6b">${profile.rimHeightIn}" RIM</text>

      <!-- Right side: Top-View Bowl Shape -->
      <rect x="364" y="10" width="186" height="288" rx="14" fill="#ffffff" stroke="#d4e4ea" stroke-width="1.5" />
      <text x="457" y="32" text-anchor="middle" font-size="12" font-weight="700" font-family="monospace" fill="#435e6b">TOP VIEW · BOWL</text>

      <!-- Tank bar & Mounting Bolts -->
      <rect x="411" y="48" width="92" height="24" rx="6" fill="#e6f0f4" stroke="#0c232d" stroke-width="2" />
      <circle cx="436" cy="84" r="4" fill="#0369a1" />
      <circle cx="478" cy="84" r="4" fill="#0369a1" />
      <text x="457" y="79" text-anchor="middle" font-size="9.5" font-weight="700" font-family="monospace" fill="#0369a1">BOLTS</text>

      <!-- Bowl outline -->
      <ellipse cx="457" cy="${bowlCy}" rx="${bowlRx}" ry="${bowlRy}" fill="#f3f8fa" stroke="#0c232d" stroke-width="2.5" />
      <ellipse cx="457" cy="${bowlCy + 4}" rx="${bowlRx - 12}" ry="${bowlRy - 15}" fill="#ffffff" stroke="#b1ccd6" stroke-width="1.8" />

      <!-- Bolt-to-Rim Dimension Line -->
      <line x1="457" y1="84" x2="457" y2="${frontLipY}" stroke="#0369a1" stroke-width="2" stroke-dasharray="4 3" />
      <line x1="448" y1="${frontLipY}" x2="466" y2="${frontLipY}" stroke="#0369a1" stroke-width="2.5" />
      <rect x="415" y="${bowlCy - 12}" width="84" height="22" rx="11" fill="#e0f2fe" stroke="#0369a1" stroke-width="1.2" />
      <text x="457" y="${bowlCy + 3}" text-anchor="middle" font-size="12" font-weight="800" font-family="monospace" fill="#0369a1">${profile.bowlLengthIn}"</text>

      <!-- Bowl Shape Pill -->
      <rect x="386" y="246" width="142" height="32" rx="16" fill="#0e627a" />
      <text x="457" y="267" text-anchor="middle" font-size="13" font-weight="800" font-family="monospace" fill="#ffffff">${isElongated ? 'ELONGATED' : 'ROUND BOWL'}</text>
    </svg>
  `;
}

function getVerdictClasses(verdict) {
  if (verdict === 'best-fit') return { tag: 'tag-fit', card: 'is-best' };
  if (verdict === 'check-note') return { tag: 'tag-warn', card: 'is-warn' };
  return { tag: 'tag-fail', card: 'is-mismatch' };
}

function renderComparisonTable(evaluated) {
  els.comparisonTbody.innerHTML = evaluated
    .map((row) => {
      const { item, verdict, verdictLabel } = row;
      const cls = getVerdictClasses(verdict);
      const url = buildAmazonUrl(item, AMAZON_AFFILIATE_TAG);
      return `
        <tr>
          <td class="model-cell">
            <strong>${escapeHtml(item.name)}</strong>
            <span>${escapeHtml(item.bowlLabel)}</span>
          </td>
          <td><span class="verdict-tag ${cls.tag}">${escapeHtml(verdictLabel)}</span></td>
          <td><strong>${escapeHtml(item.riseLabel)}</strong></td>
          <td>${escapeHtml(item.installLabel)}</td>
          <td>${escapeHtml(item.armsLabel)}</td>
          <td>${item.weightCapacityLbs.toLocaleString()} lbs</td>
          <td>${escapeHtml(item.bestFor)}</td>
          <td class="no-print">
            <a class="table-cta" href="${url}" target="_blank" rel="sponsored noopener noreferrer">Check on Amazon</a>
          </td>
        </tr>
      `;
    })
    .join('');
}

function renderReviewCards(evaluated) {
  els.reviewCards.innerHTML = evaluated
    .map((row) => {
      const { item, verdict, verdictLabel, fitNotes } = row;
      const cls = getVerdictClasses(verdict);
      const url = buildAmazonUrl(item, AMAZON_AFFILIATE_TAG);

      return `
        <article class="review-card ${cls.card}">
          <div class="review-top">
            <div class="review-head">
              <div class="badge-row">
                <span class="verdict-tag ${cls.tag}">${escapeHtml(verdictLabel)}</span>
                <span class="best-for-pill">Best For: ${escapeHtml(item.bestFor)}</span>
              </div>
              <h3 class="review-title">${escapeHtml(item.name)}</h3>
              <div class="spec-line">${escapeHtml(item.specLine)}</div>
            </div>
            <a class="btn-large" href="${url}" target="_blank" rel="sponsored noopener noreferrer">
              Check Availability on Amazon
            </a>
          </div>

          <p class="review-summary">${escapeHtml(item.reviewSummary)}</p>

          <div class="pros-cons-grid">
            <div class="pc-box pros">
              <span class="pc-heading">Pros</span>
              <ul class="pc-list">
                ${item.pros
                  .map(
                    (p) =>
                      `<li><span class="pc-symbol" aria-hidden="true">+</span><span>${escapeHtml(p)}</span></li>`
                  )
                  .join('')}
              </ul>
            </div>
            <div class="pc-box cons">
              <span class="pc-heading">Cons</span>
              <ul class="pc-list">
                ${item.cons
                  .map(
                    (c) =>
                      `<li><span class="pc-symbol" aria-hidden="true">−</span><span>${escapeHtml(c)}</span></li>`
                  )
                  .join('')}
              </ul>
            </div>
          </div>

          ${
            fitNotes.length > 0
              ? `<ul class="fit-notes">${fitNotes.map((n) => `<li>${escapeHtml(n)}</li>`).join('')}</ul>`
              : ''
          }
        </article>
      `;
    })
    .join('');
}

function update() {
  const rawInputs = {
    rimHeightIn: Number(els.rimHeight.value) || 15,
    bowlLengthIn: Number(els.bowlLength.value) || 18.5,
    standingHeightIn: Number(els.standingHeight.value) || 66,
    mobilityNeed: els.mobilityNeed.value,
    weightLbs: Number(els.weight.value) || 185,
  };

  const profile = calculateToiletProfile(rawInputs);
  els.heightBadge.textContent = `${formatFeetInches(profile.standingHeightIn)} · ${inchesToCm(profile.standingHeightIn)} cm`;

  const query = serializeToiletParams(profile);
  if (typeof window !== 'undefined' && window.history?.replaceState) {
    window.history.replaceState(null, '', `?${query}`);
  }

  els.outRise.textContent = `+${profile.recommendedRiseIn}"`;
  els.outRiseSub.textContent =
    profile.mobilityNeed === 'hip-knee-replacement'
      ? 'Post-op hip & knee clearance target'
      : profile.needsHinged
        ? 'Ideal for hinged under-seat riser'
        : `From ${profile.rimHeightIn}" existing rim`;

  els.outFinalHeight.textContent = `${profile.finalSeatHeightIn}"`;
  els.outFinalSub.textContent = `${profile.finalSeatHeightCm} cm · ${profile.adaBandNote}`;

  els.outBowl.textContent = profile.bowlShapeLabel;
  els.outBowlSub.textContent = profile.bowlShapeDetail;

  els.outSupport.textContent = profile.supportLabel;
  els.outSupportSub.textContent = profile.supportDetail;

  els.svgWrap.innerHTML = renderToiletSvg(profile);
  els.clinicalTip.textContent = `A +${profile.recommendedRiseIn}" riser brings your ${profile.rimHeightIn}" ${profile.bowlShape} toilet to ${profile.finalSeatHeightIn}" (${profile.finalSeatHeightCm} cm) — giving an estimated ~${profile.estimatedHipAngleDeg}° hip angle for a ${formatFeetInches(profile.standingHeightIn)} user. ${profile.supportDetail}`;

  const { evaluated } = evaluateToiletProducts(profile, catalog);
  renderComparisonTable(evaluated);
  renderReviewCards(evaluated);
}

async function init() {
  const parsed = parseToiletParams(window.location.search);
  if (parsed.rimHeightIn !== null) els.rimHeight.value = String(parsed.rimHeightIn);
  if (parsed.bowlLengthIn !== null) els.bowlLength.value = String(parsed.bowlLengthIn);
  if (parsed.standingHeightIn !== null) els.standingHeight.value = String(parsed.standingHeightIn);
  if (parsed.mobilityNeed) els.mobilityNeed.value = parsed.mobilityNeed;
  if (parsed.weightLbs !== null) els.weight.value = String(parsed.weightLbs);

  const res = await fetch('./data/catalog.json');
  catalog = await res.json();

  for (const el of [els.rimHeight, els.bowlLength, els.standingHeight, els.weight, els.mobilityNeed]) {
    el.addEventListener('input', update);
    el.addEventListener('change', update);
  }

  els.printBtn.addEventListener('click', () => window.print());
  els.copyLinkBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      els.copyLinkBtn.textContent = 'Link Copied!';
      setTimeout(() => {
        els.copyLinkBtn.textContent = 'Copy Sizing Link';
      }, 1800);
    } catch {
      els.copyLinkBtn.textContent = 'Copy URL from Address Bar';
    }
  });

  update();
}

for (const btn of document.querySelectorAll('.yt-facade')) {
  btn.addEventListener('click', () => {
    const id = btn.dataset.ytId;
    const title = btn.dataset.ytTitle || 'YouTube Video Guide';
    if (!id) return;
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`;
    iframe.title = title;
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
    iframe.allowFullscreen = true;
    iframe.className = 'yt-iframe';
    btn.replaceWith(iframe);
  });
}

init();
