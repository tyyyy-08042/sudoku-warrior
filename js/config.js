const Config = {
  story: {
    min: 0, max: 10, initial: 2, dark: 2, gray: 5, bright: 9,
    changes: { compass: [2,-1,-2], princess: [2,-1], abby: [2,-1,-3], photo: [3,-3,-1] },
    levels: { 4: 'compass', 10: 'princess', 13: 'abby', 23: 'photo' },
    partySpace: 42, rescueCost: 1, eatHeal: 2, princessHeal: 1,
    openingMs: 5500, cardMs: 3700, speechMs: 2500, photoMs: 3000, resultMs: 3200,
    burnMs: 1400, captureMs: 1050, noticeMs: 2000, ambientMs: 14500, trembleMs: 550
  },
  lastLevel: 30,
  crit: { rate: .1, multiple: 2, jumpPx: 23, swing: 1.15, fontPx: 32, jitterPx: 2 },
  randomEvents: {
    chance: .5, weights: { gear: 3, food: 2, diary: 3, fallen: 1, mirror: 1, well: 1,
      merchant: 1, wall: 1, musicbox: 1, imp: 1, gambler: 1, campfire: 1 },
    sanity: { fallen: [-1,1], mirror: [1,-1], well: [2,-2], wall: [1],
      musicbox: [2,0], imp: [1,-2], campfire: [0,1], diary: [1] },
    winChance: .5, crit: .05, sword: 1, heal: 2, healthCost: 1, minHp: 2,
    sanityCost: 2, prizes: 2, penalty: 10, minSeconds: 30,
    faceMs: 500, diceMs: 750, musicMs: 1800, pageMs: 8500,
    speechEvery: 3, low: 3, high: 8, speechMs: 3000
  },
  events: { heal: 2, resultMs: 1000 },
  gear: {
    chapterSize: 10, weights: [[.7, .3, 0], [.3, .5, .2], [.1, .4, .5]],
    flameMs: 85,
    head: [{ name: '皮帽', hp: 1 }, { name: '铁盔', hp: 2 }, { name: '金盔', hp: 3 }],
    weapon: [{ name: '铁剑', rate: .1 }, { name: '利剑', rate: .2 },
      { name: '烈焰剑', rate: .2, multiple: 3 }],
    shield: [{ name: '木盾', layers: 1 }, { name: '铁盾', layers: 2 }]
  },
  finale: { scale: 1.55, zoom: 0.69, groundOffset: 9, clawAngle: 0.92, barY: -76, inset: 52, jumpPx: 27, celebrateMs: 1500 },
  maxHp: 5,
  sword: 1,
  challenge: {
    interval: 10, extra: 8, cap: 58, factor: 0.8, rush: 0.5, rage: 2, hpCap: 8,
    rules: {
      rage: ['狂暴', '填错扣 2 血'],
      seal: ['封印', '本关不能使用道具'],
      rush: ['急速', '挑战时间再减半']
    }
  },
  skills: {
    names: { fire: '喷火', chain: '锁链', steal: '偷窃' },
    normalCount: 1, bigCount: 2, bigInterval: 10, repeatAt: 1 / 2,
    finale: [
      { hp: 1, cast: ['steal', 'fire'] },
      { hp: 2 / 3, cast: ['chain'] },
      { hp: 1 / 3, cast: ['fire', 'chain'] }
    ],
    titleMs: 2000, chargeMs: 1000, gapMs: 500, castMs: 460,
    sceneOffset: 23, armClearance: 23, hoverPx: 42, grabPx: 33,
    launchMs: 180, sweepMs: 1200, retractMs: 420, igniteMs: 400, repairMs: 500,
    sparks: 20, chargeSparks: 6, smokeMs: 1250, sparkMs: 380, flickerMs: 65,
    tongues: 7, shakePx: 1.5, shakeMs: 24, lunge: .24,
    stealMs: 1200, hoverAt: .43, grabAt: .62, returnArc: 60,
    wrapAt: .65, snapMs: 480, joltMs: 180, strugglePx: 1.6, swingScale: .58,
    linkPx: 9, wraps: 3, fragments: 7,
    lean: 0.19, gape: 1.3, reach: 0.68,
    fireCount: { 6: 3, 9: 5 }, chainCount: { 6: 1, 9: 2 },
    fireMs: 8000, chainMs: 8000, returnMs: 520
  },
  flashMs: 500,
  tickMs: 100,
  items: {
    slots: 4, keys: ['Q', 'W', 'E', 'R'], choices: 3, picks: { normal: 1, boss: 2 },
    pushMs: 500, floatMs: 850, popMs: 310, staggerMs: 95,
    flyMs: 430, fadeMs: 180, pulseMs: 750, breakMs: 350,
    advanced: {
      timePlus: { id: 'timePlus', base: 'time', name: '高级沙漏', seconds: 60,
        get description() { return '倒计时 +' + this.seconds + ' 秒'; } },
      healPlus: { id: 'healPlus', base: 'heal', name: '高级药水', hp: 2, description: '恢复 2 点血量' },
      hintPlus: { id: 'hintPlus', base: 'hint', name: '高级卷轴', count: 2, description: '随机填对两格' },
      shieldPlus: { id: 'shieldPlus', base: 'shield', name: '高级护盾', limit: 2, description: '护盾补至两层' },
      sword: { id: 'sword', stat: 'sword', amount: 1, name: '剑伤害 +1', description: '本局每刀多扣 1 血' },
      heart: { id: 'heart', stat: 'maxHp', amount: 1, name: '血量上限 +1', description: '上限最多 8，同时回 1 血' },
      clock: { id: 'clock', stat: 'bonus', amount: 15, name: '每关时间 +15 秒', description: '本局后续关卡均生效' }
    },
    types: {
      time: { id: 'time', name: '加时沙漏', seconds: 30, weight: 1,
        get description() { return '倒计时 +' + this.seconds + ' 秒'; } },
      heal: { id: 'heal', name: '回血药水', hp: 1, weight: 1,
        get description() { return '恢复 ' + this.hp + ' 点血量'; } },
      hint: { id: 'hint', name: '提示卷轴', description: '随机填对一格', weight: 1 },
      shield: { id: 'shield', name: '护盾', description: '抵挡一次填错伤害', limit: 1, weight: 1 }
    }
  },
  recordMs: 650,
  correctSeconds: 2,
  boss: { interval: 5, factor: 0.8, scale: 1.3, zoom: 0.78, steps: 2, hopPx: 8, shakePx: 6, inset: 22, barY: -46, headStretch: 0.26 },
  pull: {
    startX: 80, endX: 262, warningSeconds: 10, flashMs: 600,
    lean: 0.25, struggleMs: 180, shake: 0.025, urgentShake: 0.095,
    lines: 4, urgentLines: 9, flowMs: 680, trailPx: 22,
    biteDashPx: 14,
    // 吞食时间点均按总时长的比例设置。
    eatMs: 2200, inhale: 0.19, swallow: 0.30, close: 0.36, chew: 0.78,
    backAngle: 0.22, pounceAngle: 0.46, recover: 0.44,
    gape: 2.4, mouthColor: '#7a1515', teeth: 5, headStretch: 0.42,
    chews: 3, chewOpen: 0.76, squash: 0.19, cheekPx: 14,
    crumbs: 4, crumbOffset: 21, crumbSpread: 9, crumbStart: 0.73, crumbFlight: 0.16, crumbSpin: 5,
    crumbRange: [58, 109, 72, 145], crumbLift: [26, 44, 16, 31],
    spitOpen: 0.045, swordFlight: 0.135, swordLift: 9, swordX: 264,
    swordY: 113, swordScale: 0.93, swordAngle: -2.72,
    groundY: 122, bubbleStart: 0.86, bubbleScale: 2, burpFontPx: 27, burpGap: 22, burpBaseline: 8,
    mouthX: 376, mouthY: 68
  },
  anim: {
    breathMs: 1500, breathPx: 2.4, jitterMs: 150, jitterPx: 1.3,
    entryMs: 600, entryPx: 180, steps: 3, hopPx: 5,
    attackMs: 400, counterMs: 400, contact: 0.4, retreat: 0.58,
    dashPx: 158, counterPx: 198, swordAngle: 1.2, clawAngle: 1.45,
    hurtMs: 220, recoilPx: 13, leanAngle: 0.22,
    shakeMs: 190, shakePx: 3.6, shakeCycles: 4,
    blinkMs: 140, blinks: 2, barMs: 235, floatMs: 400, risePx: 43,
    fallMs: 1000, kneelPart: 0.38, kneelPx: 16, fallSlidePx: 3,
    enemyInsetPx: 20, dropArmAngle: 1.8, dropSwordAngle: 0.5
  },
  stages: [
    { first: 1, last: 2, size: 4, rows: 2, cols: 2, min: 6, max: 8, perCell: 12 },
    { first: 3, last: 6, size: 6, rows: 2, cols: 3, min: 14, max: 20, perCell: 9 },
    { first: 7, get last() { return Config.lastLevel; }, size: 9, rows: 3, cols: 3, min: 40, max: 55,
      step: 1, perCell: 7, decay: 0.2, minimum: 2.5 }
  ],

  // 按关卡计算目标空格数和本关时限。
  difficulty(level, rule, previousHoles) {
    const stage = this.stages.find(s => level <= s.last);
    const offset = level - stage.first;
    const step = stage.step ?? (stage.max - stage.min) / (stage.last - stage.first);
    const final = level === this.lastLevel;
    const boss = final || level % this.boss.interval === 0;
    const rate = Math.max(stage.minimum ?? 0, stage.perCell - (stage.decay ?? 0) * offset);
    if (rule) {
      const c = this.challenge;
      return {
        ...this.stages.at(-1), boss: true, final: false, rule,
        holes: Math.min(c.cap, (previousHoles ?? this.difficulty(level).holes) + c.extra),
        // 挑战倍率只算一次，强化秒数在倍率之外加。
        duration(count) {
          return Math.round(count * rate * c.factor * (rule === 'rush' ? c.rush : 1));
        }
      };
    }
    return {
      ...stage, boss, final,
      holes: Math.min(stage.max, Math.round(stage.min + step * offset)),
      // 先按实际挖空数取整，再应用 Boss 倍率。
      duration(count) {
        const base = Math.round(count * rate);
        return boss ? Math.round(base * Config.boss.factor) : base;
      }
    };
  }
};
