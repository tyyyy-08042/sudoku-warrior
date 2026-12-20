// 每关的手填轨迹保存在 spec 中，菜单只保存候选编号，读档不重抽。
const Builds={
  c:Config.builds,
  school(id){return this.c.items[id]?.[0];},
  owned(s){return [...Game.relics].filter(id=>this.school(id)===s);},
  sample(pool){return Skills.sample([...pool],1)[0];},
  choices(first){
    const ids=Object.keys(this.c.items), schools=Object.keys(this.c.schools);
    if(first)return Skills.sample(schools,this.c.choices).map(s=>ids.find(id=>this.school(id)===s));
    const pool=ids.filter(id=>!Relics.history.has(id));
    // 优先补齐已拥有最多件的流派，另外两张尽量来自其他流派。
    const paths=Skills.sample(schools,schools.length).sort((a,b)=>this.owned(b).length-this.owned(a).length);
    const picks=paths.map(s=>this.sample(pool.filter(id=>this.school(id)===s))).filter(Boolean).slice(0,this.c.choices);
    return picks.concat(Skills.sample(pool.filter(id=>!picks.includes(id)),this.c.choices-picks.length));
  },
  shop(ids){
    const related=ids.filter(id=>this.school(id)&&this.owned(this.school(id)).length);
    const classic=ids.filter(id=>!this.school(id));
    return this.sample(Math.random()<this.c.shopChance ? (related.length?related:ids) : (classic.length?classic:ids));
  },
  // 开局在章节卡之后、计时之前。章节奖励不替代已有装备。
  offer(first,done,ids=this.choices(first)){
    if(!ids.length)return done();
    if(!first)Save.step('build',ids);
    const el=document.createElement('dialog');
    el.className='buildPick';
    el.oncancel=e=>e.preventDefault();
    el.innerHTML='<small></small><h2></h2><div class="buildCards"></div><p></p>';
    el.querySelector('small').textContent=first?'勇士的行囊':'第 '+Game.level+' 关 · 首领遗物';
    el.querySelector('h2').textContent=first?'带哪一件出发？':'挑一件带走';
    el.querySelector('p').textContent='仅限手填。同格触发不同流派 +'+this.c.cross+' 伤害。同派第 2、3 件本关首次发动时，分别追加 '+this.c.echo[2]+'、'+this.c.echo[3]+' 点伤害。';
    for(const id of ids){
      const [s,name,when,power]=this.c.items[id],[title,color,tip]=this.c.schools[s];
      const owned=first?[]:this.owned(s);
      const b=document.createElement('button');
      b.style.setProperty('--school',color);
      b.innerHTML='<strong>'+title+'流</strong>'+ShopArt.icon(id)+'<b>'+name+'</b><span>'+when+'，追加 <em>'+power+'</em> 点伤害</span><small></small>';
      b.querySelector('small').textContent=owned.length?'与'+owned.map(k=>this.c.items[k][1]).join('、')+'联动':tip;
      b.onclick=()=>{
        if(!el.open)return;
        el.close();el.remove();
        if(first)return done(id);
        Relics.add(id);
        done();
      };
      el.querySelector('.buildCards').append(b);
    }
    document.body.append(el);
    el.showModal();
  },
  // 提示只展示当前实际进度，不推测空格答案。
  progress(id,icon){
    const s=Game.spec.build||{},lit=s.lit||[],school=this.school(id);
    icon.dataset.school=school;
    icon.style.setProperty('--school',this.c.schools[school][1]);
    icon.toggleAttribute('data-lit',lit.includes(id));
    const count=this.owned(school).filter(k=>lit.includes(k)).length;
    const values={
      sickle:(s.groups||0)+'/2 组',crosscut:'同时收尾两组以上',sheaf:s.finished?'再收尾一组':'等待首次收尾',
      scales:s.last?'上一格 '+s.last+' · 已交替 '+s.parity+'/2 次':'等待首格',
      twins:s.last?'上一格 '+s.last:'等待首格',album:'已收集 '+(s.digits?.join('、')||'0 种'),
      whetstone:(s.run%5||0)+'/5 格',rhythm:(s.run%3||0)+'/3 格',sparkpin:Combo.count+'/10 连击',
      compass:(s.boxes?.length||0)+'/3 宫',anchor:s.box==null?'等待首格':'上一格在第 '+(s.box+1)+' 宫',
      border:(s.edges||0)+'/3 格'
    };
    return values[id]+' · 本关同派已发动 '+count+'/3 件';
  },

  // 只读取手填历史。暗室吐回、重填旧格都不能重复获得流派奖励。
  hit(i,digit,chord,factor){
    const spec=Game.spec,n=spec.size,box=Sudoku.box(i,spec);
    const ids=[...Game.relics].filter(id=>this.school(id));
    if(!ids.length)return;
    const st=spec.build??={seen:{},lit:[],groups:0,parity:0,digits:[],boxes:[],run:0,edges:0};
    if(st.seen[i])return;
    st.seen[i]=true;
    const count=chord?.groups.length||0;
    st.groups+=count;
    st.parity=st.last && st.last%2!==digit%2?st.parity+1:0;
    if(!st.digits.includes(digit))st.digits.push(digit);
    const duplicate=st.boxes.indexOf(box);
    if(duplicate>=0)st.boxes.splice(0,duplicate+1);
    st.boxes.push(box);
    if(i<n || i>=n*(n-1) || i%n===0 || i%n===n-1)st.edges++;
    st.run++;
    const active={
      sickle:st.groups>=2,crosscut:chord?.tier>=2,sheaf:count&&st.finished,
      scales:st.parity>=2,twins:digit===st.last,album:st.digits.length===4,
      whetstone:st.run%5===0,rhythm:st.run%3===0,sparkpin:Combo.pending,
      compass:st.boxes.length===3,anchor:box===st.box,border:st.edges===3
    };
    st.last=digit;st.box=box;st.finished=!!count;
    const cuts=Math.floor(st.groups/2);
    st.groups%=2;
    if(active.scales)st.parity=0;
    if(active.album)st.digits=[];
    if(active.compass)st.boxes=[];
    if(active.border)st.edges=0;
    const fired=ids.filter(id=>active[id]);
    if(!fired.length || !factor || !Game.monsterHp)return;
    let amount=0,echo=0;
    for(const id of fired){
      const times=id==='sickle'?cuts:1;
      amount+=times*(this.c.items[id][3]+(Relics.boosted(id)?this.c.boost:0));
      if(!st.lit.includes(id)){
        st.lit.push(id);
        echo+=this.c.echo[st.lit.filter(k=>this.school(k)===this.school(id)).length]||0;
      }
    }
    const cross=new Set(fired.map(id=>this.school(id))).size>1;
    if(cross)echo+=this.c.cross;
    const extra=Math.min(Game.monsterHp,Robbery.damage(amount+echo));
    Game.monsterHp=Number((Game.monsterHp-extra).toFixed(2));
    Game.damage=Number((Game.damage+extra).toFixed(2));
    const r=BattleLog.row;
    if(r&&!r.result){
      r.buildDamage=(r.buildDamage||0)+extra;
      r.links=(r.links||0)+Number(echo>0);
      for(const id of fired){const tally=r.fired??={};tally[id]=(tally[id]||0)+(id==='sickle'?cuts:1);}
    }
    this.flash(fired,echo,extra);
  },
  // 用短标签和遗物高亮提示连锁，给画布上方的共鸣留出空间。
  flash(ids,echo,extra){
    const row=document.getElementById('relics');
    for(const id of ids)row.querySelector('[data-relic="'+id+'"]')?.animate(
      [{backgroundColor:'#ffd873',outline:'2px solid #a84c16'},{backgroundColor:'transparent',outline:'0 solid transparent'}],this.c.duration);
    const stage=document.getElementById('battle');
    const tag=this.tag??=document.createElement('span');
    tag.className='buildFlash';
    tag.textContent=(echo?'联动 · ':'')+ids.map(id=>this.c.items[id][1]).join('＋')+' +'+Number(extra.toFixed(2));
    const rect=stage.getBoundingClientRect();
    tag.style.left=rect.left+rect.width/2+'px';
    tag.style.top=rect.bottom-5+'px';
    document.body.append(tag);
    tag.getAnimations().forEach(a=>a.cancel());
    const a=tag.animate([{opacity:0},{opacity:1,offset:.1},{opacity:1,offset:.76},{opacity:0}],this.c.duration);
    a.onfinish=()=>{if(this.anim===a)tag.remove();};
    this.anim=a;
  }
};
