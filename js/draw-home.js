// 回家分镜。前三幕和末幕留在黑白纸面上。
function drawHome({double,c,age,t,index,story,at,path,oval,wash,warrior,princess,dog,compass,ease,head}) {
  const ink='#1b1b1b', white='#fafafa';
  // 斜铺的地砖把视线引向木门。
  function dungeon() {
    wash('#383838');
    path('M0 474Q650 445 1280 475V720H0Z',3,'#aaa');
    for(let i=0;i<11;i++) path('M'+i*128+' 460L'+(i*250-665)+' 720',1,'','#555');
    for(const y of [498,561,657]) path('M0 '+y+'q560 -12 1280 2',1,'','#555');
    for(let i=0;i<6;i++) path('M0 '+i*78+'h1280',2,'','#222');
  }

  // 门板按铰链缩短，暖光最后漫过门槛。
  function door(open) {
    at(865,460,1,()=>{
      path('M-75 0V-196Q0 -273 75 -196V0Z',8,white);
      c.translate(-71,0);
      c.scale(1-open*.96,1);
      c.translate(71,0);
      path('M-71 0V-195Q0 -265 71 -195V0Z',4,'#777');
      for(let i=-2;i<=2;i++) path('M'+i*25+' -4v-199',2);
      path('M-65 -165H65M-65 -34H65',7);
      oval(44,-94,9,9,ink);
    });
  }

  // 草坡、远山和回家的石子路。
  function meadow() {
    wash('#91d7f5');
    for(let i=0;i<4;i++) at((i*380+age/65)%1580-165,85+i%3*55,1,()=>{
      for(let j=0;j<5;j++) oval(j*44,0,55,22+28*Math.sin(j*.8),'#fffbee');
    });
    oval(1026,136,68,68,'#fff9c9');
    path('M0 420Q255 220 535 378Q819 205 1280 345V720H0Z',0,'#8cbd92');
    path('M0 380Q362 448 701 357Q1077 297 1280 380V720H0Z',0,'#89bc57');
    path('M0 443Q630 338 1280 461V720H0Z',0,'#60a349');
    path('M890 365C1080 451 397 468 802 720H376C159 487 1014 433 853 362Z',0,'#efcf94');
    for(let i=0;i<290;i++){
      const x=i*117%1280,y=405+i*79%317;
      if(x>345 && x<795) continue;
      at(x,y,(y-310)/250,()=>{
        path('M-3 4L0 -10L3 3M3 4L10 -6',1.6,'',i%3?'#387b40':'#b5dc5d');
        if(i%5===0) oval(0,-10,4,3,i%2?'#ffde60':'#fffbdf');
      },Math.sin(age/400+i*.08)*.25);
    }
    for(const x of [110,202,1125,1222]) at(x,412,1+(x%7)/10,()=>{
      path('M0 0L6 -125',11,'','#725638');
      for(let i=0;i<8;i++) oval(Math.sin(i*2)*43,-95-i*9,44,51,i%3?'#397d55':'#578e46');
    });
  }

  // 山墙、窗格与屋檐，终幕拉近到门口。
  function house(x,y,k) {
    at(x,y,k,()=>{
      path('M-119 0V-145L0 -224L120 -145V0Z',3,'#fff0be','#805830');
      path('M57 -176V-229H83V-147M-145 -138L0 -247L145 -138L139 -122L0 -219L-139 -122Z',3,'#bf5736','#7a422d');
      for(const side of [-1,1]) at(side*80,-96,1,()=>{
        path('M-22 -18H22V33H-22Z',4,'#86d0e1','#885236');
        path('M0 -18V33M-21 6H21',3,'','#fff6df');
        path('M-29 34H29',6,'','#865b3a');
      });
      path('M-32 0V-93Q0 -120 32 -93V0Z',4,'#62452e','#9f6936');
      oval(0,-161,18,18,'#76b5cd');
      path('M-16 -161H16M0 -177V-145',3,'','#ad6939');
    });
  }

  // 上色前后共用骨架，裁切线从脚下升起。
  function friends(color) {
    const dark=color?'#584131':ink, skin=color?'#ffe7b6':white;
    at(507,307,1,()=>{
      const dark=double?ink:color?'#584131':ink, skin=double?white:color?'#ffe7b6':white;
      const blue=color&&!double?'#316688':ink;
      if(color || !story.shadow) oval(0,281,103,10,'#2224');
      path('M0 61L-3 189L60 281M0 104L116 159',14,'',blue);
      if(!color && story.foot){
        path('M-3 189L-35 235',14);path('M-35 235V281',7);
        WitchArt.wrap(c,-35,235,2);
      } else path('M-3 189L-68 281',14,'',blue);
      if(!color && story.hand){
        path('M0 104L-39 131',14);WitchArt.wrap(c,-39,131,2);
      } else path('M-102 174L0 104',14,'',blue);
      oval(0,0,69,69,dark);
      oval(0,0,62,62,skin);
      for(const x of [16,43])oval(x,14,6,10,dark);
      if(story.eye) WitchArt.patch(c,16,14,2.4);
      path('M15 37Q28 49 43 34',5,'',dark);
      if(story.compass==='带走')at(6,173,.36,()=>compass(0));
    });
    if(story.princess==='救了')at(737,318,1,()=>{
      path('M-22 186L-48 270M22 186L49 270M-114 148L0 91L103 157',12,'',dark);
      path('M0 50L-77 205Q0 218 77 205Z',8,color?'#ef9087':white,dark);
      oval(0,0,65,65,dark);
      oval(0,0,58,58,skin);
      path('M-55 -38L-72 -87L-27 -68L0 -110L26 -68L73 -89L53 -38Z',7,color?'#ffce4e':white,dark);
      for(const x of [-37,-11])oval(x,8,6,10,dark);
      path('M-37 28Q-25 45 -8 30',5,'',dark);
    });
    if(story.abby==='救了')at(936,530,1,()=>{
      path('M-36 0L-42 57M37 0L40 57M49 -8Q93 -25 82 -57',10,'',dark);
      oval(0,0,64,33,dark);
      oval(0,0,57,26,color?'#d79345':white);
      oval(-45,-46,51,48,dark);
      oval(-45,-46,44,41,skin);
      for(const x of [-92,2])oval(x,-46,13,32,color?'#a36235':ink);
      for(const x of [-69,-34])oval(x,-48,6,8,dark);
      oval(-54,-28,9,7,ink);
    });
  }

  if(index===0) {
    dungeon();
    wash(ink,.69);
    at(640,316,4.25,()=>{
      path('M-8 -51Q-14 -76 0 -76Q14 -76 8 -51',4,white);
      compass(Math.PI/2-25*(1-ease(t*1.8)));
    });
  } else if(index===1) {
    dungeon();
    wash(ink,.58);
    const u=ease(1.52*t);
    const light=c.createRadialGradient(300+700*u,433,0,300+700*u,433,240);
    light.addColorStop(0,'#ddd');
    light.addColorStop(1,'#ddd0');
    wash(light);
    oval(300+700*u,493,104,10,'#111');
    dog(300+700*u,488-20*Math.abs(Math.sin(age/112))*(1-u),4,u===1?'back':t<.24?'bark':'');
    if(story.abby!=='救了') warrior(284+t*220,490,1.55,'',1);
  } else if(index===2) {
    dungeon();
    door(0);
    warrior(256+288*t,536,1.1,'hold',1);
    princess(393+288*t,536,2,false,true);
    dog(725+81*t,519,1.7);
  } else if(index===3) {
    dungeon();
    door(ease(t*4));
    // 先沿地面向两边扩散，再向上露出天空。
    c.save();
    c.beginPath();
    c.ellipse(692,517,1040*ease(t*1.65),790*ease(t),0,0,Math.PI*2);
    c.clip();
    meadow();
    house(880,378,.76);
    c.restore();
    warrior(620,535,1.1,'hold');
    princess(756,535,2,false,true);
    dog(849,524,2.1);
  } else if(index===4) {
    meadow();
    house(890,380,.76);
    const u=ease((t-.1)*1.28);
    // 上下分区分别画，复原后的手脚下方不会残留木棍或绷带。
    const edge=610-450*ease((t-.22)*1.3);
    for(const color of [false,true]){
      c.save();
      c.beginPath();
      c.rect(0,color?edge:0,1280,color?720-edge:edge);
      c.clip();
      friends(color);
      c.restore();
    }
    at(507-670*u,285-192*u+18*Math.sin(u*6),1,()=>{
      path('M-57 4Q-110 -43 -155 -12L-83 5L-147 29Q-104 43 -57 13Z',4,ink);
      path('M-62 0Q-5 '+(-6+67*u)+' 59 -14L62 2Q-4 '+(12+65*u)+' -62 16Z',4,white);
    },-.87*u);
    if(u>0&&u<1) for(let i=0;i<4;i++) at(874-u*660+i*72,185+i*38,1,()=>{
      path('M0 0q-108 29 -212 2q-38 -11 -14 -25',3,'','#fffde8');
    });
  } else if(index===5) {
    meadow();
    house(640,584,2.51);
    at(640,340,1.04,()=>{
      c.translate(-480,-340);
      Photo.family(c,true,t);
      if(double){
        princess(480,555,2.6,true);
        path('M284 347Q380 425 466 '+(309+90*t)+'M676 347Q581 425 494 '+(309+90*t),12,'','#362920');
      }
    });
  } else {
    dungeon();
    wash(ink,.58);
    const u=ease(age/Config.endings.silentMs);
    at(670+175*u,508-187*u,1.1,()=>compass(1.1+u));
    at(1030,314,1.7,()=>head(.15),-.64);
    path('M1030 372L1090 550M1030 382L955 435L'+(688+175*u)+' '+(510-187*u),12,'',white);
    oval(688+175*u,510-187*u,15,14,white);
  }
}
