// 每个单位只奖励一次。预览只看空格分布，不查询答案，也不预测数字集齐。
const Resonance={
  c:Config.resonance,
  read(i,board,spec){
    const n=spec.size,row=Math.floor(i/n),col=i%n,box=Sudoku.box(i,spec),digit=board[i];
    const groups=[],seen=spec.resonated||{};
    const add=(kind,id,indices)=>{
      const key=kind+id;
      if(!seen[key] && indices.every(j=>j===i || board[j]))groups.push({key,kind,indices});
    };
    const seq=Array.from({length:n},(_,j)=>j);
    add('行',row,seq.map(j=>row*n+j));
    add('列',col,seq.map(j=>j*n+col));
    const origin=(row-row%spec.rows)*n+col-col%spec.cols;
    add('宫',box,seq.map(j=>origin+Math.floor(j/spec.cols)*n+j%spec.cols));
    const full=digit && !seen['数'+digit] && board.filter(d=>d===digit).length===n;
    if(!groups.length && !full)return null;
    const tier=groups.length===3 && full ? 4 : groups.length;
    return {i,groups,tier,digit:full?digit:0};
  },

  preview(cells,i){
    if(this.selected)delete this.selected.dataset.chord;
    this.selected=null;
    if(!cells[i] || Game.board[i] || !Skills.open(i))return;
    const hit=this.read(i,Game.board,Game.spec);
    if(!hit || hit.tier<2)return;
    this.selected=cells[i];
    cells[i].dataset.chord=hit.tier===2?'双斩':'三斩';
  },

  resolve(hit,factor){
    const {groups,tier,digit}=hit,c=this.c,seen=Game.spec.resonated??={};
    for(const g of groups)seen[g.key]=true;
    if(digit)seen['数'+digit]=true;
    const box=groups.some(g=>g.kind==='宫');
    hit.shield=box && !Game.spec.boxGuard;
    if(hit.shield){
      Game.spec.boxGuard=true;
      Game.shielded++;
    }
    // 天罚已含集齐奖励。格挡照常生效，伤害按实际扣血封顶。
    const extra=(tier>=2 ? c.extra[tier]*Game.sword : tier && !box ? c.line : 0)
      +(digit && tier!==4 ? c.digit : 0);
    hit.extra=factor?Math.min(Game.monsterHp,Robbery.damage(extra)):0;
    Game.monsterHp=Number((Game.monsterHp-hit.extra).toFixed(2));
    Game.damage=Number((Game.damage+hit.extra).toFixed(2));
    const r=BattleLog.row;
    if(r && !r.result){
      const tally=r.chords??={};
      tally[tier]=(tally[tier]||0)+1;
      r.extra=(r.extra||0)+hit.extra;
    }
    this.play(hit);
  },

  // 在完成的区域内从落笔点向两侧扩散，不锁定输入，不改格子的内容。
  play(hit){
    const {i,groups,tier,digit}=hit,n=Game.spec.size,c=this.c;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cells=document.getElementById('board').children;
    const wave=new Map();
    groups.forEach(({indices,kind},k)=>indices.forEach(j=>{
      const d=Math.abs(Math.floor(i/n)-Math.floor(j/n))+Math.abs(i%n-j%n);
      wave.set(j,{d:d+k*2,color:kind==='宫'?'#98dbc3':'#ffe18a'});
    }));
    if(digit)Game.board.forEach((v,j)=>{if(v===digit)wave.set(j,{d:2,color:'#ffb486'});});
    wave.set(i,{d:0,color:tier>=3?'#ff9965':'#ffd457'});
    for(const [j,{d,color}] of wave){
      const el=cells[j];
      if(!el)continue;
      el.animate([{boxShadow:'inset 0 0 0 3px '+color},{boxShadow:'inset 0 0 0 0 transparent'}],
        {duration:c.waveMs,delay:reduced?0:d*c.stepMs});
    }
    if(tier===4 && !reduced)cells[i]?.parentElement.animate([
      {transform:'translateY(0)'},{transform:'translateY(3px)'},{transform:'translateY(-2px)'},{transform:'none'}
    ],{delay:c.impactMs,duration:c.waveMs});
    const names=['集齐 '+digit,groups[0]?.kind==='宫'?'合宫':groups[0]?.kind==='行'?'横斩':'纵斩','双重斩击','三重斩击','天罚'];
    hit.name=names[tier]+(digit && tier>0 && tier<4?' · 集齐 '+digit:'');
    if(tier>=3 && (!Combo.pending || !Game.remaining || !Game.monsterHp))Sound.fx(tier===4?'闪电大招':'大刀');
    const now=performance.now();
    if(this.effect && this.effect.tier>tier && now-this.effect.start<c.impactMs)return;
    this.effect={...hit,start:now,reduced};
    if(Combo.pending)Game.spec.chordCue=hit.name;
  },

  pose(s,now){
    const e=this.effect;
    if(!e)return;
    const age=now-e.start,c=this.c;
    if(age>=c.duration[e.tier]){this.effect=null;return;}
    s.chord=e;
    e.age=age;
    e.t=age/c.duration[e.tier];
    if(e.reduced || e.tier<3)return;
    const u=Math.min(1,age/c.impactMs);
    s.jump=Math.max(s.jump||0,c.jump*Math.sin(u*Math.PI));
    if(e.tier===4 && u===1)s.dy+=c.shake*Math.sin(age/17)*(1-e.t);
  },

  // 手绘交叉剑气、落剑和纸签，使用战斗画布原有的逻辑坐标。
  draw(ctx,e){
    const {age,t,tier,reduced}=e;
    ctx.save();
    ctx.setTransform(2,0,0,2,0,0);
    ctx.lineJoin=ctx.lineCap='round';
    ctx.globalAlpha=Math.min(1,(1-t)*5);
    const ink='#302319',gold='#ffcf55',red='#9c311f';
    const path=(p,fill,stroke=ink,width=2)=>{
      const shape=new Path2D(p);
      if(fill){ctx.fillStyle=fill;ctx.fill(shape);}
      ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke(shape);
    };
    if(!reduced && tier>=2){
      for(let k=0;k<Math.min(3,tier);k++){
        const u=(age-k*65)/this.c.waveMs;
        if(u<0||u>=1)continue;
        ctx.save();
        ctx.translate(380,90);ctx.rotate([-.72,.74,-.11][k]);
        ctx.scale(Math.sin(Math.PI*Math.sqrt(u)),1-u);
        path('M-85 7 Q-24 -16 85 -6 Q-19 -2 -85 7Z',gold,red,1.5);
        ctx.restore();
      }
    }
    if(tier===4 && !reduced){
      const u=Math.min(1,age/this.c.impactMs);
      ctx.save();ctx.translate(380,145*u*u-6);ctx.rotate(.12);
      path('M0 0 L-14 -24 L-11 -91 L11 -91 L14 -24 Z','#fff9df',ink,3);
      path('M0 -6 L0 -90 L10 -90 L12 -25 Z',gold,red,1);
      path('M-8 -92 L-5 -128 L5 -128 L8 -92 M-33 -83 L-28 -98 L0 -93 L28 -98 L33 -83 L0 -88 Z',gold);
      path('M0 -103 L9 -93 L0 -83 L-9 -93 Z',red);
      if(u===1)path('M-65 -3 L-38 -6 L-47 -20 L-11 -2 M15 -3 L41 -25 L35 -10 L69 -5',null,red);
      ctx.restore();
    }
    if(e.shared){ctx.restore();return;}
    ctx.translate(180,30);ctx.rotate(-.045);
    ctx.textAlign='center';ctx.textBaseline='middle';
    const label=e.name+(e.shield?' +盾':'')+(e.extra?' +'+Number(e.extra.toFixed(2)):'');
    ctx.font='bold '+(tier===4?26:tier>=2?21:17)+'px '+(Config.handFont||'sans-serif');
    const w=Math.min(113,ctx.measureText(label).width/2+15);
    ctx.fillStyle=tier>=3?red:ink;
    ctx.beginPath();ctx.moveTo(-w,-16);ctx.lineTo(w+3,-19);ctx.lineTo(w-3,0);
    ctx.lineTo(w,16);ctx.lineTo(-w-2,18);ctx.lineTo(-w+4,2);ctx.fill();
    ctx.fillStyle=tier>=2?gold:'#fff8df';
    ctx.fillText(label,0,0,2*w-19);
    ctx.restore();
  }
};
