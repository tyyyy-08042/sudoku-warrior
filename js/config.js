const Config = {
  handFont:getComputedStyle(document.documentElement).getPropertyValue('--hand').trim(),
  touch:{hold:350, linger:1500, drift:10},
  simulateTouch:new URLSearchParams(location.search).get('touch')==='1',
  phone:matchMedia('(max-width:600px) and (orientation:portrait)'),
  // 模拟触摸时连封面、经典模式和声音偏好也与真实记录隔离。
  get storage() {
    return this.simulateTouch ? {getItem:()=>null,setItem(){},removeItem(){}} : localStorage;
  },
  classic: { holes: {easy:36, normal:44, hard:50}, delay:1000 },
  sound: {
    score:{gain:.94,fade:.48,blend:.32},
    music:.5, effects:.7, voices:112, musicVoices:400, moon:348, storm:154, finalSpeed:1.08, ahead:.33, poll:40, fade:.3, repeat:.085,
    tempo:{营火:62,"营火·第二夜":54,封面:120,商店:78,回家:88,照片:88,八音盒:96,拆掉它:96,引路人:96,守门人:96,头奖:212},
    waltz:172, rush:1.28, lowTime:.25, jackpot:4
  },
  rewards: {
    rates:[.35,.45,.50], lastSlotFactor:.4, pity:2, missGold:4,
    ordinary:8, magic:15, gift:5,
    label(amount) { return '不要，换 '+amount+' 金币'; }
  },
  hearts: { flight:700, gap:150, breakMs:600, pulse:1150, bounce:440, flash:320 },
  slot: {
    odds:{777:8,coin:12,heart:12,bomb:10,skull:10,pair:33,none:15},
    price:20, pulls:3, kick:15, sanity:1, heal:2,
    prizes:{777:150,coin:40,skull:20,pair:10},
    stop:[700,1210,1700], suspense:840, shower:3000, coins:240
  },
  lake: {level:10, silver:60, sanity:1, transform:1050, fakeChance:.5, lineChance:.2,
    horns:40000, flash:300, silence:1000, boss:12, hp:1.15, prize:80,
    even:[2,4,6,8], need:4, period:20000, warning:5000},
  dungeon:{
    rooms:{13:'trap',14:'crack',15:'link',16:'bet',17:'dark',18:'king'},
    traps:4, release:3, double:2, cost:1, cracks:3, hits:3, collapse:10000, seconds:5,
    pairs:2, link:8000, multiple:5, boxes:3, chestGold:30, coins:3, limit:5, coinGold:15,
    lights:4, fade:15000, get bite(){return Config.mode==='normal'?22000:15000;}, whisper:.35, glance:1150, relight:1300, deal:1450, middle:.7, last:.35, revealMs:8000
  },
  wolf:{first:7, win:40, second:20, leave:15, loss:1, sanity:1, penalty:2,
    holes:9, questions:2, reveal:2, nightMs:1550, crackle:[.4,1.5],
    stage:[12,18], hp:[6,8], gold:80, interval:14000, faster:.78, warn:2800, leap:420, echo:2},
  witch: {
    odds:{candy:15,gold:12,bottle:8,hand:17,foot:17,eye:13,shadow:10,death:8},
    first:7, spin:3100, dark:1000, closeup:680, farewell:2300, limbMs:900,
    goldMin:35, goldMax:100, fallback:90, cost:2, footGold:100, penalty:10,
    eyeCost:1, crit:.2, levels:3, sanity:3, gift:50, loot:100, heal:1,
    fights:[[30,.8,78],[36,.8,84]], drain:15000, easy:20000, reach:7000, shake:5000,
    interval:20000, warn:1000, pot:20000, effect:10000, double:2, chew:1250
  },
  endings: {
    home: 8, rampage: 3, keeper: 7, typeMs: 95, waitMs: 5000, silentMs: 3000,
    fadeMs: 650, motionMs: 3400, toastMs: 3000, crits: 5, challenges: 2, fastSeconds: 1800
  },
  ferry: {memory:200, flowers:30, sanity:2},
  shop: {
    levels: [7,13], gold: [7,25], timeGold: 3, counterGold: 2,
    count: [3,2], weaponPrice: 30, minWeapons: 2, prices: [25,60,120], resale: [10,22,60], gear: [40,60,85], half: .5,
    supply:16, expand:80, refresh:20, upgrade:100,
    // 每件遗物本局仅能强化一次。
    boosts:{
      eraser:'每关可擦掉前两次错误', pencil:'每关多用一次铅笔',
      mask:'每关首次手填正确获得一层护盾', dice:'掷出 1 点时改为增加时间',
      necklace:'每关前两次暴击都追加伤害', get piggy(){return '每场常规战斗额外多得 '+Config.shop.extraGold+' 金币';}
    },
    extraGold:5,
    pawn: [40,60], healthCost: 1, minHp: 2, sanityCost: 2,
    bargains: [
      {size:4,rows:2,cols:2,holes:8,steps:2},
      {size:6,rows:2,cols:3,holes:17,steps:2},
      {size:6,rows:2,cols:3,holes:19,steps:3}
    ],
    bargainMs: 20000, discount: 70, markup: 120, coinMs: 760, coins: 5, farewellMs: 850,
    seconds: [70,78,82], holes: [28,34,38], ratio: .75, interval: 15000, warning: 1000,
    heal: 3, smash: 8, floor: 5, self: 5, steal: 10, weakenMs: 10000,
    loot: 50, sanity: 5, revealMs: 3000
  },
  relics: {
    types: {
      necklace: ['狼牙项链',110,'每关首次暴击额外造成一次相同伤害'],
      dice: ['幸运骰子',120,'每关掷一次，点数决定命运','D'],
      eraser: ['橡皮擦',110,'每关第一次填错不受惩罚'],
      get pencil() {
        const {cost,cells,uses} = Config.relics;
        return ['滴血的铅笔',110,'耗 '+cost+' 血填对 '+cells+' 格，每关 '+uses+' 次','F'];
      },
      get piggy() {
        const [mob,boss] = Config.relics.piggy;
        return ['存钱罐',40,'小怪多得 '+mob+' 金币，Boss 多得 '+boss];
      },
      get mask() { return ['无脸面具',110,'开局冻结至首次填数或用道具，最多 '+Config.relics.maskMs/1000+' 秒']; }
    },
    piggy: [5,10], maskMs: 60000, rollMs: 1200, spinMs: 75, sides: 6,
    loss: 10, gain: 15, heal: 1, shield: 1, sword: 2, fraction: .5,
    uses: 2, cells: 2, cost: 1
  },
  story: {
    min: 0, max: 10, initial: 2, dark: 2, gray: 5, bright: 9,
    changes: { compass: [2,-1,-2], princess: [2,-1], abby: [2,-1,-3], photo: [3,-3,-1] },
    levels: { 6: 'princess' },
    partySpace: 42, rescueCost: 1, rescueMin: 2, refuseHp: 2, eatHp: 1, photoHp: 1, photoCrit: .1, lightSeconds: 10,
    guard: { jumpPx: 42, biteAt: .9, tilt: .15, shake: 50 },
    guideMs: 20000, guideUses: 2, spinMs: 105, glow: 12, princessHeal: 1,
    openingMs: 5500, cardMs: 3700, speechMs: 2500, photoMs: 3000, resultMs: 3200,
    burnMs: 1400, captureMs: 1050, noticeMs: 2000, ambientMs: 14500, trembleMs: 550
  },
  chapterSize: 6,
  // 主线关数由逐关配置决定。
  get firstLevel() { return 1; },
  get lastLevel() { return this.stages.length; },
  // 章节号从一开始，供剧情、纸面、掉落和信息栏共用。
  chapter(level) { return Math.floor((level - this.firstLevel) / this.chapterSize) + 1; },
  crit: { rate: .1, multiple: 2, jumpPx: 23, swing: 1.15, fontPx: 32, jitterPx: 2 },
  saveMs: 5000,
  randomEvents: {
    repeat: .35, reroll: .65, storyPools: {compass:[1,2,4],abby:[8],photo:[14,16]},
    weights: { slot:1, witch:1, werewolf:1, gear: 1.5, food: 1.5, diary: 2, fallen: 1, mirror: 1, well: 1,
      wall: 1, musicbox: 1, imp: 1, gambler: 1, campfire: 1 },
    sanity: { fallen: [-1,1], mirror: [1,-1], well: [2,-2], wall: [1],
      musicbox: [2,-1], imp: [1,-2], campfire: [0,1], diary: [1] },
    winChance: .5, crit: .05, shield: 1, wallSeconds: 10, heal: 2,
    prizes: 2, penalty: 10, minSeconds: 30,
    faceMs: 500, diceMs: 750, musicMs: 1800, pageMs: 8500,
    speechEvery: 2, low: 3, high: 8, speechMs: 3000
  },
  events: { nextSeconds: 15, smallHeal: 1, heal: 2, resultMs: 1000 },
  gear: {
    weights: [[.45,.45,.1],[.15,.55,.3],[0,.4,.6]],
    flameMs: 85,
    head: [{ name: '皮帽', hp: 1 }, { name: '铁盔', hp: 2 }, { name: '金盔', hp: 3 }],
    weapon: [{ name: '铁剑', rate: .1 }, { name: '利剑', rate: .2 },
      { name: '烈焰剑', rate: .2, multiple: 2.5 }, {name:'湖中金剑', rate:.3, multiple:2.5, power:1.25 }],
    shield: [{ name: '木盾', layers: 1 }, { name: '铁盾', layers: 2 }]
  },
  finale: { scale: 1.55, zoom: 0.69, groundOffset: 9, clawAngle: 0.92, barY: -76, inset: 52 },
  maxHp: 5,
  sword: 1, swordCap: 2,
  challenge: {
    holes: [26, 40], seconds: [72, 84], rush: 0.8, rage: 2, hpCap: 8,
    rules: {
      rage: ['狂暴', '填错扣 2 血'],
      seal: ['封印', '本关不能使用道具'],
      rush: ['急速', '挑战时间更短']
    }
  },
  skills: {
    names: { fire: '喷火', chain: '锁链', steal: '偷窃' },
    normalCount: 1, bigCount: 2, repeatAt: 1 / 2,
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
  magic: {
    choices: 3, fraction: .5, damage: .5, watchMs: 120000, warningMs: 10000,
    duration: { quill: 1200, blade: 1150, wings: 1500, phoenix: 2000 },
    impact: .52, jumpPx: 39, flyPx: 600, liftPx: 95, burst: .42,
    slashX: 148, swing: .16, shakePx: 8, shakeMs: 190, spread: .14,
    flightScale: .42, flapCount: 3, rise: .45, noticeMs: 2000,
    glow: '#c599ff', ink: '#7842ba', popMs: 240,
    types: {
      get quill() { return ['魔法羽毛笔', '随机填对 '+Config.magic.fraction*100+'% 空格，每格造成 '+Config.magic.damage+' 点伤害']; },
      blade: ['斩魔大刀', '造成怪物最大血量一半的伤害'],
      wings: ['天使之翼', '飞过普通关，放弃奖励和随机事件'],
      get watch() { return ['时停怀表', '停止时间和怪物行动 '+Config.magic.watchMs/1000+' 秒，仍可填数']; },
      phoenix: ['凤凰羽毛', '阵亡时自动使用，恢复一半血量或时间']
    }
  },
  items: {
    slots: 4, keys: ['Q', 'W', 'E', 'R', 'Y', 'U'], choices: 3,
    pushMs: 500, floatMs: 850, popMs: 310, staggerMs: 95,
    flyMs: 430, fadeMs: 180, pulseMs: 750, breakMs: 350,
    advanced: {
      timePlus: { id: 'timePlus', base: 'time', name: '高级沙漏', seconds: 60,
        get description() { return '倒计时 +' + this.seconds + ' 秒'; } },
      healPlus: { id: 'healPlus', base: 'heal', name: '高级药水', hp: 2, get description() { return '恢复 '+this.hp+' 点血量'; } },
      aim2: { id:'aim2', base:'aim', weapon:true, name:'双重准星', description:'依次选两个数字，全部填好' },
      arrow2: { id:'arrow2', base:'arrow', weapon:true, name:'十字箭', description:'选一格，横竖各射穿最多 4 格' },
      bomb2: { id:'bomb2', base:'bomb', weapon:true, name:'连环炸弹', description:'炸开一宫，再随机炸开另一宫' },
      sword: { id: 'sword', stat: 'sword', amount: .5, name: '剑伤害 +0.5', get description() { return '本局每刀多扣 '+this.amount+' 血'; } },
      heart: { id: 'heart', stat: 'maxHp', amount: 1, name: '血量上限 +1', get description() { return '上限最多 '+Config.challenge.hpCap+'，同时回 '+this.amount+' 血'; } },
      clock: { id: 'clock', stat: 'bonus', amount: 15, name: '每关时间 +15 秒', description: '本局后续关卡均生效' }
    },
    types: {
      time: { id: 'time', name: '加时沙漏', seconds: 30, weight: 1,
        get description() { return '倒计时 +' + this.seconds + ' 秒'; } },
      heal: { id: 'heal', name: '回血药水', hp: 1, weight: 1,
        get description() { return '恢复 ' + this.hp + ' 点血量'; } },
      aim: { id:'aim', weapon:true, weight:2, name:'准星', description:'选一个数字，全部填好' },
      reflect: { id:'reflect', weapon:true, weight:2, name:'反弹盾', description:'挡一次填错，反弹最大血量的 15%（至少 2）' },
      fang: { id:'fang', weapon:true, weight:2, name:'獠牙', description:'本关接下来 5 次手填伤害翻倍，前 2 格各回 1 血' },
      arrow: { id:'arrow', weapon:true, weight:2, name:'穿云箭', description:'靠左右边选行，上下边选列，最多填 4 格' },
      bomb: { id:'bomb', weapon:true, weight:2, name:'炸弹', description:'炸开一个宫格，全部填好' },
      steal: { id:'steal', weapon:true, weight:2, name:'妙手', description:'取消出招并定住怪物 20 秒，倒计时 +20 秒' }
    }
  },
  recordMs: 650,
  correctSeconds: [2,1],
  feedback: { warn:20, danger:10, scale:1.3, shade:.32, fade:500, critical:1200, dropsFrom:4 },
  surge: { charge:400, burst:300, after:800, invert:60, duration:6000, multiplier:1.5 },
  // 共鸣按基础剑伤追加，不重复乘装备、暴击、连击。单独完成一行或一列追加固定伤害。
  resonance: {line:1, digit:1, extra:[0,0,2,5,8], waveMs:300, stepMs:26,
    duration:[570,600,750,900,1060], impactMs:230, jump:26, shake:4},
  combo: { spark:3, flame:5, limit:10, multiplier:1.5, bolts:2 },
  weapons: {
    drops:{imp:'aim',shield:'reflect',bat:'fang',archer:'arrow',bomb:'bomb',thief:'steal'},
    arrowLimit:4, reflectRate:.15, minimum:2, fangHits:5, healHits:2, fangFactor:2, stealSeconds:20,
    stepMs:80, windupMs:190, maxMs:1500, stopMs:50, slowMs:400, noticeMs:3000,
    burstMs:340, tallyMs:530, totalMs:660, liftMs:620
  },
  boss: { interval: 3, scale: 1.3, zoom: 0.78, steps: 2, hopPx: 8, shakePx: 6, inset: 22, barY: -46, headStretch: 0.26 },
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
    shieldScale: 1.2, breathMs: 1500, breathPx: 2.4, jitterMs: 150, jitterPx: 1.3,
    entryMs: 600, entryPx: 180, steps: 3, hopPx: 5,
    attackMs: 400, counterMs: 400, contact: 0.4, retreat: 0.58,
    dashPx: 158, counterPx: 198, swordAngle: 1.2, clawAngle: 1.45,
    hurtMs: 220, recoilPx: 13, leanAngle: 0.22,
    shakeMs: 190, shakePx: 3.6, shakeCycles: 4,
    blinkMs: 140, blinks: 2, barMs: 235, floatMs: 400, risePx: 43,
    fallMs: 1000, kneelPart: 0.38, kneelPx: 16, fallSlidePx: 3,
    enemyInsetPx: 20, dropArmAngle: 1.8, dropSwordAngle: 0.5
  },
  modes: { easy: ['轻松',1.6,1.43,.68], normal: ['普通',1.62,1.28,1.3], hard: ['困难',1.6,1.22,1.22] },
  mode: 'normal',
  helpDelay: 500, demoMs: 3600, tipDelay: 100, wrongDamage: 1,
  hard: { firstMs:5000, gap:.7, reaction:.75, drop:.6, pity:3 },
  pace: {
    initial:{used:1.6,ref:1}, min:.3, max:4, floor:20, keep:.8, cap:2.5, minimum:4,
    perCell:[4.5,5.8,5.5,4.9,5.1,5.8,7.8,7.9,7.5,7.8,7.6,7.9,7.9,8,8,8.3,8.6,9],
    ratio() {
      const {used,ref}=Game.pace || this.initial;
      return Math.min(this.max,Math.max(this.min,used/ref));
    }
  },
  scaleTime(seconds) {
    const [,slack,slow,fast]=this.modes[this.mode], q=this.pace.ratio();
    return Math.max(this.pace.floor,Math.round(seconds*q**(q>1?slow:fast)*slack));
  },
  stages: [
    { size: 4, rows: 2, cols: 2, holes: 6, seconds: 21 }, // 1
    { size: 6, rows: 2, cols: 3, holes: 10, seconds: 29 }, // 2
    { size: 6, rows: 2, cols: 3, holes: 12, seconds: 35 }, // 3
    { size: 6, rows: 2, cols: 3, holes: 13, seconds: 32 }, // 4
    { size: 6, rows: 2, cols: 3, holes: 14, seconds: 32 }, // 5
    { size: 6, rows: 2, cols: 3, holes: 16, seconds: 40 }, // 6
    { size: 9, rows: 3, cols: 3, holes: 24, seconds: 63 }, // 7
    { size: 9, rows: 3, cols: 3, holes: 26, seconds: 69 }, // 8
    { size: 9, rows: 3, cols: 3, holes: 28, seconds: 72 }, // 9
    { size: 9, rows: 3, cols: 3, holes: 29, seconds: 68 }, // 10
    { size: 9, rows: 3, cols: 3, holes: 30, seconds: 73 }, // 11
    { size: 9, rows: 3, cols: 3, holes: 32, seconds: 76 }, // 12
    { size: 9, rows: 3, cols: 3, holes: 34, seconds: 77 }, // 13
    { size: 9, rows: 3, cols: 3, holes: 36, seconds: 77 }, // 14
    { size: 9, rows: 3, cols: 3, holes: 37, seconds: 77 }, // 15
    { size: 9, rows: 3, cols: 3, holes: 38, seconds: 81 }, // 16
    { size: 9, rows: 3, cols: 3, holes: 40, seconds: 81 }, // 17
    { size: 9, rows: 3, cols: 3, holes: 42, seconds: 92 }, // 18
  ],
  hpRatio: [.7,.75,.75],
  // 主线无装备也可清盘取胜。自动填格独立结算，不继承剑击倍率。
  battle: {
    hp:[5,8,10,12,14,19,25,29,34,37,40,48,48,54,60,66,72,95],
    weapon:1, bolt:2, minSecondsPerHole:1.55
  },
  mobs: {
    randomPools: [
      { levels: [11], exclude: ['thief'] },
      { levels: [13, 14, 16, 17], exclude: [] }
    ],
    types: {
      imp: [2, '小鬼'],
      shield: [4, '盾兵'],
      bat: [5, '吸血蝠'],
      archer: [7, '弓箭手'],
      bomb: [8, '炸弹怪'],
      thief: [10, '小偷']
    },
    firstMs: 8000, gapMs: [18000,12000], windupMs: 1000, retryMs: 3000,
    limitMs: { 6: 20000, 9: 25000 }, flashMs: 5000, blinkMs: 420,
    // 普通主线中，箭矢由护盾或生命承受。
    arrowCost:1,
    arrowHitsHp(id) { return id==='archer' && Config.mode==='normal' && !Game.spec?.rule; },
    multiplier: 2, reward: 3, penalty: [4,8], floor: 5, half: .5,
    biteMs: { 6: 24000, 9: 30000 }, biteLimit: [1,2], bitePenalty: 3, biteWarning: 5000, heal: 1, minLine: 2,
    bombMultiplier: 3, burnCount: 4, burnMs: 6000,
    minTime: 40, loot: 15, chaseMs: 30000, streak: 3,
    effectMs: 850, flightMs: 420, wingMs: 330, pullPx: 20
  },

  // 普通主线单独调节。解题较快时平滑收紧时间保底。
  normalBalance: {
    bonus:[0,0,0,1,1,2,2,2,3,3],
    extra:{17:.11,18:.22}, threshold:.52, span:.22, reduction:.72
  },
  // 使用独立的挑战表，急速与难度一起取整。
  difficulty(level, rule, sideBattle=false) {
    const c = this.challenge, index = this.chapter(level)-1;
    const stage = rule ? this.stages.at(-1) : this.stages[level-1];
    const holes = rule ? c.holes[index] ?? c.holes[0] : stage.holes;
    const seconds = rule ? (c.seconds[index] ?? c.seconds[0]) * (rule === 'rush' ? c.rush : 1) : stage.seconds;
    const normal = !sideBattle && !rule && this.mode==='normal', b=this.normalBalance;
    const fast = normal ? Math.max(0,Math.min(1,(b.threshold-this.pace.ratio())/b.span)) : 0;
    const extra = normal ? (b.extra[level] || 0)*(1-fast) : 0;
    const duration = Math.max(this.scaleTime(seconds*(1+extra)),rule || this.mode==='hard' ? 0 :
      Math.ceil(holes*(this.battle.minSecondsPerHole-fast*b.reduction)));
    const final = !rule && level === this.lastLevel;
    return {
      ...stage, seconds: duration, holes, rule, final,
      boss: !!rule || final || level % this.boss.interval === 0,
      initial: rule ? Math.ceil(holes * this.hpRatio[Math.min(2,index+1)]) : this.battle.hp[level-1]+(normal ? b.bonus[level-1] || 0 : 0),
      duration() { return duration; }
    };
  }
};

// 流派遗物的条件、价格与伤害共用一份配置，避免卡面和实际结算不一致。
Config.builds={
  rewards:[6,12], choices:3, price:100, boost:1, echo:[0,0,2,5], cross:1, shopChance:.5,
  duration:940,
  schools:{
    reap:['收割','#98361c','把收尾的格子留到一起。'],
    number:['数字','#3b559a','先看看有哪些数字可以接着填。'],
    chain:['连击','#804083','稳住节奏，别让失误打断连击。'],
    zone:['区域','#176753','在不同的宫之间规划路线。']
  },
  // 每派第一件为开局候选。第四列为触发伤害。
  items:{
    sickle:['reap','弯月镰','累计完成两组行、列或宫',2],
    crosscut:['reap','十字剑','打出双斩或更高共鸣',2],
    sheaf:['reap','麦穗结','连续两次手填都完成行、列或宫',1],
    scales:['number','天平','连续三格奇偶交替',2],
    twins:['number','双子戒','相邻两次手填数字相同',2],
    album:['number','集字册','集齐四种不同的手填数字',2],
    whetstone:['chain','磨刀石','每连续填对五格',2],
    rhythm:['chain','节拍器','每连续填对三格',1],
    sparkpin:['chain','引雷针','手填触发十连击',4],
    compass:['zone','罗盘','连续三次手填分属不同宫',2],
    anchor:['zone','铁锚','相邻两次手填位于同一宫',1],
    border:['zone','巡城灯','累计手填三个棋盘边缘格',2]
  }
};
for(const [id,[school,name,when,power]] of Object.entries(Config.builds.items)){
  Config.relics.types[id]=[name,Config.builds.price,'手填 · '+when+'，追加 '+power+' 伤害'];
  Config.shop.boosts[id]='每次触发额外 +'+Config.builds.boost+' 伤害';
}
