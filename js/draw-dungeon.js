// 机关层独立于格子的文字，保留选中、高亮、笔记和道具瞄准。
const DungeonArt={
  explain(page,d){
    const c=Config.dungeon;
    const [name,text]={
      trap:['捕兽夹','每填对 '+c.release+' 个普通格，随机解除一个夹子。直接填对夹子格会扣 '+c.cost+' 心，造成 '+c.double+' 倍伤害。'],
      crack:['裂开的地板','每填对一个上下左右的邻格，裂纹加深一次。第 '+c.hits+' 次塌陷，封住 '+c.collapse/1000+' 秒。提前填对裂纹格可加 '+c.seconds+' 秒。'],
      link:['诅咒双生格','先想好红线两端的答案。填中一端后 '+c.link/1000+' 秒内填对另一端，第二击造成 '+c.multiple+' 倍伤害，超时扣 '+c.cost+' 心。'],
      bet:['魔王的赌注','“我赌你不敢先填它们。” 前 '+c.limit+' 格内每填对一枚金币得 '+c.coinGold+' 金币，集齐三枚可抽魔法，填错金币格伤害翻倍。按 Ⅰ、Ⅱ、Ⅲ 顺序开箱可另得 '+c.chestGold+' 金币和普通道具。'],
      dark:['吃人的棋盘','每 '+c.bite/1000+' 秒，嘴巴吃掉一个数字。填对嘴巴所在格可让它全部吐回。每 '+c.fade/1000+' 秒熄灭一根蜡烛，填完一种数字可点亮一根。'],
      king:['活着的地牢','开场有捕兽夹，每 '+c.release+' 个普通格解开一个，强填扣心并造成双倍伤害。魔王剩 '+Math.round(c.middle*100)+'% 血量时出现双生格，红线两端须在 '+c.link/1000+' 秒内解开。']
    }[d.kind];
    page.insertAdjacentHTML('beforeend','<div class="combatHelp"><b>'+name+'</b>　'+text+'</div>');
  },
  // 按棋盘实际位置缩放，边缘留给蜡烛。
  frame(d,s){
    if(!d || !['playing','weapon','magic','rolling'].includes(Game.status)){
      if(this.layer)this.layer.style.display='none';
      return;
    }
    if(!this.layer){
      const l=this.layer=document.createElement('canvas');
      l.width=l.height=1188;
      l.style.cssText='position:fixed;pointer-events:none;z-index:2';
      document.body.append(l);
    }
    const l=this.layer,board=document.getElementById('board'),r=board.getBoundingClientRect();
    if(!r.width)return;
    l.style.display='block';
    const unit=board.clientWidth/9;
    Object.assign(l.style,{left:r.left+board.clientLeft-unit+'px',top:r.top+board.clientTop-unit+'px',
      width:unit*11+'px',height:unit*11+'px'});
    const c=l.getContext('2d'),t=s.now,cfg=Config.dungeon;
    c.setTransform(2,0,0,2,108,108);c.clearRect(-54,-54,594,594);
    c.lineCap=c.lineJoin='round';c.textAlign='center';c.textBaseline='middle';
    const {at,path,oval}=WitchArt.pen(c), ink='#38271f',red='#ac2f29',gold='#edb83d';
    const x=i=>27+i%9*54,y=i=>27+Math.floor(i/9)*54;
    const cell=(i,paint)=>{
      if(Skills.burns.has(i)||board.children[i].classList.contains('error'))return;
      at(x(i),y(i),1,paint);
    };
    const text=(str,size,color,dy=0)=>{c.fillStyle=color;c.font='bold '+size+'px serif';c.fillText(str,0,dy);};
    const sec=end=>Math.max(0,Math.ceil((end-t)/1000));
    for(const i of d.traps)cell(i,()=>{
      oval(0,9,20,9,'#e4cbb4',ink);
      const gap=3*Math.max(0,Math.sin(t/218+i))**8;
      for(const side of [-1,1])at(0,side*(4+gap),1,()=>{
        c.scale(1,side);
        path('M-20 0L-16 -6L-11 1L-6 -5L0 2L6 -5L11 1L16 -6L20 0Q1 25 -20 0Z',2,'#b4a593',ink);
      });
      oval(0,0,5,4,red);
    });
    for(const a of d.cracks)cell(a.i,()=>{
      if(a.until){
        path('M-22 -22L-4 -17L16 -24L23 -5L17 19L-6 24L-22 15Z',2,ink);
        text(sec(a.until),22,'white');return;
      }
      path('M-13 -24L-4 -10L-10 -4L4 6L-3 12L11 24M-10 -4L-21 0',3,null,ink);
      if(a.hits)path('M4 6L14 -9L21 -8L24 -19',3,null,red);
      if(a.hits>1)path('M-3 12L-15 10L-24 18M4 6L21 13',4,null,red);
      at(14,-15,1,()=>text('+'+cfg.seconds,13,'#14654e'));
    });
    for(const [k,p] of d.links.entries()){
      const [a,b]=p.cells;
      c.save();c.globalAlpha=.62;c.setLineDash([6,4]);c.lineDashOffset=-t/90;
      path('M'+x(a)+' '+y(a)+'L'+x(b)+' '+y(b),2.5,null,red);c.restore();
      for(const i of p.cells)if(!Game.board[i])cell(i,()=>{
        oval(0,0,18,18,p.end?red:'#fff1e3',red);
        if(p.end)text(sec(p.end),24,'#fff');
        else{
          path('M-12 1C-12 -16 12 17 12 0C12 -16 -12 17 -12 1',3,null,red);
          text(k?'Ⅱ':'Ⅰ',12,red,12);
        }
      });
    }
    d.boxes.forEach((i,k)=>{
      if(k<d.opened)return;
      cell(i,()=>{
        path('M-19 16V-6Q-19 -17 -11 -17H11Q19 -17 19 -6V16ZM-19 -6H19',2,k===d.opened?gold:'#c8bda8');
        if(k>d.opened)path('M-5 -8V-14Q0 -22 5 -14V-8',2);
        text(['Ⅰ','Ⅱ','Ⅲ'][k],17,ink,6);
      });
    });
    // 魔王逐枚放下赌注，数字角标记录还有几次机会。
    const deal=(t-d.dealt)/cfg.deal;
    for(const [k,i] of d.coins.entries())cell(i,()=>{
      if(deal<1){
        const u=Math.min(1,Math.max(0,deal*cfg.coins-k));
        if(u<1){
          c.save();c.globalAlpha=.55;
          oval(0,0,17,17,'#ffe08c','#93591d');text('¥',21,ink);
          c.restore();
        }
        if(!u)return;
        c.translate((486-x(i))*(1-u),(-29-y(i))*(1-u));
        if(u<.97)path('M95 -48Q28 -64 2 -19L-18 -12L-20 8L-8 -3L5 -4L17 9L16 -14L45 -27L110 -21Z',3,'#302728');
      }
      oval(0,0,18,19,'#efa927','#854416');oval(0,0,14,15,'#ffdb64','#a56715');
      text('¥',23,'#86501c',1);
      at(16,16,1,()=>{oval(0,0,9,9,ink,null);text(cfg.limit-d.steps,13,'white');});
    });
    if(d.kind==='dark'){
      for(let k=0;k<4;k++){
        const right=k%2, bottom=k>1;
        const lit=k<d.lights && !(k===3 && d.run!=null && t-d.run<cfg.relight/2);
        at(right?500:-14,bottom?452:39,1,()=>{
          path('M-7 13V-9H7V13ZM0 -9V-15',2,lit?'#ffdfa4':'#aea8a0');
          if(lit)at(0,-15,1,()=>path('M0 1Q-10 -2 0 -17Q11 -2 0 1',1,'#ffc94c','#a24316'),.16*Math.sin(t/90));
        });
        if(!lit){
          const g=c.createRadialGradient(right*486,+bottom*486,16,right*486,+bottom*486,350);
          g.addColorStop(0,'#151127ed');g.addColorStop(.66,'#211b34aa');g.addColorStop(1,'#16102300');
          c.fillStyle=g;c.fillRect(0,0,486,486);
          if(!d.lights)at(right?431:55,bottom?430:54,1,()=>{
            c.scale(1,.12+.88*Math.abs(Math.sin(t/730+k)));
            path('M-24 -6L-5 1Q-18 11 -24 -6M24 -6L5 1Q18 11 24 -6',0,'#ffdb83');
          });
        }
      }
      if(d.mouth!=null&&!board.children[d.mouth].matches(':hover'))cell(d.mouth,()=>{
        at(0,-3,1,()=>{
          c.scale(1,.7+.3*Math.sin(t/250));
          path('M-22 -10Q0 0 22 -10Q14 30 -13 15Z',2,'#471626');
          path('M-18 -8L-11 4L-6 -5L0 3L6 -5L11 4L18 -8Q0 0 -18 -8',1,'#fff');
        });
        text(sec(d.bite),14,red,19);
      });
    }
  },
  // 拿下面具露出旧头巾，刻字的光照回棋盘。
  reveal(){
    if(this.layer)this.layer.style.display='none';
    const el=document.createElement('dialog');
    el.style.cssText='background:#18161cec;color:#fff6dd;width:min(90vw,610px);padding:18px;border:2px solid #ac996b;top:6vh;bottom:auto;margin:0 auto';
    el.innerHTML='<canvas width="900" height="290" style="width:100%"></canvas><p style="font-size:clamp(16px,2.7vh,24px);color:inherit"></p>';
    document.body.append(el);el.showModal();el.oncancel=e=>e.preventDefault();
    const c=el.firstChild.getContext('2d'),{at,path,oval}=WitchArt.pen(c);
    const ms=Config.dungeon.revealMs, start=performance.now();
    const lights=[...document.querySelectorAll('#board .cell')].filter((_,i)=>Game.board[i]).map((cell,i)=>
      cell.animate({color:['#fff6c4','#f7bd35','#fff6c4'],textShadow:['0 0 2px #ffa600','0 0 16px #ffad00','0 0 2px #ffa600']},{duration:1300,iterations:Infinity,delay:17*i}));
    return new Promise(resolve=>{
      const finish=()=>{if(!el.open)return;lights.forEach(a=>a.cancel());el.close();el.remove();resolve();};
      el.onclick=finish;
      el.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')finish();};
      const lines=['你以为，这些数字是用来杀死我的吗？','再仔细看看。','你每解开一个。','就离我的位子更近一步。'];
      const draw=t=>{
        if(!el.open)return;
        const u=Math.min(1,(t-start)/ms),v=Math.min(1,u*3);
        if(u>=1)return finish();
        c.clearRect(0,0,900,290);
        at(440,145,2,()=>{
          path('M-38 -8L-85 -26L-65 -6L-85 11L-33 2Z',2,'#bf9a70');
          oval(0,0,44,44,'#e1dbcb');
          path('M-43 -5L42 -14M-42 -14L38 -23M0 44V95',5);
          for(const x of [-14,14])oval(x,6,4,7,'#241f24');
          path('M-15 24Q0 35 15 24',3);
          at(108*v,32*v,1,()=>{
            path('M-58 -64L-26 -38L0 -48L26 -38L58 -64L39 22L0 56L-39 22Z',3,'#4a4547','#d5c8a0');
            path('M-32 -11L-6 0L-22 7ZM32 -11L6 0L22 7Z',2,'#eacc87');
          },v*.4);
        });
        el.lastChild.textContent=lines[Math.floor(u*lines.length)];
        requestAnimationFrame(draw);
      };
      requestAnimationFrame(draw);
    });
  }
};
