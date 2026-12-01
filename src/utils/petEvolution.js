export const PET_STAGES = {
  EGG: "egg",
  BABY: "baby",
  ADULT: "adult",
};

export const BASE_MAX_EXP = 100;

export const PET_SPRITES = {
  [PET_STAGES.EGG]: require("../../assets/Sprites/MaoEgg.png"),
  [PET_STAGES.BABY]: require("../../assets/Sprites/MaoBaby.png"),
  [PET_STAGES.ADULT]: require("../../assets/Sprites/MaoAdult.png"),
};

export const PET_HEALTH_THRESHOLDS = {
  MID: 0.5,
  LOW: 0.25,
};

const PET_HEALTH_SPRITES = {
  [PET_STAGES.BABY]: {
    mid: require("../../assets/Sprites/MaoBabyMid.png"),
    low: require("../../assets/Sprites/MaoBabyLow.png"),
  },
  [PET_STAGES.ADULT]: {
    mid: require("../../assets/Sprites/MaoAdultMid.png"),
    low: require("../../assets/Sprites/MaoAdultLow.png"),
  },
};

const MAX_EXP_BY_STAGE = {
  [PET_STAGES.EGG]: BASE_MAX_EXP,
  [PET_STAGES.BABY]: Math.round(BASE_MAX_EXP * 1.5),
  [PET_STAGES.ADULT]: Math.round(BASE_MAX_EXP * 1.5 ** 2),
};

export function getPetStage(pet) {
  const stage = pet?.stage;
  return Object.prototype.hasOwnProperty.call(MAX_EXP_BY_STAGE, stage)
    ? stage
    : PET_STAGES.EGG;
}

export function getPetSprite(stage, healthRatio = 1) {
  const stageSprites = PET_HEALTH_SPRITES[stage];
  if (!stageSprites || !Number.isFinite(healthRatio)) {
    return PET_SPRITES[stage] ?? PET_SPRITES[PET_STAGES.EGG];
  }
  if (healthRatio <= PET_HEALTH_THRESHOLDS.LOW) return stageSprites.low;
  if (healthRatio <= PET_HEALTH_THRESHOLDS.MID) return stageSprites.mid;
  return PET_SPRITES[stage];
}

export function getMaxExpForStage(stage) {
  return MAX_EXP_BY_STAGE[stage] ?? BASE_MAX_EXP;
}

export function getNextPetStage(stage) {
  if (stage === PET_STAGES.EGG) return PET_STAGES.BABY;
  if (stage === PET_STAGES.BABY) return PET_STAGES.ADULT;
  return null;
}
