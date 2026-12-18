// 同一夜的证词、草稿和投票都随关卡保存，重开弹窗不能重抽身份。
const Camp={
  c:Config.wolf, key:'sudoku-warrior-camp',
  names:['帽子先生','老人','小女孩','猎人'], marks:['帽','杖','兔','弓'],
  ids:[0,1,2,3],
  voice:['“当然，我看得可清楚了！”','“别急。火光照过石碑的时候……”','“兔兔说……它看见了。”','“少废话，听好了。”'],
  suspicion:['“我还给他们倒了茶，可他们一口也没喝。”','“昨夜磨牙的声音，就在我身旁。”','“兔兔说……它闻到了血的味道。”','“少废话。我只看见两个人走进林子。”'],
  defense:['“我还给你留了座位呢！”','“再算一遍。天还没亮。”','“等一下……兔兔怎么办？”','“手别抖。你真想清楚了？”'],
  pick(a){return Skills.sample([...a],1)[0];},
  // 正式存档只记录曾识破的面孔，调试页不改变收集。
  history(){
    if(Game.debugRun)return new URLSearchParams(location.search).get('fifth')==='1'? [...this.ids]:[];
    try{return this.ids.filter(i=>JSON.parse(Config.storage.getItem(this.key)||'[]').includes(i));}catch{return [];}
  },
  remember(i){
    if(Game.debugRun)return;
    try{Config.storage.setItem(this.key,JSON.stringify([...new Set([...this.history(),i])]));}catch{}
  },
  // 四个标记分别指向不同数字。比较、奇偶、排除与等式各出现一次。
  puzzle(){
    const q=Sudoku.create({size:4,rows:2,cols:2,holes:this.c.holes});
    const empty=q.board.flatMap((d,i)=>d?[]:[i]);
    const nums=Skills.sample([1,2,3,4],4);
    if(nums.some(n=>!empty.some(i=>q.answer[i]===n)))return this.puzzle();
    q.cells=nums.map(n=>this.pick(empty.filter(i=>q.answer[i]===n)));
    q.liar=this.pick(this.ids);
    const kinds=Skills.sample([...this.ids],4), subjects=Skills.sample([...this.ids],4);
    q.claims=this.ids.map(i=>{
      const a=subjects[i], b=this.pick(this.ids.filter(j=>j!==a)), n=nums[a], lie=i===q.liar;
      const other=this.pick(nums.filter(x=>x!==n)), who=this.names[a];
      switch(kinds[i]){
        case 0:return who+'的数字是'+((n%2===0)!==lie?'偶数':'奇数')+'。';
        case 1:return who+'的数字比'+this.names[b]+((n>nums[b])!==lie?'大':'小')+'。';
        case 2:return who+'的数字不是 '+(lie?n:other)+'。';
        default:return who+'的数字是 '+(lie?other:n)+'。';
      }
    });
    q.extra=this.ids.map(i=>{
      const j=this.pick(empty.filter(x=>!q.cells.includes(x)));
      const n=i===q.liar?this.pick(nums.filter(x=>x!==q.answer[j])):q.answer[j];
      const pair=Skills.sample(this.ids.filter(k=>k!==i&&k!==q.liar),2);
      if(i!==q.liar)pair[Math.floor(Math.random()*2)]=q.liar;
      return ['第 '+(1+(j>>2))+' 行第 '+(1+j%4)+' 列是 '+n+'。','狼就在'+pair.map(k=>this.names[k]).join('和')+'之间。'];
    });
    return Object.assign(q,{phase:this.history().length===4&&!Achievements.saved.has('第五个人')?'empty':'intro',
      dead:-1,focus:-1,selected:empty[0],draft:Array(16).fill(0),notes:Array(16).fill(''),log:[],asked:[],night:1});
  },
  show(done,saved){
    const s=Game.story;
    if(!s.seen.includes('werewolf'))s.seen.push('werewolf');
    const q=this.q=saved?.phase?saved:this.puzzle();
    const d=this.d=WitchArt.panel('今夜有狼','');
    this.done=done;
    d.el.classList.add('camp');
    this.book=document.createElement('section');
    this.book.className='casebook';
    d.canvas.after(this.book);
    d.el.onkeydown=e=>{
      if(q.phase!=='play')return;
      if(/^[1-4]$/.test(e.key)||['Delete','Backspace','0'].includes(e.key)){
        e.preventDefault();e.stopPropagation();this.write(+e.key||0);
      }
    };
    d.canvas.onclick=e=>{
      const r=d.canvas.getBoundingClientRect(), x=(e.clientX-r.left)*640/r.width;
      const i=CampArt.seats.findIndex(a=>Math.abs(a-x)<60);
      if(q.phase==='play' && i>=0 && i!==q.dead)this.focus(i);
    };
    let next=0;
    d.paint=t=>{
      if(t>next && ['intro','play','confirm'].includes(q.phase)){
        Sound.fx('柴火'); next=t+this.c.crackle*(.6+Math.random());
      }
      CampArt.scene(d.ctx,q,t);
    };
    this.render();
  },
  save(){Save.step('random',{id:'werewolf',wall:this.q});},
  go(phase){this.q.phase=phase;this.render();},
  focus(i){this.q.focus=i;this.render();},
  // 允许试错。候选数和正式填写分开存放，不在输入时查询谜底。
  write(n){
    const q=this.q,i=q.selected;
    if(q.board[i])return;
    if(q.pencil && n){
      q.draft[i]=0;
      q.notes[i]=q.notes[i].includes(n)?q.notes[i].replace(n,''):[...q.notes[i],n].sort().join('');
    }else{q.notes[i]='';q.draft[i]=n;}
    this.grid();this.save();
  },
  grid(){
    const q=this.q, root=this.book.querySelector('.stone');
    root.replaceChildren();
    const btn=(label,fn,cls='')=>{
      const b=document.createElement('button');
      b.className=cls;b.textContent=label;b.onclick=fn;root.append(b);return b;
    };
    q.board.forEach((n,i)=>{
      const m=q.cells.indexOf(i);
      const b=btn(n||q.draft[i]||q.notes[i],()=>{q.selected=i;this.grid();},
        'tile'+(n?' fixed':'')+(q.selected===i?' chosen':'')+(q.notes[i]?' notes':''));
      b.disabled=!!n;
      b.setAttribute('aria-label','第'+(1+(i>>2))+'行第'+(1+i%4)+'列 '+(m<0?'':this.names[m])+' '+b.textContent);
      if(m>=0)b.dataset.mark=this.marks[m];
    });
    for(let n=1;n<=4;n++)btn(n,()=>this.write(n));
    btn(q.pencil?'✓ 笔记':'笔记',()=>{q.pencil=!q.pencil;this.grid();this.save();},'wide'+(q.pencil?' chosen':''));
    btn('擦除',()=>this.write(0),'wide');
  },
  // 审问内容可回看，重复问题不扣次数。
  ask(kind){
    const q=this.q,i=q.focus;
    q.asked.push(i+'-'+kind);
    q.log.push(this.names[i]+' · '+q.extra[i][kind]);
    this.render((kind?this.suspicion:this.voice)[i]+' '+q.extra[i][kind]);
  },
  princess(){
    const q=this.q, i=Lake.fake()?this.pick(this.ids.filter(k=>k!==q.liar&&k!==q.dead)):q.liar;
    q.advice=i;
    const line=Lake.fake()?'我知道谁是狼人。是'+this.names[i]+'。相信我，好吗？':'我一直看着他们呢。'+this.names[i]+'说的话，好像和石碑对不上。';
    q.log.push('公主 · '+line);
    this.render(line);
  },
  play(line){
    const {q,d,book,c}=this, i=q.focus,left=c.questions-q.asked.length;
    d.el.querySelector('h2').textContent='今夜有狼  ·  第'+(q.night===1?'一':'二')+'夜';
    book.innerHTML='<section class="stone"></section><section class="clues"><small>证词　·　只有狼说谎　/　剩余审问 '+left+' 次</small></section>';
    this.grid();
    const clues=book.lastChild;
    this.names.forEach((name,k)=>{
      const b=document.createElement('button');
      b.innerHTML='<strong>'+this.marks[k]+' · '+name+'</strong><span>'+q.claims[k]+'</span>';
      b.disabled=k===q.dead;b.classList.toggle('chosen',i===k);b.onclick=()=>this.focus(k);
      clues.append(b);
    });
    for(const line of q.log)clues.append(Object.assign(document.createElement('small'),{textContent:line}));
    d.say(line||(i<0?'点人物或证词审问。每行、每列、每个粗框内各填 1 到 4。':this.names[i]+'望着你，等你开口。'),
      '四个标记对应四人，数字各不相同。试填不扣血。');
    if(i>=0){
      ['看到了什么？','怀疑谁？'].forEach((label,k)=>d.button(label,()=>this.ask(k),null,!left||q.asked.includes(i+'-'+k)));
      d.button('投票给'+this.names[i],()=>this.go('confirm'));
    }
    if(Game.story.princess==='救了'&&q.advice==null)d.button('问问公主',()=>this.princess());
    if(q.night===2)d.button('逃跑',()=>this.finish('escape'));
  },
  // 进入黑夜前锁定投票。动画被刷新时重放，不提前扣血。
  async night(){
    const {q,d,c}=this;
    d.say('');Sound.fx('狼嚎');
    let cried=false;
    await d.animate(c.nightMs,u=>{
      q.dark=u;
      if(!cried && u>.58 && q.focus!==q.liar){Sound.fx('惊叫');cried=true;}
    });
    delete q.dark;
    if(q.focus===q.liar)return this.finish('win');
    Sound.fx('咀嚼');
    const cost=Math.min(c.loss,Game.hp-1);
    Game.hp-=cost;
    q.cost=cost;
    q.clap=Lake.fake()&&q.advice===q.focus;
    if(q.night===2)return this.finish('lost');
    q.dead=q.focus;
    q.stain=this.pick(this.ids.filter(i=>i!==q.dead));
    q.focus=-1;
    q.night=2;
    const reveal=Skills.sample(q.board.flatMap((v,j)=>v||q.cells.includes(j)?[]:[j]),c.reveal);
    for(const j of reveal){q.board[j]=q.answer[j];q.notes[j]='';q.draft[j]=0;}
    q.selected=q.board.indexOf(0);
    q.log.push('遗言 · '+this.names[q.dead]+'的标记是 '+q.answer[q.cells[q.dead]]+'。');
    this.go('dawn');
  },
  finish(result){
    const {q,d,c}=this,win=result==='win',first=q.night===1;
    const gold=win?(first?c.win:c.second):result==='leave'?c.leave:0;
    Game.gold+=gold;
    const delta=win&&first?Story.change(c.sanity):result==='lost'?Story.change(-c.penalty):0;
    if(win)this.remember(q.liar);
    const item=win||result==='escape'?Items.draw():null;
    const ids=item?[item.id]:[];
    q.phase=result;
    d.clear();this.book.replaceChildren();
    Save.step('result',{items:ids});
    const line={win:'天亮了。剩下的'+(first?'三':'两')+'个人向你道谢。谁也没有提起昨晚发生的事。',
      leave:'你悄悄离开了营火。',escape:'你带走了死者留下的东西。身后，火光灭了。',
      lost:'又一个人倒下了。你走后，'+this.names[q.liar]+'朝你离开的方向咧开了嘴。'}[result];
    d.say(line+(result==='lost'&&q.clap?' 公主低下头。“对不起……我好像弄错了。”':''),[gold&&'金币 +'+gold,item?.name,delta&&'理智 '+(delta>0?'+':'')+delta,result==='lost'&&'血量 −'+q.cost].filter(Boolean).join(' · '));
    d.button('继续',()=>{d.close();Save.collect(ids,this.done);});
  },
  render(line){
    const {q,d}=this;
    d.clear();this.book.replaceChildren();
    d.el.querySelector('h2').textContent=q.night===2?'今夜有狼  ·  第二夜':'今夜有狼';
    d.canvas.style.cursor=q.phase==='play'?'pointer':'default';
    this.save();
    const next=(label,phase)=>d.button(label,()=>this.go(phase));
    switch(q.phase){
      case 'intro':
        d.say('“来得正好，我们还差一个人。” 帽子先生招了招手。“我们五个人里，有一个狼人。天亮之前，找出它。”','……等等。算上你，才刚好五个人。');
        next('坐下来','play');next('拔剑','draw');d.button('悄悄离开',()=>this.finish('leave'));break;
      case 'play':return this.play(line);
      case 'confirm':
        d.say(this.names[q.focus]+'后退了一步。'+this.defense[q.focus],'“等等……你真的想清楚了吗？”');
        next('就是你了','night');next('再想想','play');break;
      case 'night':return this.night();
      case 'dawn':
        d.say('天亮了。营火旁只剩下三个人。你杀错人了。'+(q.clap?' 公主低下头。“对不起……我好像弄错了。”':''),
          '血量 −'+q.cost+' · 他死前，用手指在泥地上写下了一个数字。……'+q.answer[q.cells[q.dead]]+'。');
        next('“看来，我们还得再玩一次。”','play');break;
      case 'draw':
        d.say('你拔出了剑。四个人同时停止了说话。');Sound.fx('穿装备');next('举起剑','reveal');break;
      case 'reveal':
        d.say('“……你怎么知道的？”','填对 1～4 攻击对应的狼，其他数字随机攻击。狼越少，扑咬越快。');
        Sound.fx('狼嚎');
        d.button('迎战狼群',()=>{d.close();Witch.pending='pack';Witch.done=this.done;UI.begin(Game.level,Game.hp);});break;
      case 'empty':
        d.say('营火旁空无一人。地上放着一顶帽子、一根拐杖、一只兔子玩偶、一把弓。','以及一条……和勇士一模一样的头巾。');
        next('捡起头巾','blood');break;
      case 'blood':
        d.say('你捡起了头巾。上面还残留着血迹。','身后传来了脚步声。');next('回头','fifth');break;
      case 'fifth':
        d.say('“来得正好，我们还差一个人。”');
        Achievements.unlock('第五个人');
        d.button('继续',()=>{d.close();this.done();});break;
    }
  }
};


// 狼群共用关卡的伤害结算，独立血条保存在战斗快照内。
const Pack={
  c:Config.wolf,
  spec(level){
    const tier=Number(Config.chapter(level)>=3);
    const spec=Config.difficulty(this.c.stage[tier]), max=this.c.hp[tier];
    return {...spec,final:false,witch:true,boss:true,initial:max*4,pack:{max,hp:Array(4).fill(max)}};
  },
  start(){this.schedule();},
  alive(){return Camp.ids.filter(i=>Game.spec.pack.hp[i]>0);},
  schedule(){
    const a=Game.spec.pack, live=this.alive();
    a.attacker=Camp.pick(live);
    a.due=Magic.now()+this.c.interval*this.c.faster**(4-live.length);
  },
  // 首击优先指定数字，多余伤害转给活着的狼，保持总血量一致。
  hit(digit){
    const a=Game.spec.pack;
    let left=a.hp.reduce((x,y)=>x+y,0)-Game.monsterHp;
    if(left<=0)return;
    const before=this.alive().length;
    while(left>0 && this.alive().length){
      const i=a.hp[digit-1]>0?digit-1:Camp.pick(this.alive());
      const amount=Math.min(left,a.hp[i]);
      a.hp[i]-=amount;left-=amount;
      a.hit=i;a.when=Magic.now();
    }
    const n=this.alive().length;
    if(n && n<before){
      const due=a.due, old=a.attacker;
      this.schedule();
      if(a.hp[old]){a.attacker=old;a.due=Math.min(due,a.due);}
    }
  },
  // 狼扑咬时沿用反弹盾、护盾和凤凰的结算。
  tick(){
    const a=Game.spec.pack,now=Magic.now();
    if(Weapons.stunned || now<a.due)return;
    a.leap=now;a.biter=a.attacker;
    this.schedule();
    Sound.fx('汪');
    if(Weapons.reflect)return Weapons.bounce();
    Game.hitPrincess=false;
    const blocked=Game.shielded;
    if(blocked)Game.shielded--;
    else{
      Game.spec.hurt=true;
      Game.hp=Math.max(0,Game.hp-this.c.loss);
      Combo.break();
    }
    Anim.strike(false,blocked);
    if(!Game.hp)Game.finish('lost');
    UI.refresh();
  },
  win(done){
    Witch.done=null;
    Game.gold+=this.c.gold;
    Relics.add('necklace');
    const item=Items.advanced(), ids=[item.id];
    Save.step('result',{items:ids});
    const d=WitchArt.panel('狼群','火灭了。四条影子缩回地面，只剩下一串狼牙。');
    d.el.classList.add('camp');
    d.paint=t=>CampArt.scene(d.ctx,{phase:'loot'},t);
    d.say('火灭了。四条影子缩回地面，只剩下一串狼牙。','金币 +'+this.c.gold+' · '+item.name+' · 狼牙项链');
    d.button('继续',()=>{d.close();Save.collect(ids,done);});
  }
};
