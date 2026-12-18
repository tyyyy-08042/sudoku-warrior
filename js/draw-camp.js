// 火光、人物和投票后的剪影共用一组营地坐标。
const CampArt={
  seats:[77,210,430,563],
  // 投票前四人的眼睛、动作与真实身份无关。
  person(c,i,look,propsOnly=false,stand=0){
    const {path,oval,at}=WitchArt.pen(c),ink='#171516',paper='#ffedc9';
    if(!propsOnly){
      // 帽子先生收腿起身，双脚始终着地。
      const foot=36-20*stand,knee=24-15*stand;
      path(`M${-foot} 0L${-knee} -25L0 ${-21-22*stand}L${knee} -25L${foot} 0`,6);
      c.translate(0,-22*stand);
      path('M0 -21L0 -61M-23 -22L0 -51L24 -22',6);
      oval(0,-78,24,24,paper);
      for(const x of [-8,8])oval(x+look*5,-78,2,4,ink,null);
      if(i===2)path('M-20 -88Q-36 -64 -24 -55M18 -91Q33 -68 26 -56M-17 -96L-8 -85L3 -99',5);
      if(i===1)path('M-18 -68Q0 -54 17 -68L5 -37L-12 -50Z',2,'#e7dfcb');
      if(i===3)path('M-17 -87L-4 -82M6 -82L17 -88',4);
      if(i===4)path('M-24 -84L24 -91L22 -83L-23 -77L-43 -68L-34 -79L-49 -90Z',3,'#a44a36');
    }
    at(0,propsOnly?(i===0?92:10):0,1,()=>{
      if(i===0)path('M-33 -92L-19 -94L-22 -124L19 -124L21 -96L34 -94L35 -89L-34 -87ZM-18 -99L20 -101',3,'#514542');
      if(i===1)path('M-27 3L-29 -57Q-21 -78 -14 -58',5,'','#886240');
      if(i===2){
        oval(0,-19,12,15,'#dfb789');oval(-8,-50,5,15,paper);oval(6,-50,5,14,paper);
        oval(0,-36,15,12,paper);path('M-7 -39L-4 -35M-7 -35L-4 -39M6 -38V-36',2);
      }
      if(i===3){
        path('M29 -94Q68 -43 22 0',5,'','#986536');
        path('M29 -94L22 0M8 -4L43 -88L35 -82M43 -88L46 -78',2);
      }
    },propsOnly&&i!==0?-.8:0);
  },
  // 狼首用于营地投影和战斗，眼睛在扑击前变红。
  wolf(c,red=false){
    const {path,oval}=WitchArt.pen(c);
    path('M-28 -5L-39 -42L-13 -28L10 -29L37 -45L30 -10L39 6L28 4L30 15L11 13L0 30L-15 13L-33 18L-28 5L-39 8Z',3,'#19181c');
    path('M-27 -16L-7 -8L-11 -3L-20 -5ZM26 -16L7 -8L11 -3L21 -5Z',0,red?'#ff4530':'#ffe1a8');
    path('M-23 3L-13 14L-12 8L0 17L13 8L14 15L24 3Q0 17 -23 3',1,'#fff6d4');
    oval(0,3,5,3,'#887369',null);
  },
  scene(c,q,t){
    const {at,path,oval}=WitchArt.pen(c),p=q.phase;
    const ms=Math.max(0,t-Camp.start),ramp=v=>Math.max(0,Math.min(1,v));
    const rise=ramp(ms/600),fall=['fallen','caught'].includes(p);
    const daylight=fall||p==='morning'||p==='reward', empty=['empty','blood','loot'].includes(p);
    if(p==='confirm'){
      const z=1+rise*.85;
      c.translate(320,185);c.scale(z,z);
      c.translate(-320-(this.seats[q.focus]-320)*rise,-185);
    }
    if(!['intro','second','choice'].includes(p))t=0;
    const sky=c.createLinearGradient(0,0,0,245);
    sky.addColorStop(0,daylight?'#807b88':'#141523');
    sky.addColorStop(1,daylight?'#ffd6a6':'#686174');
    c.fillStyle=sky;c.fillRect(0,0,640,320);
    oval(321,58,37,37,'#ffedc9',null);
    if(!daylight){
      oval(336,48,32,32,'#282636',null);
      for(let i=0;i<38;i++)oval(i*97%640,i*71%120,1,1,'#ffe1af',null);
    }
    for(let j=0;j<2;j++)for(let i=0;i<22;i++)at(i*32,208+j*18,.53+(i*47%60)/100,()=>{
      path('M0 -185L-38 -92L-20 -98L-52 -43L-32 -50L-65 0H65L28 -52L52 -44L20 -99L38 -90Z',0,j?'#26252d':'#444051');
    });
    path('M0 183Q251 151 640 190V320H0Z',0,daylight?'#a99789':'#514140');
    const glow=['intro','second'].includes(p)?ramp(ms/1200):p==='rules'&&q.part?1-.85*Math.sin(Math.PI*ramp(ms/1050)):1;
    c.globalAlpha=glow;
    const light=c.createRadialGradient(320,239,0,320,239,314+8*Math.sin(t/118));
    light.addColorStop(0,daylight?'#fbe4bc':'#ffb347');light.addColorStop(1,'#ffa75500');
    c.fillStyle=light;c.fillRect(0,0,640,320);
    c.globalAlpha=1;
    if(p==='fifth'){
      if(!q.zoomStart)q.zoomStart=t;
      const z=1-Math.min(1,(t-q.zoomStart)/2600);
      c.translate(238,221);c.scale(1+z*1.5,1+z*1.5);c.translate(-238,-221);
      at(238,230,1,()=>{this.person(c,4,1);path('M0 -48L37 -62L40 -92',5);});
      at(505,239,.91,()=>this.person(c,4,-1));
    }else if(p==='loot'){
      at(320,135,2,()=>{path('M-52 -10Q0 70 52 -10',3);
        for(let x=-2;x<=2;x++)at(x*15,29-x*x*2,1,()=>path('M-7 0H7Q8 16 -6 25Q-2 11 -7 0Z',2,'#fff3d5'));});
    }else{
      this.seats.forEach((x,i)=>{
        const down=fall&&i===q.focus, row=['vote','confirm','night','morning'].includes(p)||fall;
        if(p==='intro'||p==='meet'&&i>q.part||i===q.dead&&!down)return;
        const live=Camp.ids.filter(j=>j!==q.dead&&j!==q.focus);
        const speaking=p==='testify'&&Camp.ids.filter(j=>j!==q.dead)[q.part]===i;
        const enter=p==='meet'&&i===q.part?rise:p==='morning'&&i!==q.focus?
          ramp(ms/Camp.c.nightMs*live.length-live.indexOf(i)):1;
        const y=row?218:i===1||i===2?194:232;
        c.save();
        c.globalAlpha=enter*(p==='testify'&&!speaking ? .32 : 1);
        c.translate((1-enter)*Math.sign(x-320)*65,0);
        oval(x,y+5,54,10,'#21181888',null);
        if(p==='reveal')at(x,y-112,1.64,()=>this.wolf(c,true));
        if(speaking||p==='confirm'&&q.focus===i)oval(x,y+7,49,7,null,'#ffe29e');
        const stand=p==='rules'&&i===0?(q.part?1:rise):0;
        at(x,y,1+stand*.08+(speaking ? .08 : 0),()=>{
          if(down&&p==='caught'&&rise>.8)return at(0,-15,1.18,()=>this.wolf(c,true));
          this.person(c,i,p==='draw'?0:Math.sign(320-x),empty,stand);
          if(q.night===2 && i===q.stain && p==='play')path('M9 -66l3 5',3,'','#84372d');
        },down?rise*(x>320?-1:1)*1.47:0);
        if(!empty&&!down){
          c.fillStyle='#fff1d2';c.font='bold 17px serif';c.textAlign='center';
          c.fillText(Camp.names[i],x,y+36);
        }
        c.restore();
      });
      // 按笔顺描出死者的数字。
      if(p==='fallen'&&q.dead===q.focus){
        const n=q.answer[q.cells[q.dead]];
        const strokes=[null,'M-8 -12L0 -20V19','M-13 -10C-10 -34 24 -18 8 -1L-13 18H14','M-12 -17Q20 -26 0 0Q25 8 3 19L-12 16','M8 -20L-14 7H15M8 -20V20'];
        c.save();c.translate(320,280);c.setLineDash([150,150]);c.lineDashOffset=150*(1-ramp((ms-600)/1150));
        path(strokes[n],5,'','#563627');c.restore();
      }
      if(p==='blood'||p==='empty')path('M262 211L350 187L385 192L359 200L393 210L343 207L265 223Z',3,'#ac4933');

      if(p==='play'||p==='draw')at(320,316,.65,()=>this.person(c,4,0));
      if(p==='draw')path('M339 299L369 223L379 210L377 232L345 300ZM343 272L363 280',2,'#eee');
      if(q.clap && p==='fallen' && ms>1800)at(168,303,.87,()=>{
        const dx=12+10*Math.sin(ms/88);
        oval(0,-50,18,18,'#221a22');path('M-16 -60L-20 -77L-5 -69L0 -83L7 -69L19 -77L16 -60ZM0 -40L-22 0H22Z',2,'#221a22');
        for(const side of [-1,1])path('M0 -24L'+side*28+' -18L'+side*dx+' -39',6);
      });
    }
    if(p!=='loot'){
      path('M283 238L357 223M286 222L352 238',9,'','#30231d');
      c.globalAlpha=glow;
      if(!daylight&&!empty)for(let i=-1;i<=1;i++)at(320+17*i,229,1,()=>{
        c.scale(.85,1-.33*Math.abs(i)+.12*Math.sin(t/110+i));
        path('M-18 0Q-33 -27 -7 -51L-6 -32Q15 -55 5 -85Q49 -34 17 0Z',1,i?'#e97836':'#ffe293','#ed7025');
        for(let k=0;k<4;k++)oval(Math.sin(k*21+t/441)*16,-(t/19+k*31)%116,1.4,2,'#ffd468',null);
      },i*.32);
    }
    c.globalAlpha=1;
    const dark=p==='morning'?1-ramp(ms/320):q.dark;
    if(dark){c.fillStyle='rgba(0,0,0,'+dark+')';c.fillRect(0,0,640,320);}
  },
  // 两排错开，血条跟随目标。被击倒的狼只剩下断开的编号。
  pack(c,s){
    const a=Game.spec.pack, cfg=Config.wolf,{at,path}=WitchArt.pen(c);
    a.hp.forEach((hp,i)=>{
      const x=347+i%2*68+(i>1?15:0),y=47+Math.floor(i/2)*54;
      const warn=i===a.attacker && a.due-s.now<=cfg.warn;
      const leap=i===a.biter?Math.sin(Math.min(1,(s.now-a.leap)/cfg.leap)*Math.PI):0;
      const hurt=i===a.hit&&s.now-a.when<cfg.leap;
      at(x-leap*91,y-leap*13,1,()=>{
        if(!hp){path('M-10 -7L10 7M-10 7L10 -7',2);return;}
        at(hurt?3:0,0,warn ? .55 : .46,()=>this.wolf(c,warn||hurt));
        c.fillStyle='#222';c.fillRect(-25,16,50,6);
        c.fillStyle=warn?'#f33125':'#da7852';c.fillRect(-24,17,48*hp/a.max,4);
        c.font='bold 15px Arial';c.textAlign='center';c.fillStyle=warn?'#b72c20':'#211f1b';
        c.fillText(i+1,-25,6);
      });
    });
  }
};
