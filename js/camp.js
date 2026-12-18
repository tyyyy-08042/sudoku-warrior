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
    try{this.skipIntro=!Game.debugRun&&Config.storage.getItem(this.key+'-intro')==='1';}catch{this.skipIntro=false;}
    if(q.phase==='leave'){d.close();done();return;}
    if(q.phase==='dawn'){q.focus=q.dead;q.phase='fallen';}
    if(q.dead>=0){
      const j=q.cells[q.dead];q.board[j]=q.answer[j];q.draft[j]=0;q.notes[j]='';
      if(q.selected===j)q.selected=q.board.indexOf(0);
    }
    q.part??=0;
    delete q.dark;
    d.el.onkeydown=e=>{
      if(q.phase!=='play'||q.popup!=null)return;
      if(/^[1-4]$/.test(e.key)||['Delete','Backspace','0'].includes(e.key)){
        e.preventDefault();e.stopPropagation();this.write(+e.key||0);
      }
    };
    d.canvas.onclick=e=>{
      const r=d.canvas.getBoundingClientRect(), x=(e.clientX-r.left)*640/r.width;
      const i=CampArt.seats.findIndex(a=>Math.abs(a-x)<60);
      if(i<0||i===q.dead)return;
      if(['play','vote'].includes(q.phase))e.stopPropagation();
      if(q.phase==='play'&&q.popup==null)this.talk(i);
      else if(q.phase==='vote'){q.focus=i;this.go('confirm');}
    };
    d.paint=t=>CampArt.scene(d.ctx,q,t);
    this.render();
  },
  save(){Save.step('random',{id:'werewolf',wall:this.q});},
  go(phase,part=0){Object.assign(this.q,{phase,part});this.render();},
  // 每段只绑定一个推进动作，点击选项时不触发下一段。
  line(text,next,target=this.d.el.querySelector('p')){
    const {d}=this;
    let n=0;
    target.textContent='';
    const complete=()=>{clearInterval(this.typing);target.textContent=text;n=text.length;};
    this.typing=setInterval(()=>{
      target.textContent=text.slice(0,++n);
      if(n>=text.length)complete();
    },35);
    d.el.onclick=e=>{
      if(e.target.closest('button')||!e.target.isConnected)return;
      if(n<text.length)return complete();
      if(next){d.el.onclick=null;next();}
    };
  },
  // 证词只在说完以后归档，飞行中刷新仍从这条证词开始。
  testify(){
    const {q,book,d}=this, live=this.ids.filter(i=>i!==q.dead), i=live[q.part];
    const notes=document.createElement('aside');
    notes.className='journal';notes.textContent='证词簿';
    book.append(notes);
    for(const k of live.slice(0,q.part))notes.append(Object.assign(document.createElement('small'),{textContent:this.names[k]+'　✓'}));
    const bubble=document.createElement('article');
    bubble.className='speech';book.append(bubble);
    this.line(this.names[i]+'　'+q.claims[i],()=>{
      const a=bubble.getBoundingClientRect(),b=notes.getBoundingClientRect();
      bubble.animate([{transform:'none'},{transform:'translate('+(b.x-a.x+(b.width-a.width)/2)+'px,'+(b.y-a.y)+'px) scale(.12)',opacity:0}],{duration:420,easing:'ease-in',fill:'forwards'}).onfinish=()=>{
        if(d.el.open)q.part+1<live.length?this.go('testify',q.part+1):this.go('play');
      };
    },bubble);
  },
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
      const b=btn(n||q.draft[i]||q.notes[i],()=>{q.selected=i;this.grid();this.save();},
        'tile'+(n?' fixed':'')+(q.selected===i?' chosen':'')+(q.notes[i]?' notes':''));
      b.disabled=!!n;
      b.setAttribute('aria-label','第'+(1+(i>>2))+'行第'+(1+i%4)+'列 '+(m<0?'':this.names[m])+' '+b.textContent);
      if(m>=0)b.dataset.mark=this.marks[m];
    });
    if(q.phase!=='play'){
      for(const b of root.children)b.disabled=true;
      if(!q.part)q.cells.forEach((j,k)=>root.children[j].style.animationDelay=(350+k*390)+'ms');
      return;
    }
    for(let n=1;n<=4;n++)btn(n,()=>this.write(n));
    btn(q.pencil?'✓ 笔记':'笔记',()=>{q.pencil=!q.pencil;this.grid();this.save();},'wide'+(q.pencil?' chosen':''));
    btn('擦除',()=>this.write(0),'wide');
  },
  // 建议只抽取一次，反复查看不会改变指认对象。
  talk(i){
    const q=this.q;
    q.popup=i;
    if(i===4&&q.advice==null)q.advice=Lake.fake()?this.pick(this.ids.filter(k=>k!==q.liar&&k!==q.dead)):q.liar;
    this.render();
  },
  // 人物对话盖住推理页，关掉后保留选择和草稿。
  dialogue(){
    const {q,book}=this,i=q.popup,left=this.c.questions-q.asked.length;
    const box=document.createElement('section');
    box.className='interview';
    box.innerHTML='<strong></strong><article></article><footer></footer>';
    book.append(box);
    box.firstChild.textContent=i===4?'公主':this.names[i]+'　·　剩余审问 '+left+' 次';
    const button=(label,fn,disabled=false)=>{
      const b=document.createElement('button');
      b.textContent=label;b.disabled=disabled;b.onclick=fn;box.lastChild.append(b);
    };
    let text;
    if(i===4){
      const name=this.names[q.advice];
      text=Lake.fake()?'我知道谁是狼人。是'+name+'。相信我，好吗？':'我一直看着他们呢。'+name+'说的话，好像和石碑对不上。';
    }else{
      text=q.reply??(q.claims[i]+' '+this.defense[i]);
      ['看到了什么？','怀疑谁？'].forEach((label,k)=>{
        const key=i+'-'+k;
        button(label,()=>{
          q.asked.push(key);q.log.push(this.names[i]+' · '+q.extra[i][k]);
          q.reply=(k?this.suspicion:this.voice)[i]+' '+q.extra[i][k];this.render();
        },!left||q.asked.includes(key));
      });
    }
    button('返回',()=>{delete q.popup;delete q.reply;this.render();});
    this.line(text,null,box.querySelector('article'));
  },
  // 第二夜保留死者证词，只有在场的人可被审问。
  play(){
    const {q,d,book}=this;
    book.innerHTML='<section class="stone"></section><section class="clues"><small>证词簿　·　点名字审问</small></section>';
    this.grid();
    const clues=book.lastChild;
    this.names.forEach((name,k)=>{
      const b=document.createElement('button');
      b.innerHTML='<strong>'+this.marks[k]+' · '+name+'</strong><span>'+q.claims[k]+'</span>';
      b.disabled=k===q.dead;b.onclick=()=>this.talk(k);clues.append(b);
    });
    for(const line of q.log)if(!line.startsWith('公主'))clues.append(Object.assign(document.createElement('small'),{textContent:line}));
    if(Game.story.princess==='救了'){
      const b=document.createElement('button');b.textContent='♕ 公主';b.onclick=()=>this.talk(4);clues.append(b);
    }
    if(q.popup!=null){
      for(const el of book.children)el.inert=true;
      return this.dialogue();
    }
    if(q.night===2){
      book.querySelector('.stone').children[q.cells[q.dead]].classList.add('legacy');
      d.button('逃跑',()=>this.finish('escape'));
    }
    this.line('在石碑上试着填数字，看看谁的话对不上。');
    d.button('我想好了',()=>this.go('vote'));
  },
  // 进入黑夜前锁定投票。动画被刷新时重放，不提前扣血。
  async night(){
    const {q,d,c}=this;
    Sound.cue('静默',true);
    await d.animate(500,u=>q.dark=u);
    d.el.classList.add('black');
    Sound.fx('惊叫');
    await new Promise(resolve=>setTimeout(resolve,1000));
    if(!d.el.open)return;
    d.el.classList.remove('black');
    Sound.cue('',true);
    delete q.dark;
    this.go('morning');
  },
  // 天亮动画结束后才扣血，保留本夜编号直到遗言播完。
  resolveVote(){
    const {q,c}=this;
    if(q.focus===q.liar)return this.go('caught');
    Sound.fx('咀嚼');
    const cost=Math.min(c.loss,Game.hp-1);
    Game.hp-=cost;
    q.cost=cost;
    q.clap=Lake.fake()&&q.advice===q.focus;
    if(q.night===2)return this.go('fallen');
    q.dead=q.focus;
    q.stain=this.pick(this.ids.filter(i=>i!==q.dead));

    const reveal=Skills.sample(q.board.flatMap((v,j)=>v||q.cells.includes(j)?[]:[j]),c.reveal-1);
    reveal.push(q.cells[q.dead]);
    for(const j of reveal){q.board[j]=q.answer[j];q.notes[j]='';q.draft[j]=0;}
    q.selected=q.board.indexOf(0);
    q.log.push('遗言 · '+this.names[q.dead]+'的标记是 '+q.answer[q.cells[q.dead]]+'。');
    this.go('fallen');
  },
  finish(result){
    const {q,c}=this,win=result==='win',first=q.night===1;
    const gold=win?(first?c.win:c.second):0;
    Game.gold+=gold;
    const delta=win&&first?Story.change(c.sanity):result==='lost'?Story.change(-c.penalty):0;
    if(win)this.remember(q.liar);
    const item=win||result==='escape'?Items.draw():null;
    const ids=item?[item.id]:[];
    q.reward={ids,line:[win?'狼人已被识破':result==='escape'?'你带走了死者留下的东西。':'又一个人倒下了。'+this.names[q.liar]+'咧开了嘴。',
      gold&&'金币 +'+gold,item?.name,delta&&'理智 '+(delta>0?'+':'')+delta,result==='lost'&&'血量 −'+q.cost].filter(Boolean).join(' · ')};
    this.go('reward');
  },
  // 只持久化分镜和台词序号，重载后重新播放本段动画。
  render(){
    const {q,d,book}=this,p=q.phase,k=q.part;
    clearInterval(this.typing);d.el.onclick=null;d.clear();d.say('');book.replaceChildren();
    d.el.querySelector('.skip')?.remove();
    d.el.dataset.scene=p;d.el.dataset.part=k;this.start=performance.now();
    d.el.querySelector('h2').textContent=q.night===2?'今夜有狼  ·  第二夜':'今夜有狼';
    d.canvas.style.cursor=['play','vote'].includes(p)?'pointer':'default';
    this.save();
    const next=(label,phase)=>d.button(label,()=>this.go(phase));
    const say=(text,phase,n=0)=>this.line(text,()=>this.go(phase,n));
    if(this.skipIntro&&['meet','rules'].includes(p)){
      const b=document.createElement('button');b.className='skip';b.textContent='跳过介绍';
      b.onclick=()=>this.go('choice');d.el.append(b);
    }
    switch(p){
      case 'intro':return say('营火边，有人在等你。','meet');
      case 'meet':return say(['来得正好，我们还差一个人。','坐吧，孩子。夜还长。','你也是来找出口的吗？','……别挡着火。'][k],k<3?'meet':'rules',k<3?k+1:0);
      case 'rules':return k?say('狼人……会说谎。','choice'):say('我们五个人里，有一个狼人。天亮之前，找出它。','rules',1);
      case 'choice':
        if(!Game.debugRun)try{Config.storage.setItem(this.key+'-intro','1');}catch{}
        next('坐下来','stone');next('拔剑','draw');break;
      case 'stone':
        book.innerHTML='<section class="stone"></section>';this.grid();
        return k?say('石碑上每行、每列、每个粗框，都是 1 到 4 各一次。','testify'):say('每个人对应石碑上的一个标记。','stone',1);
      case 'testify':return this.testify();
      case 'play':return this.play();
      case 'vote':return this.line('你认为谁是狼人？点一个人。');
      case 'confirm':
        this.line(this.defense[q.focus]);
        next('就是你了','night');d.button('再想想',()=>{q.focus=-1;this.go('play');});break;
      case 'night':return this.night();
      case 'morning':return d.animate(this.c.nightMs,()=>{}).then(()=>{if(d.el.open)this.resolveVote();});
      case 'caught':return this.line('天亮了。'+this.names[q.liar]+'倒下了，露出了狼的模样。',()=>this.finish('win'));
      case 'fallen':
        if(q.night===2&&q.dead!==q.focus)return this.line(q.clap?'公主低下头。“对不起……我好像弄错了。”':'你又投错了。',()=>this.finish('lost'));
        this.line('他死前，在泥地上写下了一个数字。',()=>{q.night=2;q.focus=-1;this.go('second');});break;
      case 'second':return say('火又亮了，剩下三个人。','testify');
      case 'reward':
        this.line(q.reward.line);
        d.button('继续',()=>{d.close();Save.collect(q.reward.ids,this.done);});break;
      case 'draw':
        this.line('你拔出了剑。四个人同时停止了说话。');Sound.fx('穿装备');next('举起剑','reveal');break;
      case 'reveal':
        this.line('“……你怎么知道的？” 填对 1～4 攻击对应的狼，其他数字随机攻击。狼越少，扑咬越快。');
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
  start(){Sound.fx('狼嚎');this.schedule();},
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
