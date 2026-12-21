// 统一在示例画布的逻辑坐标内落笔，不访问战斗棋盘。
const DemoArt=(()=>{
  const ink='#493e33',red='#b53727',green='#15745a',gold='#ffd36b',paper='#fff9e8',blue='#246895';
  const unit=x=>Math.max(0,Math.min(1,x));
  const mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*unit(t));
  const cell=i=>[116+i%3*42,60+Math.floor(i/3)*42];
  const key=n=>[260+(n-1)%3*40,64+Math.floor((n-1)/3)*40];
  function tools(el,scale=1){
    const c=el.getContext('2d');
    c.setTransform(scale,0,0,scale,0,0);c.clearRect(0,0,el.width,el.height);
    c.lineCap=c.lineJoin='round';c.textAlign='center';c.textBaseline='middle';
    function at(x,y,f,k=1){c.save();c.translate(x,y);c.scale(k,k);f();c.restore();}
    function path(d,color=ink,fill=null,w=2){
      const p=new Path2D(d);
      if(fill){c.fillStyle=fill;c.fill(p);}
      c.strokeStyle=color;c.lineWidth=w;c.stroke(p);
    }
    function text(s,x,y,size=18,color=ink){
      c.fillStyle=color;c.font='bold '+size+'px "Microsoft YaHei",sans-serif';c.fillText(s,x,y);
    }
    function ring(x,y,r,k=1,color=red,w=3){
      c.beginPath();c.arc(x,y,r,-Math.PI/2,Math.PI*(2*unit(k)-.5));
      c.strokeStyle=color;c.lineWidth=w;c.stroke();
    }
    function burst(x,y,k){
      if(k<0||k>1)return;
      at(x,y,()=>{c.globalAlpha=1-k;
        for(let i=0;i<10;i++){c.rotate(Math.PI/5);path('M0 12L0 25',red,null,3);}
      },.6+k);
    }
    return {c,at,path,text,ring,burst};
  }
  function paint(el,{id,t,bad,tier,label,moves,digits,seconds,release}){
    const {c,at,path,text,ring,burst}=tools(el);
    const {dungeon:d,mobs:m,lake:q}=Config;
    const done=moves.filter(a=>a.at<=t&&!a.miss),n=done.length;
    const has=i=>done.some(a=>a.i===i);
    const last=moves.filter(a=>a.at<=t).at(-1);
    const end=bad?.68:.62,active=t<end,phase=unit((t-end)*4);
    const bob=Math.sin(t*32)*3,progress=unit((t-.12)/(end-.12));
    const side=(s,y=137,color=ink,size=17)=>text(s,46,y,size,color);
    const heart=(loss,y=134)=>side('−'+loss+' ♥',y,red,21);
    const lock=()=>path('M-12 -3H12V14H-12ZM-8 -3V-9a8 8 0 0 1 16 0V-3M0 3v5',ink,'#d6b997',3);
    const flame=()=>path('M0 16Q-17 10 -9 -6L-5 0Q3 -6 0 -17Q20 8 0 16Z',red,'#ff9838');
    const clock=()=>{
      ring(45,67,21,1,ink);path('M45 53V67L56 73M39 40H51');
      const u=unit((t-.68)*5);
      text('-'+m.penalty[tier]+'秒',155-110*u,126-20*u,22,red);
    };
    const king=id==='king',link=id==='link'||king&&t>=.46&&t<.81;
    const trap=(id==='trap'||king)&&t<release;
    const fire=id==='fire'&&t<.84,chain=id==='chain'&&t<.84;
    const warning=id==='queen'&&t>=.63&&t<.82;
    const locked=chain?[2,5,8]:id==='queen'?q.even.filter(v=>v!==2||n<q.need||bad&&t>=.82):[];
    text(label,190,17,22,bad&&t>.55?red:n?green:ink);
    const focus=moves.find(a=>a.at>t);
    const number=a=>a.miss&&id==='thief'?9:digits[a.i];
    const speed=moves.length>3?.08:moves.length>1?.17:.36;
    const u=focus?1-(focus.at-t)/speed:0;
    for(let i=0;i<9;i++){
      const [x,y]=cell(i),v=i+1,[a,b]=key(v);
      const danger=(active&&((id==='imp'||id==='bomb')&&i===4||id==='archer'&&i>=3&&i<=5))
        ||fire&&[2,4,6].includes(i)||trap&&i===4;
      const miss=last?.miss&&last.i===i&&t-last.at<.16;
      c.fillStyle=miss?'#ff9586':has(i)?'#c5ecd6':u>.35&&focus.i===i?'#ffe391':danger?'#ffd0ba':paper;
      c.fillRect(x-21,y-21,42,42);
      if(has(i)||([6,2].includes(i)&&!['king','trap','bet','queen','dark','fire','bomb'].includes(id)&&!moves.some(a=>a.i===i)))
        text(digits[i],x,y,26,has(i)?green:ink);
      if(fire&&danger)at(x,y+bob/2,flame);
      at(a,b,()=>{
        const selected=u>.7&&number(focus)===v;
        path('M-16 -16L16 -17L17 15L-17 17Z',warning&&v===2?red:ink,selected?gold:paper);
        text(v,0,0,22);
        if(locked.includes(v))at(9,7,lock,.68);
        if(warning&&v===2)ring(0,0,18,(.82-t)/.19);
      });
    }
    path('M95 39L221 38L222 165L95 166ZM137 40L136 165M179 39V164M95 81L221 80M95 123H221',ink,null,2.2);
    if(['imp','bat','archer','bomb'].includes(id)&&active){
      ring(45,70,31,1-progress);side(Math.ceil(seconds*(1-progress))+'秒',117,red);
    }
    if(id==='imp'&&active){
      const y=102-55*(1-unit(t*7));ring(158,y,13);
      at(158,y,()=>path('M-19 0H-7M7 0H19M0 -19V-7M0 7V19',red));
    }
    if(id==='archer'){
      if(active)path('M67 102H216L207 95M216 102L207 109',red);
      else if(!bad)path('M102 98L147 107L142 100M169 106L210 96L201 93M210 96L205 104',green,null,3);
    }
    if(id==='bomb'){
      const pct=active?unit(t*7):bad?1:1-unit(phase*2);
      const x=45+113*pct,y=70+32*pct-32*Math.sin(Math.PI*pct);
      if(active||!bad&&phase<.5){
        at(x,y,()=>{
          c.fillStyle=ink;c.strokeStyle=ink;c.lineWidth=2;
          MobArt.bomb(c,{x:0,y:0},{x:0,y:0},0);
          at(10*(1-progress),-10-3*(1-progress),flame,.32+Math.sin(t*150)*.07);
        },1.35);
      }else burst(x,y,bad?phase:phase*2-1);
      if(!active&&bad)for(const i of [1,3,5,7].slice(0,m.burnCount))at(...cell(i),()=>{
        c.fillStyle='#674330';c.fillRect(-19,-19,38,38);at(0,bob,flame,.72);
      });
    }
    if(!active&&bad&&['imp','archer','bomb'].includes(id)){
      if(m.arrowHitsHp(id))heart(m.arrowCost);else clock();
    }
    if(id==='shield'){
      at(45,79+bob,()=>{
        if(n){path('M-11 -23H-29V3L-17 20L-20 0L-9 -6Z',green,gold);
          path('M12 -21H29V0L14 21L11 5L21 -5Z',green,gold);}
        else{path('M-25 -24H25V0Q24 17 0 29Q-24 17 -25 0Z',ink,gold);text(7,0,0,28);}
      });
      if(bad&&t>.36){
        const second=t>.68;
        side(second?'命中':'格挡',135,second?red:ink);
        burst(45,80,((t-(second?.68:.36))*5));
        if(t<(second?.84:.52))path(second?'M12 110L78 48':'M12 48L78 110',red,null,5);
      }
    }
    if(id==='bat'){
      at(43+49*progress*(bad?1:1-phase),71+bob,()=>{
        path('M0 0Q-13 -20 -32 -13L-24 9Q-14 0 0 17Q14 0 24 9L32 -13Q13 -20 0 0Z',ink,'#76677b');
        text('••',0,3,16,paper);
      },n?1-.55*phase:1);
      if(bad&&!active){heart(m.heal);side('+'+m.heal+' ♥',52,green);}
    }
    if(id==='thief'){
      const p=unit(t*5)-(bad?0:unit((t-.7)*5));
      at(146-102*p,73+bob,()=>path('M-15 -22H15Q15 -9 0 0Q15 9 15 22H-15Q-15 9 0 0Q-15 -9 -15 -22Z',ink,gold));
      side((p<.5&&t>.7?'+':'−')+m.loot+'秒',112,p<.5&&t>.7?green:red);
      side((bad&&t>=.7?0:n)+' / '+m.streak,144,ink,21);
      if(bad&&t>=.7)text('×',200,60,34,red);
    }
    if(id==='fire'||id==='chain'){
      at(45,82+bob,fire?flame:chain?lock:()=>text('✓',0,0,27,green),1.6);
      if(last?.miss&&t<.84)text('×',...cell(last.i),34,red);
    }
    if(id==='trap'||king){
      if(trap)at(...cell(4),()=>{
        for(const s of [-1,1])at(0,s*(5+bob),()=>{c.scale(.85,s*.85);
          path('M-20 0L-16 -6L-11 1L-6 -5L0 2L6 -5L11 1L16 -6L20 0Q1 25 -20 0Z',ink,'#b4a593');});
      });
      else if(!king||t<.46){burst(...cell(4),(t-release)*7);if(bad)heart(d.cost);}
      if(king){
        const hp=t<.46?1:t<.91?d.middle:d.last;
        side('♛',64,ink,34);side(Math.round(hp*100)+'%',97,red);
        c.fillStyle=red;c.fillRect(12,112,68*hp,6);
      }else if(!bad)side(n+'/'+d.release,86,green,23);
    }
    if(id==='crack'){
      if(!has(4))at(...cell(4),()=>{
        if(n>=d.hits){c.fillStyle=ink;c.fillRect(-19,-19,38,38);text(d.collapse/1000,0,0,20,paper);}
        else{path('M-10 -19L-3 -9L-8 -3L3 5L-2 10L9 19M-8 -3L-17 0');
          if(n)path('M3 5L11 -7L18 -6',red);
          if(n>1)path('M-2 10L-13 9L-18 15M3 5L17 12',red);}
      });
      side(bad?n+'/'+d.hits:'+'+d.seconds+'秒',92,bad?red:green,22);
    }
    if(link&&t<(king?.81:.7)){
      c.save();c.setLineDash([6,4]);c.lineDashOffset=-t*90;path('M116 102L200 144',red,null,3);c.restore();
      for(const i of [3,8])if(!has(i)){
        ring(...cell(i),16);const left=1-(t-(king?.61:.32))/(king?.2:.38);
        text(has(3)?Math.ceil(d.link/1000*left):'∞',...cell(i),22,red);
      }
    }else if((king&&t>=.81&&t<.91||id==='link')&&bad)heart(d.cost);
    if(id==='bet'){
      for(let i=0;i<3;i++){
        if(!has(i)&&n<d.limit)at(...cell(i),()=>{ring(0,0,13,1,'#b5801c',6);text('金',0,0,15);});
        if(!has(i+6))at(...cell(i+6),()=>{
          path('M-16 14V-6Q-16 -15 -9 -15H9Q16 -15 16 -6V14ZM-16 -6H16',ink,i&&!has(i+5)?'#c8bda8':gold);
          text('ⅠⅡⅢ'[i],0,4,15);
        });
      }
      if(bad&&t>.18)heart(Config.wrongDamage*d.double);
      if(!bad){side('+'+(Math.min(n,d.coins)*d.coinGold+(n===6?d.chestGold:0))+'金',76,green);
        if(n>=3)side('✦ 魔法',108,green);if(n===6)side('＋道具',140,green);}
    }
    if(id==='dark'){
      const lights=d.lights-(t>.22?1:0)+(has(8)?1:0)-(bad&&t>.58?1:0);
      for(let i=0;i<d.lights;i++)at(23+i%2*39,77+Math.floor(i/2)*59,()=>{
        path('M-7 -10H7V14H-7Z',ink,paper);if(i<lights)at(0,-20,flame,.6);
      });
      for(const [i,start] of [[0,.12],[2,bad?.48:2]]){
        const k=has(4)?1-unit((t-.54)*8):unit((t-start)*9);
        if(k<1)text(digits[i],...mix(cell(i),cell(4),k),24,ink);
      }
      if(!has(4))at(...cell(4),()=>{c.scale(1,.8+bob/10);path('M-17 -6Q0 -17 17 -6Q0 28 -17 -6Z',red,ink);path('M-10 -7L-6 0L-3 -8M3 -8L7 0L10 -7',paper);});
      if(has(8))side('8 ✓',157,green);
    }
    if(id==='queen'){
      side('♛',72,ink,40);side(Math.min(n,q.need)+'/'+q.need,116,green,21);
      burst(...key(2),(t-.515)*9);
      if(warning)side(Math.ceil(q.warning/1000*(.82-t)/.19)+'秒',148,red);
    }
    if(id==='pack'){
      for(let i=1;i<=4;i++){
        const hurt=i===3&&has(1)||i===1&&has(4);
        at(23+(i-1)%2*40+(bad&&i===3&&t>.57?25:0),76+(i>2?62:0)+(hurt?bob:0),()=>{
          text(i,0,-24,17);path('M-16 -15L-5 -8H5L16 -15L13 5L0 16L-13 5Z',ink,hurt?'#ef8972':'#b7aca2');
          path('M-9 -3L-4 0M9 -3L4 0M-2 7H2',ink);
        });
      }
      if(bad&&t>.57)heart(Config.wolf.loss,163);
    }
    // 点格后移向数字键，错误尝试也只在样例中显示。
    let pos=[350,120],press=0;
    if(focus&&u>0){
      const from=last?mix(key(number(last)),pos,(focus.at-speed-last.at)*7):pos;
      pos=u<.42?mix(from,cell(focus.i),u/.36):mix(cell(focus.i),key(number(focus)),(u-.42)/.53);
      press=Math.max(0,1-Math.abs(u-.4)*12);
    }else if(last){
      const k=unit((t-last.at)*7);pos=mix(key(number(last)),pos,k);press=1-k;
    }
    at(...pos,()=>{
      if(press)ring(0,0,9+press*6,1,blue);
      path('M-4 22L-5 4Q-4 -5 2 1L5 15Q10 11 13 16Q18 13 21 19Q29 16 29 26L27 42L6 45L-10 29Q-18 17 -10 17Z',ink,'#ffe1ba',2.6);
      path('M5 15L6 22M13 16L14 22M21 19L22 24M4 44L29 40L31 50L6 54Z',ink,blue);
    },.9-.15*press);
  }
  function weapon(el,id,t){
    const {c,path,text,ring}=tools(el,2);
    const aim=id.startsWith('aim'),bomb=id.startsWith('bomb'),dual=id==='aim2';
    const go=dual?.66:.54,second=dual&&t>.37;
    const offset=[0,3,1,4,2,5],data=Array.from({length:36},(_,i)=>(offset[Math.floor(i/6)]+i%6)%6+1);
    const given=[0,4,8,16,19,24,35];
    const empty=data.map((_,i)=>i).filter(i=>!given.includes(i));
    const row=empty.filter(i=>Math.floor(i/6)===2).slice(0,Config.weapons.arrowLimit);
    const col=empty.filter(i=>i%6===2).slice(0,Config.weapons.arrowLimit);
    const first=dual?.34:go;
    const cursor=aim?(second?[161,70]:[161,31]):bomb?[67,45]:id==='arrow'?[61,47]:[67,47];
    const pos=mix(second?[161,31]:[204,91],cursor,second?(t-.37)/.16:t/.23);
    const click=Math.min(Math.abs(t-go),Math.abs(t-first));
    for(let i=0;i<36;i++){
      const x=35+i%6*16,y=15+Math.floor(i/6)*16;
      const box=Math.floor(i/12)*2+Number(i%6>=3);
      const mark=aim?data[i]===1||second&&data[i]===5:bomb?box===2||id==='bomb2'&&t>.72&&box===1:
        row.includes(i)||id==='arrow2'&&col.includes(i);
      const visible=given.includes(i),filled=t>=go&&mark&&!visible;
      const lit=t>.22&&mark&&(aim?visible:!visible);
      c.fillStyle=filled?'#b3e4ca':lit?gold:paper;c.fillRect(x-8,y-8,16,16);
      c.strokeStyle='#b9a98f';c.lineWidth=.7;c.strokeRect(x-8,y-8,16,16);
      if(visible||filled)text(data[i],x,y,13,filled?green:ink);
    }
    path('M27 7H123V103H27ZM75 7V103M27 39H123M27 71H123',ink,null,1.7);
    if(aim)for(const [v,y] of [[1,31],[5,70]]){
      c.fillStyle=t>.22&&(v===1||second)?gold:paper;c.fillRect(147,y-14,28,28);
      c.strokeStyle=ink;c.strokeRect(147,y-14,28,28);text(v,161,y,18);
    }
    if(!aim)text(bomb?'选一宫':id==='arrow'?'靠边选行':'横竖齐射',172,42,15);
    if(t>go)text(id==='bomb2'&&t>.72?'再炸一宫':'填好！',172,96,15,green);
    const [x,y]=t>go?mix(cursor,[194,61],(t-go)*6):pos;
    if(click<.09)ring(x,y,5+click*90,1,red,2);
    c.save();c.translate(x,y);path('M0 0L3 22L9 16L15 25L20 22L14 13L22 12Z',ink,paper);c.restore();
  }
  return {paint,weapon};
})();
