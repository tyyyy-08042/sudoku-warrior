// 机关只属于主线战斗。所有位置、倒计时、待发奖励跟随 spec 存档。
const Dungeon={
  c:Config.dungeon,
  start(){
    const {spec,level,board}=Game,c=this.c;
    if(!c.rooms[level]||spec.rule||spec.witch||spec.robbery)return;
    const empty=board.flatMap((d,i)=>d?[]:[i]);
    const d=spec.room={kind:c.rooms[level],traps:[],links:[],cracks:[],boxes:[],coins:[],steps:0,phase:1};
    const pick=(a,n)=>Skills.sample([...a],n);
    const moves=Sudoku.findable(board,spec).map(m=>m.i);
    if(d.kind==='trap'||spec.final)d.traps=pick(empty.filter(i=>!moves.slice(0,c.release).includes(i)),c.traps);
    if(d.kind==='crack'){
      const candidates=empty.filter(i=>this.neighbors(i).filter(j=>!board[j]).length>=c.hits);
      const chosen=pick(candidates,c.cracks);
      chosen.push(...pick(empty.filter(i=>!chosen.includes(i)),c.cracks-chosen.length));
      d.cracks=chosen.map(i=>({i,hits:0}));
    }
    if(d.kind==='link')this.pairs(d);
    if(d.kind==='bet'){
      // 在副本中按确定格顺序抽取，保证不会出现先开后面的箱子才能推理前一个的情况。
      const copy=board.slice();
      for(let j=0;j<c.coins+c.boxes;j++){
        const [m]=Skills.sample(Sudoku.findable(copy,spec),1);
        if(!m)break;
        (j<c.coins?d.coins:d.boxes).push(m.i);
        copy[m.i]=m.digit;
      }
      d.opened=d.taken=0;d.dealt=Magic.now();
    }
    if(d.kind==='dark'){
      d.mouth=pick(moves,1)[0];
      d.food=[];d.lights=c.lights;
      d.fade=Magic.now()+c.fade;d.bite=Magic.now()+c.bite;
    }
  },
  neighbors(i){
    return [i-9,i+9,i-1,i+1].filter(j=>j>=0&&j<81&&(Math.abs(i-j)===9||Math.floor(i/9)===Math.floor(j/9)));
  },
  pairs(d){
    const free=i=>!d.traps.includes(i)&&Skills.open(i);
    const moves=Sudoku.findable(Game.board,Game.spec).map(m=>m.i).filter(free);
    const n=this.c.pairs*2, pool=Skills.sample(moves,n);
    pool.push(...Skills.sample(Skills.empty().filter(i=>free(i)&&!pool.includes(i)),n-pool.length));
    while(pool.length>=2)d.links.push({cells:pool.splice(0,2)});
  },
  // 锁箱和塌陷地砖不能由自动填写越过。
  blocked(i){
    const d=Game.spec.room;
    return d&&(d.boxes.indexOf(i)>d.opened || d.cracks.some(x=>x.i===i&&x.until>Magic.now()));
  },
  wrong(i){return Game.spec.room?.coins.includes(i)?this.c.double:1;},
  hurt(){
    Game.spec.hurt=true;
    Game.hp=Math.max(0,Game.hp-this.c.cost);
    Sound.fx('扣心');
    if(!Game.hp)Game.finish('lost');
  },
  // 在答案落盘后统一结算手填、武器和魔法。
  fill(i){
    const d=Game.spec.room,c=this.c,now=Magic.now();
    let power=1;
    if(d.traps.includes(i)){
      d.traps.splice(d.traps.indexOf(i),1);
      d.debt=(d.debt||0)+1;
      Sound.fx('啪');power*=c.double;
    }else if(d.traps.length && !d.links.some(p=>p.cells.includes(i)) && ++d.steps%c.release===0){
      Skills.sample(d.traps,1);Sound.fx('锁链');
    }
    for(const x of d.cracks){
      if(x.i===i){
        Game.deadline+=c.seconds*1000;
        Game.seconds+=c.seconds;
        Items.floatTime(c.seconds,true);
      }else if(!x.until && this.neighbors(i).includes(x.i) && ++x.hits===c.hits){
        x.until=now+c.collapse;Sound.fx('盾碎');
      }
    }
    d.cracks=d.cracks.filter(x=>x.i!==i);
    for(const p of d.links)if(p.cells.includes(i)){
      if(p.end){
        power*=c.multiple;
        d.links=d.links.filter(x=>x!==p);
        Sound.fx('暴击');
      }else p.end=now+c.link;
    }
    if(d.kind==='bet'){
      if(d.boxes[d.opened]===i && ++d.opened===c.boxes){
        Game.gold+=c.chestGold;
        d.item=Items.draw().id;Sound.fx('拿到道具');
        MagicArt.notice('宝箱开启 · 金币 +'+c.chestGold+' · 过关领取'+Config.items.types[d.item].name);
      }
      if(d.coins.includes(i)){
        d.coins.splice(d.coins.indexOf(i),1);
        Game.gold+=c.coinGold;Sound.fx('金币');
        if(++d.taken===c.coins){d.magic=true;MagicArt.notice('赢下赌注 · 过关抽取魔法');}
      }
      if(++d.steps>=c.limit)d.coins=[];
    }
    if(d.kind==='dark'){
      if(i===d.mouth){
        d.mouth=null;
        d.food=d.food.filter(j=>!Game.board[j]);
        for(const j of d.food){
          Game.board[j]=Game.answer[j];Game.remaining--;BattleLog.fill('room',0);
          const el=document.getElementById('board').children[j];
          clearTimeout(el.flashTimer);el.classList.remove('error');el.textContent=Game.answer[j];
        }
        for(const n of new Set(d.food.map(j=>Game.answer[j])))if(n!==Game.answer[i]&&Game.completed(n))
          d.lights=Math.min(c.lights,d.lights+1);
        d.food=[];Sound.fx('盾碎');UI.highlight();
      }
      if(Game.completed(Game.answer[i]))d.lights=Math.min(c.lights,d.lights+1);
    }
    return power;
  },
  // 吃掉数字后仍须能用唯一候选或唯一位置完成整个棋盘。
  eat(d){
    const copy=Game.board.slice();
    const pool=copy.flatMap((n,i)=>n&&i!==d.mouth&&!d.food.includes(i)?[i]:[]);
    for(const j of Skills.sample(pool,pool.length)){
      const b=copy.slice();b[j]=0;
      while(b.includes(0)){
        const moves=Sudoku.findable(b,Game.spec);
        if(!moves.length)break;
        for(const m of moves)b[m.i]=m.digit;
      }
      if(b.includes(0))continue;
      d.chew=Magic.now();d.food.push(j);Game.board[j]=0;Game.remaining++;
      const el=document.getElementById('board').children[j];
      el.textContent='';el.classList.remove('given');
      el.animate({background:['#b32e24','transparent']},600);
      Sound.fx('咀嚼');UI.highlight();
      if(Lake.fake()&&Math.random()<this.c.whisper)MagicArt.notice('公主：“它只是饿了。”');
      break;
    }
  },
  tick(){
    const d=Game.spec.room,c=this.c,now=Magic.now();
    let changed=false;
    for(const p of [...d.links])if(p.end && now>=p.end){
      d.links.splice(d.links.indexOf(p),1);
      this.hurt();changed=true;
      if(Game.status!=='playing')return;
    }
    if(d.cracks.some(x=>x.until<=now)){
      d.cracks=d.cracks.filter(x=>!(x.until<=now));changed=true;
    }
    if(d.kind==='dark'){
      if(now>=d.fade){
        d.fade=now+c.fade;
        if(!d.dog&&Game.story.abby==='救了'){
          d.dog=true;d.run=now;Sound.fx('汪');MagicArt.notice('阿比重新点亮了一根蜡烛。');
        }else d.lights=Math.max(0,d.lights-1);
        changed=true;
      }
      if(d.mouth!=null && now>=d.bite){d.bite=now+c.bite;this.eat(d);changed=true;}
    }
    if(changed)UI.refresh();
  },
  // 机关伤害在本次攻击后、判胜前扣除，凤凰沿用普通战斗入口。
  settle(){
    const d=Game.spec.room;
    while(d.debt>0){
      d.debt--;this.hurt();
      if(Game.status==='lost'||Game.status==='magic')return false;
    }
    if(!Game.spec.final)return true;
    const ratio=Game.battleRatio();
    if(d.phase===1&&ratio<=this.c.middle){
      d.phase=2;this.pairs(d);MagicArt.notice('双生诅咒 · 红线两端要一起解开');
    }
    if(d.phase===2&&ratio<=this.c.last){
      d.phase=3;d.traps=[];d.links=[];d.pending=true;
    }
    if(d.pending && Game.status==='weapon')return false;
    if(d.pending && Game.status==='playing'){
      this.reveal(d);return false;
    }
    return true;
  },
  // 音乐、战斗时钟和输入一起暂停，分镜结束后恢复。
  async reveal(d){
    Weapons.cancel();
    const clock=Magic.lesson={start:performance.now(),wall:Date.now()};
    Game.status='learning';
    Sound.cue('静默');
    await DungeonArt.reveal();
    Sound.cue(null);
    Help.unfreeze(clock);
    d.pending=false;
    Game.status='playing';
    Game.checkVictory();UI.refresh();
  },
  // 非 Boss 关在常规路边事件前领取机关奖励。背包满时复用替换弹窗。
  reward(done){
    const d=Game.spec.room;
    if(d.item){
      Save.step('roomPrize');
      return Items.exchange(()=>{delete d.item;this.reward(done);},Config.items.types[d.item],true);
    }
    if(d.magic){
      d.magic=false;
      const dialog=document.querySelector('dialog');
      dialog.classList.add('reward');
      Magic.offer(dialog);dialog.show();
      return;
    }
    Events.afterReward(done);
  }
};
