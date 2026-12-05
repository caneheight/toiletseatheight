/**
 * Clinical occupational therapy (OT) raised toilet seat height,
 * bowl-shape detection, and armrest / safety frame sizing engine.
 */

export const VALID_MOBILITY_NEEDS = ['general-senior', 'hip-knee-replacement', 'shared-bathroom'];
export const AVAILABLE_RISES_IN = [2, 3.5, 4, 5];

function clamp(val, min, max) {
  return Math.min(max, Math.max(min, val));
}

function roundToHalf(val) {
  return Math.round(val * 2) / 2;
}

export function inchesToCm(inches) {
  return Math.round(Number(inches) * 2.54 * 10) / 10;
}

export function formatFeetInches(totalInches) {
  const rounded = Math.round(Number(totalInches) || 66);
  const feet = Math.floor(rounded / 12);
  const inches = rounded % 12;
  return `${feet}'${inches}"`;
}

export function detectBowlShape(bowlLengthIn) {
  const len = clamp(Number(bowlLengthIn) || 18.5, 15.5, 19.5);
  if (len <= 17.25) {
    return {
      shape: 'round',
      shortLabel: 'Round (~16.5")',
      detail: 'Bolt-to-front-rim length ≤ 17.25" matches a compact round bowl.',
    };
  }
  return {
    shape: 'elongated',
    shortLabel: 'Elongated (~18.5")',
    detail: 'Bolt-to-front-rim length > 17.25" matches an elongated oval bowl.',
  };
}

export function recommendAddedRiseIn({ rimHeightIn, standingHeightIn, mobilityNeed }) {
  const baseTarget = clamp(roundToHalf(standingHeightIn * 0.276), 17.0, 20.5);
  const targetSeatIn =
    mobilityNeed === 'hip-knee-replacement'
      ? clamp(roundToHalf(standingHeightIn * 0.276 + 1.5), 18.5, 21.5)
      : baseTarget;

  const rawRise = targetSeatIn - rimHeightIn;

  let rise;
  if (rawRise <= 2.4) rise = 2;
  else if (rawRise <= 3.6) rise = 3.5;
  else if (rawRise <= 4.3) rise = 4;
  else rise = 5;

  if (mobilityNeed === 'hip-knee-replacement' && rimHeightIn <= 15.5 && rise < 4) {
    rise = 4;
  }

  return { rise, targetSeatIn };
}

export function calculateToiletProfile({
  rimHeightIn = 15,
  bowlLengthIn = 18.5,
  standingHeightIn = 66,
  mobilityNeed = 'general-senior',
  weightLbs = 185,
} = {}) {
  const rim = clamp(Number(rimHeightIn) || 15, 14, 18);
  const bowlLen = clamp(Number(bowlLengthIn) || 18.5, 15.5, 19.5);
  const height = clamp(Number(standingHeightIn) || 66, 56, 78);
  const need = VALID_MOBILITY_NEEDS.includes(mobilityNeed) ? mobilityNeed : 'general-senior';
  const weight = clamp(Number(weightLbs) || 185, 70, 550);

  const bowl = detectBowlShape(bowlLen);
  const { rise: recommendedRiseIn, targetSeatIn } = recommendAddedRiseIn({
    rimHeightIn: rim,
    standingHeightIn: height,
    mobilityNeed: need,
  });

  const finalSeatHeightIn = Math.round((rim + recommendedRiseIn) * 10) / 10;
  const finalSeatHeightCm = inchesToCm(finalSeatHeightIn);
  const poplitealIn = height * 0.272;
  const estimatedHipAngleDeg = Math.round(clamp(90 + (finalSeatHeightIn - poplitealIn) * 4.5, 78, 112));

  let adaBandNote = 'Inside ADA 17"–19" comfort band';
  if (finalSeatHeightIn > 19 && need === 'hip-knee-replacement') {
    adaBandNote = 'Elevated >19" for post-op >90° hip angle';
  } else if (finalSeatHeightIn > 19.5 && height >= 70) {
    adaBandNote = 'Tall-user clearance above 19" ADA band';
  } else if (finalSeatHeightIn > 19.5) {
    adaBandNote = 'Above 19" — verify heels rest flat on floor';
  }

  const needsBariatricFrame = weight > 350;
  const needsHeavyDuty = weight > 300;
  const needsHinged = need === 'shared-bathroom';
  const armsRecommended = need === 'hip-knee-replacement' || needsHeavyDuty;

  let supportLabel = 'Optional Removable Arms';
  let supportDetail = 'Removable padded arms assist knee comfort; hinged risers suit shared baths.';

  if (needsBariatricFrame) {
    supportLabel = '520 lb Stand-Alone Safety Frame';
    supportDetail = `Weight (${weight} lbs) exceeds standard 300–350 lb clamp-on risers; pair a heavy-duty floor frame with a 1,000 lb bolted hinged riser.`;
  } else if (need === 'hip-knee-replacement') {
    supportLabel = 'Locking Arms or Safety Frame';
    supportDetail = 'Required for safe upper-body push-off while maintaining a >90° hip flexion angle.';
  } else if (need === 'shared-bathroom') {
    supportLabel = 'Hinged Lift-Up Seat';
    supportDetail = 'Bolts under the existing toilet seat and lifts up like normal for everyone else in the household.';
  } else if (needsHeavyDuty) {
    supportLabel = '350+ lb Wide Arms / Frame';
    supportDetail = `Choose a 350 lb locking riser or 520 lb stand-alone frame for extra lateral stability at ${weight} lbs.`;
  }

  return {
    rimHeightIn: rim,
    bowlLengthIn: bowlLen,
    standingHeightIn: height,
    mobilityNeed: need,
    weightLbs: weight,
    bowlShape: bowl.shape,
    bowlShapeLabel: bowl.shortLabel,
    bowlShapeDetail: bowl.detail,
    targetSeatIdealIn: targetSeatIn,
    recommendedRiseIn,
    finalSeatHeightIn,
    finalSeatHeightCm,
    adaBandNote,
    estimatedHipAngleDeg,
    armsRecommended,
    needsBariatricFrame,
    needsHeavyDuty,
    needsHinged,
    supportLabel,
    supportDetail,
  };
}

export function serializeToiletParams({
  rimHeightIn,
  bowlLengthIn,
  standingHeightIn,
  mobilityNeed,
  weightLbs,
}) {
  const params = new URLSearchParams();
  params.set('rim', String(rimHeightIn));
  params.set('bowl', String(bowlLengthIn));
  params.set('h', String(standingHeightIn));
  params.set('need', mobilityNeed);
  params.set('lb', String(weightLbs));
  return params.toString();
}

export function parseToiletParams(searchString) {
  const params = new URLSearchParams(searchString || '');
  const rim = Number(params.get('rim'));
  const bowl = Number(params.get('bowl'));
  const h = Number(params.get('h'));
  const lb = Number(params.get('lb'));
  const need = params.get('need');

  return {
    rimHeightIn: Number.isFinite(rim) && rim >= 14 && rim <= 18 ? rim : null,
    bowlLengthIn: Number.isFinite(bowl) && bowl >= 15.5 && bowl <= 19.5 ? bowl : null,
    standingHeightIn: Number.isFinite(h) && h >= 56 && h <= 78 ? h : null,
    mobilityNeed: VALID_MOBILITY_NEEDS.includes(need || '') ? need : null,
    weightLbs: Number.isFinite(lb) && lb >= 70 && lb <= 550 ? lb : null,
  };
}

export function evaluateToiletProducts(profile, catalog) {
  const verdictRank = { 'best-fit': 0, 'check-note': 1, mismatch: 2 };
  const verdictLabels = {
    'best-fit': 'BEST FIT',
    'check-note': 'CHECK NOTE',
    mismatch: 'MISMATCH',
  };

  const evaluated = catalog.map((item) => {
    const failures = [];
    const warnings = [];
    const finalHeightWithUnit =
      item.riseIn > 0 ? Math.round((profile.rimHeightIn + item.riseIn) * 10) / 10 : profile.rimHeightIn;

    if (profile.weightLbs > item.weightCapacityLbs) {
      failures.push(
        `User weight (${profile.weightLbs} lbs) exceeds ${item.weightCapacityLbs} lb rated capacity.`
      );
    }

    if (item.category === 'riser') {
      if (!item.bowlShapes.includes(profile.bowlShape)) {
        failures.push(
          `Not sized for your detected ${profile.bowlShapeLabel} bowl.`
        );
      }

      const riseDiff = Math.abs(item.riseIn - profile.recommendedRiseIn);
      const warnTolerance = profile.needsBariatricFrame && item.weightCapacityLbs >= 500 ? 1.0 : 0.75;

      if (profile.mobilityNeed === 'hip-knee-replacement' && item.riseIn < 3.5) {
        failures.push(
          `${item.riseIn}" lift falls short of the 4"–5" elevation typically needed to protect a >90° post-op hip angle.`
        );
      } else if (finalHeightWithUnit > 21.5 && profile.standingHeightIn < 70) {
        failures.push(
          `Adding ${item.riseIn}" to a ${profile.rimHeightIn}" toilet yields ${finalHeightWithUnit}" — likely too tall for feet to rest flat.`
        );
      } else if (riseDiff > 1.5) {
        failures.push(
          `${item.riseIn}" lift differs significantly from your ${profile.recommendedRiseIn}" target rise.`
        );
      } else if (riseDiff > warnTolerance) {
        warnings.push(
          `Adds ${item.riseIn}" (final height ${finalHeightWithUnit}") vs. your ${profile.recommendedRiseIn}" recommended rise.`
        );
      }

      if (profile.mobilityNeed === 'hip-knee-replacement' && !item.hasArms) {
        warnings.push(
          'No integrated armrests — pair with a stand-alone toilet safety rail frame for post-op push-off.'
        );
      }

      if (profile.mobilityNeed === 'shared-bathroom' && item.installType !== 'hinged') {
        warnings.push(
          'Clamp-on seat does not hinge up with your regular toilet seat; hinged models are easier in shared family baths.'
        );
      }

      if (item.variantSelectRequired) {
        warnings.push(
          `Select the ${profile.bowlShape === 'round' ? 'Round' : 'Elongated'} SKU variant to match your ${profile.bowlLengthIn}" bowl.`
        );
      }
    } else if (item.category === 'frame') {
      if (profile.weightLbs <= item.weightCapacityLbs) {
        if (!profile.armsRecommended) {
          warnings.push(
            `Provides ${item.weightCapacityLbs} lb push-off armrests without adding seat height — pair with a ${profile.recommendedRiseIn}" riser if you want both.`
          );
        }
      }
    } else if (item.category === 'accessory') {
      if (profile.mobilityNeed !== 'shared-bathroom' && profile.mobilityNeed !== 'hip-knee-replacement') {
        warnings.push(
          'Optional hands-free hygiene upgrade — installs cleanly under bolted hinged risers; confirm clearance with clamp-on models.'
        );
      }
    }

    let verdict = 'best-fit';
    if (failures.length > 0) verdict = 'mismatch';
    else if (
      warnings.filter((w) => !w.startsWith('Select the ')).length > 0
    ) {
      verdict = 'check-note';
    }

    const fitNotes = [...failures, ...warnings];
    const primaryBonus =
      (profile.needsHinged && item.installType === 'hinged') ||
      (profile.mobilityNeed === 'hip-knee-replacement' && (item.hasArms || item.category === 'frame')) ||
      (profile.needsBariatricFrame && item.weightCapacityLbs >= 500)
        ? 0
        : 1;

    return {
      item,
      verdict,
      verdictLabel: verdictLabels[verdict],
      failures,
      warnings,
      fitNotes,
      finalHeightWithUnit,
      primaryBonus,
      riseGap: item.riseIn > 0 ? Math.abs(item.riseIn - profile.recommendedRiseIn) : 2.5,
    };
  });

  evaluated.sort((a, b) => {
    if (verdictRank[a.verdict] !== verdictRank[b.verdict]) {
      return verdictRank[a.verdict] - verdictRank[b.verdict];
    }
    if (a.primaryBonus !== b.primaryBonus) return a.primaryBonus - b.primaryBonus;
    if (a.item.category === 'accessory' && b.item.category !== 'accessory') return 1;
    if (b.item.category === 'accessory' && a.item.category !== 'accessory') return -1;
    return a.riseGap - b.riseGap;
  });

  return { evaluated };
}
