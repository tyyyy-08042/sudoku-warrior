const Anim = (() => {
  const a = Config.anim, p = Config.pull;
  let canvas, battle;
  let push, brokenAt, brokenLayers, queued;
  let total, displayed, barFrom, barStart, entryStart, action, ending;

  // 限制进度并让位移在两端平滑减速。
  const clamp = t => Math.max(0, Math.min(1, t));
  const ease = t => t * t * (3 - 2 * t);

  // 每关按初始怪物血量初始化血条。
  function enter(count) {
    Resonance.effect=null;
    canvas = battle;
    total = displayed = barFrom = count;
    entryStart = barStart = performance.now();
    ending = action = queued = push = brokenAt = null;
  }

  // 加时只插值画面，连续使用也从当前画面开始。
  function progressAt(now) {
    const target = Game.getPullProgress();
    if (!push) return target;
    const t = clamp((now - push.start) / Config.items.pushMs);
    const progress = push.from + (target - push.from) * ease(t);
    if (t === 1) push = null;
    return progress;
  }

  // 在修改截止时间前记下旧位置。
  function pushBack() {
    const start = performance.now();
    push = { start, from: progressAt(start) };
  }

  // 滴血铅笔两格即时结算，第二刀在第一刀收招后播放。
  function strike(correct, blocked, follow) {
    if (follow) {
      queued = { ...action, start: action.start + action.duration + Config.weapons.stopMs, hit: action.hit + action.duration + Config.weapons.stopMs,
        critical: Game.critical, damage: Game.damage, target: Game.monsterHp };
      return;
    }
    queued = null;
    entryStart = null;
    const start = performance.now();
    const duration = correct ? a.attackMs : a.counterMs;
    action = { princess: !correct && Game.hitPrincess, correct, blocked, critical: correct && Game.critical, damage: Game.damage, target: Game.monsterHp, start, duration, hit: start + duration * a.contact };
    if (correct) {
      barFrom = displayed;
      barStart = action.hit;
    } else {
      if (blocked) {
        brokenAt = action.hit;
        brokenLayers = blocked;
        Hearts.block();
      }
    }
  }

  // 超时立即吞食，最后一击则先收招。
  function finish(done) {
    const won = Game.status === 'cleared' || Game.status === 'won';
    const now = performance.now();
    if (!Game.seconds) {
      queued = action = entryStart = null;
    }
    if (ending) return;
    ending = { won, eaten: !Game.seconds, done, start: action ? (queued || action).start + action.duration + (action.correct ? Config.weapons.stopMs : 0) : Math.max(now,WeaponArt.slowUntil || 0) };
  }

  // 计算冲刺、挥动、命中反馈和两次心形闪烁。
  function attack(s, now) {
    const { start, hit, correct, duration } = action;
    const t = clamp((now - start) / duration);
    const elapsed = now - hit;
    const rush = ease(clamp(t / a.contact)) - ease(clamp((t - a.retreat) / (1 - a.retreat)));
    const swing = ease(clamp((t - a.contact / 2) / a.contact)) -
      ease(clamp((t - a.retreat) / (1 - a.retreat)));
    const hurt = action.blocked ? 0 : clamp(elapsed / a.hurtMs);
    const recoil = Math.sin(Math.PI * Math.sqrt(hurt));
    // 距离缩短时收短冲刺，近身也保留小幅前冲。
    const offset = s.heroX;
    s.heroX += correct ? rush * Math.max(p.biteDashPx, a.dashPx - offset) : -recoil * a.recoilPx;
    const reach = a.counterPx - (s.final ? Config.finale.inset - Config.boss.inset : 0);
    s.enemyX = correct ? recoil * a.recoilPx : -rush * Math.max(p.biteDashPx, reach - offset);
    if (correct) s.brace *= 1 - rush;
    s.arcX = offset;
    s.lean = recoil * a.leanAngle;
    s.red = hurt > 0 && hurt < 0.65;
    if (action.princess) {
      s.heroX = offset;
      s.lean = 0;
      s.red = false;
      s.grab = rush;
      s.arcX -= 84;
    }
    s.correct = correct;
    s.critical = action.critical;
    s.swing = swing * (s.critical ? Config.crit.swing : 1);
    if (s.critical) s.jump = Config.crit.jumpPx * Math.sin(Math.PI * clamp(t / a.retreat));
    s.arc = Math.sin(Math.PI * clamp((t - a.contact / 2) / (a.retreat - a.contact / 2)));
    if (correct) {
      if (elapsed >= 0 && elapsed < a.floatMs) s.damage = elapsed / a.floatMs;
    }
    if (!correct || s.critical) {
      const shake = clamp(elapsed / a.shakeMs);
      const phase = shake * a.shakeCycles * Math.PI * 2;
      s.dx = Math.sin(phase) * (1 - shake) * a.shakePx;
      s.dy = Math.sin(phase * 1.5) * (1 - shake) * a.shakePx / 2;
    }
  }

  // 后仰蓄力、前扑、合嘴。每次咬合时鼓腮，最后单独张口吐剑。
  function eat(s, t) {
    s.eat = t;
    s.swallow = ease(clamp((t - p.inhale) / (p.swallow - p.inhale)));
    const windup = ease(clamp(t / p.inhale));
    const recover = ease(clamp((t - p.swallow) / (p.recover - p.swallow)));
    s.tilt = p.backAngle * (windup - s.swallow) - p.pounceAngle * (s.swallow - recover);
    const bite = ease(clamp((t - p.swallow) / (p.close - p.swallow)));
    const cycles = clamp((t - p.close) / (p.chew - p.close)) * p.chews;
    const open = Math.sin(Math.PI * cycles) ** 2;
    const spit = clamp((t - p.chew) / p.spitOpen);
    s.cheek = (bite - spit) * (1 - open);
    s.mouth = (s.mouth + (p.gape - s.mouth) * windup) * (1 - bite) +
      p.gape * p.chewOpen * open + Math.sin(Math.PI * spit);
    s.bubble = clamp((t - p.bubbleStart) / (1 - p.bubbleStart));
  }

  // 共用一个绘制循环，仅更新当前显示的画布。
  function frame(now) {
    if (Magic.lesson) return requestAnimationFrame(frame);
    if (canvas === battle) { Magic.advance(now); Weapons.advance(now); Feedback.clock(); }
    const s = { now: canvas === battle ? Magic.now() : now, heroX: 0, enemyX: 0, hop: 0, dx: 0, dy: 0,
      swing: 0, lean: 0, arc: 0, defeat: 0, death: 0, brace: 0, swallow: 0 };
    if (canvas === battle) {
      const progress = progressAt(now);
      s.gear = Game.lostGear || Game.gear;
      s.boss = Game.spec.boss;
      s.merchant = Game.spec.robbery;
      s.witch = Game.spec.witch;
      s.challenge = !!Game.spec.rule;
      s.final = Game.spec.final;
      s.shield = Game.shielded;
      if (brokenAt !== null) {
        if (now < brokenAt) s.shield = Math.max(s.shield, brokenLayers);
        else s.fragments = clamp((now - brokenAt) / Config.items.breakMs);
        if (s.fragments === 1) brokenAt = null;
      }
      const inset = s.final ? Config.finale.inset : s.boss ? Config.boss.inset : 0;
      s.heroX = p.startX - 80 + (p.endX - p.startX - inset) * progress;
      s.urgent = Game.seconds <= p.warningSeconds;
      s.brace = 1;
      s.mouth = 0.18 + 0.72 * progress;
      s.story = Game.status === 'lost' && StoryArt.lost || Game.story;
      if (s.story.abby === '救了' || s.story.princess === '救了' || s.story.princess === '被抓走') {
        s.heroX += Config.story.partySpace * (1-progress);
      }
      const room=Game.spec.room;
      if(room?.kind==='dark'){
        const c=Config.dungeon;
        s.glance=room.chew==null?0:Math.sin(Math.PI*clamp((s.now-room.chew)/c.glance));
        s.lightRun=room.run==null?0:Math.sin(Math.PI*clamp((s.now-room.run)/c.relight));
      }
      s.walk = s.heroX;
      if (entryStart !== null) {
        const t = clamp((now - entryStart) / a.entryMs);
        s.enemyX = (1 - ease(t)) * a.entryPx;
        const stride = s.boss ? Config.boss : a;
        s.hop = -Math.abs(Math.sin(t * Math.PI * stride.steps)) * stride.hopPx;
        if (s.boss && t === 1) {
          const u = clamp((now - entryStart - a.entryMs) / a.shakeMs);
          const wave = u * Math.PI * 2 * a.shakeCycles;
          s.dy = Math.sin(wave) * (1 - u) * stride.shakePx;
          s.dx = Math.sin(wave / 2) * (1 - u) * stride.shakePx / 2;
          if (u === 1) entryStart = null;
        }
      }
      if (queued && now >= queued.start) {
        action = queued;
        queued = null;
        barFrom = displayed;
        barStart = action.hit;
      }
      if (action) {
        if (action.correct && now>=action.hit && !action.impacted) {
          action.impacted=true;
          WeaponArt.impact(action.damage,false,true);
        }
        const hold=action.correct ? Math.min(Config.weapons.stopMs,Math.max(0,now-action.hit)) : 0;
        attack(s, now-hold);
        s.amount = action.damage;
      }
      const hp = queued ? action.target : Game.monsterHp;
      displayed = barFrom + (hp - barFrom) * ease(clamp((now - barStart) / a.barMs));
      s.bar = { total, displayed, remaining: hp };
      if (ending) {
        const t = clamp((now - ending.start) / a.fallMs);
        if (ending.eaten) eat(s, clamp((now - ending.start) / p.eatMs));
        else if (ending.won) s.defeat = t;
        else s.death = t;
        if (ending.won && t > 0 && ending.done) Shop.drop();
        s.brace *= 1 - Math.max(s.death, s.defeat, s.swallow);
      }
    }
    if (canvas === battle) {
      if (Magic.watch) {
        s.enemyX = s.hop = s.dx = s.dy = 0;
        s.mouth = Magic.mouth;
        if (s.correct) s.lean = 0;
        if (!s.correct) s.swing = s.arc = 0;
        s.red = !s.correct && s.red;
      }
      if (s.merchant) Robbery.pose(s);
      Skills.frame(s);
      if (Mobs.id) MobArt.pose(s);
      if (Magic.cast) MagicArt.pose(s, Magic.cast);
      if (Magic.skipped) s.flight = 1;
      WeaponArt.pose(s,now);
      CriticalArt.pose(s,now);
      Resonance.pose(s,now);
    }
    if (s.story && s.now - StoryArt.shiver < Config.story.trembleMs) s.heroX += 3*Math.sin(s.now/17);
    drawBattle(canvas, s);
    Hearts.heroX = s.heroX + 113;
    if (s.witch && !Game.spec.queen && !Game.spec.pack) WitchArt.reach(s.now);
    if (canvas !== battle && Endings.saved.home) EndingArt.leaf(canvas,now);
    if (canvas === battle) SkillArt.draw(s, battle);
    DungeonArt.frame(canvas===battle && Game.spec.room,s);
    if (ending?.done && !Skills.stolen && (s.eat === 1 || s.death === 1 || s.defeat === 1)) {
      ending.done();
      ending.done = null;
    }
    requestAnimationFrame(frame);
  }

  // 封面与战斗区共用待机动画。
  function init(cover, scene) {
    canvas = cover;
    battle = scene;
    requestAnimationFrame(frame);
  }

  // 魔法接管动作时收起未结束的普通攻击。
  function interrupt() {
    action = queued = entryStart = push = null;
    Magic.mouth = .18 + .72 * Game.getPullProgress();
  }

  // 入场、攻击等动作使用原生帧时间，独立平移它们的起点。
  function delay(ms) {
    if (entryStart !== null) entryStart += ms;
    if (brokenAt !== null) brokenAt += ms;
    barStart += ms;
    if (push) push.start += ms;
    for (const a of [action,queued]) if (a) {
      a.start += ms;
      a.hit += ms;
    }
  }

  return { delay, eat, cover() { canvas = document.getElementById("cover"); ending = null; }, interrupt, init, enter, strike, finish, pushBack };
})();
