// 回家分镜。前三幕和末幕留在黑白纸面上。
function drawHome({c,age,t,index,story,at,path,oval,wash,warrior,princess,dog,compass,ease,head}) {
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
    const sky=c.createLinearGradient(0,0,0,458);
    sky.addColorStop(0,'#469dd8');
    sky.addColorStop(.78,'#b4e9f1');
    sky.addColorStop(1,'#fff6c3');
    wash(sky);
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

  // 复用全家福的五官和光照，逐层画出手指和阿比的毛色。
  function family(parents=false) {
    Photo.portrait(c.canvas,(person,ball)=>{
      if(parents) {
        const arms=.2+1.08*t;
        person(502,224,.89,.09,'#89a5ac','#465766',false,arms);
        person(785,242,.84,-.09,'#d68d70','#8d4a42',true,arms);
        return;
      }
      const bob=Math.sin(age/260)*4;
      const lift=.3+1.9*ease((t-.5)*2);
      person(510,266+bob,.74,-.12,'#ffda7b','#b8763b',false,lift,.3);
      if(story.princess==='救了') {
        person(735,274-bob,.72,.06,'#fac4ba','#b26175',true,.38);
        path('M692 226L684 190L714 202L731 172L751 202L782 188L773 226Z',3,'#ffd958','#975d27');
        path('M695 373Q735 397 776 373L826 500Q731 530 649 500Z',2,'#f29197','#ad6064');
      }
      if(story.abby==='救了') at(922,540,.94,()=>{
        ball(0,0,56,38,'#f3cc8d','#a36530');
        for(const x of [-30,31]) ball(x,28,13,31,'#fce1ab','#ac713a');
        ball(22,-44,44,43,'#fff0bb','#cc8b46');
        for(const x of [-16,61]) ball(x,-44,13,34,'#a96636','#60351d');
        for(const x of [6,39]) ball(x,-48,6,7,'#221812');
        ball(23,-29,10,8,'#30251b');
        path('M-48 -5Q-90 -22 -80 -44',12,'','#a96f3d');
      });
      // 手掌和手指绕照片人物的肩膀旋转，避开身边的公主。
      at(510,266+bob,.74,()=>at(-82,114,1,()=>at(-13,138,1,()=>{
        ball(0,0,19,23,'#ffe6b7','#df9465');
        for(let i=0;i<4;i++) ball(i*9-13,-20+Math.abs(i-2)*3,5,13,'#ffe5c2','#d98f60');
        ball(17,-3,9,6,'#ffe7c6','#d78c62');
      },Math.PI),lift),-.12);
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
    const y=615-535*t;
    c.save();
    c.beginPath();
    c.rect(0,0,1280,y);
    c.clip();
    warrior(510,590,2.25,'hold',1);
    princess(738,590,3.5,false,true);
    dog(923,590,3.6);
    c.restore();
    c.save();
    c.beginPath();
    c.rect(0,y,1280,720);
    c.clip();
    family();
    c.restore();
    if(t<1) for(let i=0;i<46;i++) oval(340+i*37%670,y+14*Math.sin(age/187+i),3,3,'#fff5ac');
  } else if(index===5) {
    meadow();
    house(640,584,2.51);
    family(true);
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
