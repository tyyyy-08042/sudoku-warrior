// 摆渡人：站在小船上撑篙，眼睛上压着两枚铜币，船头挂一盏灯笼。船随水轻轻起伏。
const FerryArt = {
  draw(canvas) {
    const ctx = canvas.getContext('2d'), W = 360, H = 240;
    canvas.width = W * 2; canvas.height = H * 2;
    const frame = now => {
      if (!canvas.isConnected) return;
      const t = now / 1000, bob = Math.sin(t * 1.6) * 3, tilt = Math.sin(t * 1.6 + .6) * .025;
      ctx.setTransform(2, 0, 0, 2, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.lineCap = ctx.lineJoin = 'round';
      // 黑水
      ctx.fillStyle = '#2b2a2c';
      ctx.fillRect(0, 178, W, H - 178);
      ctx.strokeStyle = '#6d6a6f'; ctx.lineWidth = 1.5;
      for (let i = 0; i < 6; i++) {
        const y = 188 + i * 9, x = (t * 14 + i * 53) % (W + 60) - 60;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 15, y - 3, x + 30, y); ctx.stroke();
      }
      ctx.save();
      ctx.translate(180, 182 + bob); ctx.rotate(tilt);
      // 长篙，插进水里
      ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(48, -118); ctx.lineTo(96, 30); ctx.stroke();
      // 小船
      ctx.fillStyle = '#6b4a2e'; ctx.strokeStyle = '#1c1b18'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-110, -18); ctx.quadraticCurveTo(0, 26, 112, -20);
      ctx.lineTo(96, -4); ctx.quadraticCurveTo(0, 30, -96, -2); ctx.closePath(); ctx.fill(); ctx.stroke();
      // 船头的灯笼
      ctx.strokeStyle = '#1c1b18'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-100, -16); ctx.lineTo(-112, -70); ctx.lineTo(-92, -74); ctx.stroke();
      const flick = .75 + Math.sin(t * 9) * .1 + Math.sin(t * 23) * .06;
      const glow = ctx.createRadialGradient(-92, -58, 2, -92, -58, 34);
      glow.addColorStop(0, 'rgba(255,214,120,' + (.55 * flick) + ')'); glow.addColorStop(1, 'rgba(255,214,120,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(-92, -58, 34, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffd36e'; ctx.strokeStyle = '#1c1b18'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(-92, -60, 7, 10, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-92, -74); ctx.lineTo(-92, -70); ctx.stroke();
      // 斗篷：瘦高的身形
      ctx.fillStyle = '#3b3a3f'; ctx.strokeStyle = '#1c1b18'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-6, -150); ctx.quadraticCurveTo(-30, -120, -34, -14);
      ctx.lineTo(34, -14); ctx.quadraticCurveTo(28, -120, 6, -150); ctx.closePath(); ctx.fill(); ctx.stroke();
      // 握篙的手臂
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(14, -104); ctx.lineTo(44, -92); ctx.lineTo(56, -96); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(10, -80); ctx.lineTo(56, -70); ctx.stroke();
      // 兜帽里的脸
      ctx.fillStyle = '#2a2a2e';
      ctx.beginPath(); ctx.ellipse(0, -150, 24, 27, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#efe6d2';
      ctx.beginPath(); ctx.ellipse(0, -144, 15, 18, 0, 0, 7); ctx.fill(); ctx.stroke();
      // 眼睛上的两枚铜币，偶尔闪一下
      const shine = (Math.sin(t * .9) + 1) / 2;
      for (const x of [-6.5, 6.5]) {
        ctx.fillStyle = '#c8962e'; ctx.strokeStyle = '#5a3c0e'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(x, -148, 5.6, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#efe6d2'; ctx.fillRect(x - 1.4, -149.4, 2.8, 2.8);
        ctx.fillStyle = 'rgba(255,248,210,' + (.25 + shine * .55) + ')';
        ctx.beginPath(); ctx.arc(x - 2, -150.5, 1.4, 0, 7); ctx.fill();
      }
      // 抿着的嘴
      ctx.strokeStyle = '#1c1b18'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.moveTo(-5, -134); ctx.quadraticCurveTo(0, -132, 5, -134); ctx.stroke();
      ctx.restore();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  },

  // 黑水上的交接。沿用结局舞台的纸张、铅笔线和头巾。
  scene({branch,c,t,index,story,at,path,oval,wash,head,princess,ease}) {
    if (branch===12) return this.memorial({index,c,t,at,path,oval,wash});
    const ink='#191919', paper='#f5f5f2';
    const water=()=>{
      path('M0 480Q540 467 1280 480V720H0Z',0,ink);
      for(let j=0;j<13;j++) at(j*107-35,502+(j*41)%107,1,()=>
        path('M0 0Q42 -4 80 0',2,'','#777'));
    };
    const boat=x=>at(x,470,1,()=>{
      path('M-298 -53Q0 31 300 -53L250 24Q0 65 -251 24Z',6,'#595959');
      path('M-235 -19Q0 34 246 -21',3,'','#bbb');
    });
    if(branch===11) {
      water();
      if(!story.fake) {
        boat(660+t*650);
        path('M0 414L395 409L455 572H0Z',4,'#464646');
        princess(277,414,3.7);
        at(312,294,3,()=>path('M0 0L10 -6L'+(11+6*Math.sin(t*14))+' -25',3));
      } else {
        princess(640,684,7);
        at(640,285,1,()=>{
          c.save();
          c.beginPath(); c.rect(-150,-110,300,235*ease(t*2)); c.clip();
          path('M-20 -110L12 -43L-23 -14L15 32L-8 111L41 30L10 -9L36 -40Z',3,ink);
          c.restore();
          c.globalAlpha=ease(2*t-1);
          path('M-83 -54Q-144 -60 -147 -170Q-111 -99 -51 -90M83 -54Q144 -60 147 -170Q111 -99 51 -90',4,ink);
          oval(0,0,104,104,ink);
          for(const x of [-40,40]) oval(x,-18,8,14,paper);
          path('M-73 17Q0 91 73 17Q0 51 -73 17',2,paper);
        });
      }
      return;
    }
    // 眼前的铜币随双手移开，最后一个镜头反向压回去。
    function actor(x,y,k,coins=null,reach=0,smile=false) {
      at(x,y,k,()=>{
        path('M-24 0L0 -52L23 0M0 -52V-108',7);
        at(0,-138,1,()=>head());
        if(smile) path('M5 -120Q14 -112 22 -122',2);
        if(coins===null) {
          path('M0 -92L-30 -59M0 -92L'+(32+reach)+' -70',7);
          return;
        }
        for(const side of [-1,1]) {
          const dx=14+side*(9+coins*46),dy=-130+coins*60;
          path('M0 -93L'+side*42+' -91L'+dx+' '+dy,6);
          oval(dx,dy,9,9,ink); oval(dx,dy,7,7,'#c18c41');
          path('M'+dx+' '+(dy-2)+'v4',4);
        }
      });
    }
    if(index===-1) {
      actor(599,935,5,ease((t-.25)*1.4));
    } else if(index===0) {
      water(); boat(640);
      actor(490,452,2,null,30+13*t);
      at(790,452,1,()=>{ c.scale(-1,1); actor(0,0,2,null,43); });
      at(614+26*t,311,1,()=>path('M-26 -227L19 174',11),.26*(1-t));
    } else if(index<3) {
      const open=index===1?ease(2*t-1):1-ease(2*t-1);
      water(); boat(80);
      path('M360 456L1280 453V720H300Z',4,'#aaa');
      path('M716 460V73L1090 67V460Z',9,'#696969');
      path('M728 181H1088M731 280H1086M737 380H1085M789 180V280M964 280V380M988 79V180',3);
      path('M830 113H981V198H830Z',5,paper);
      path('M854 113V198M889 113V198M924 113V198M959 113V198',9);
      for(let j=0;j<4;j++) at(785+j*18,300,1,()=>path('M0 0L-4 42',4));
      path('M770 335L856 308',4);
      if(index===2) at(887+58*t,453,1,()=>{
        c.scale(-1,1); actor(0,0,1.8-.45*t,null,0,true);
      });
      at(716,73,1,()=>{
        const w=373-435*open;
        path('M0 0L'+w+' '+(-22*open)+'v'+(387+57*open)+'L0 387Z',6,'#383838');
        oval(.86*w,215,10,10,paper);
      });
      if(index===1) actor(218+421*ease(t*2),451,2,null,22);
    } else {
      water(); boat(640);
      actor(632,451,2.36,1-t);
      path('M791 48L847 468',10);
    }
  },

  // 六张送别插画与收集册共用。一枝白花是画面最亮处。
  memorial({index,c,t,at,path,oval,wash}) {
    wash('#000');
    const line=(d,w=5,fill='')=>path(d,w,fill,'#aaa');
    const flower=(x,y,a)=>at(x,y,1,()=>{
      path('M0 0Q-22 53 6 146M-6 79Q39 61 35 40Q-1 51 -6 79',4,'','#eee');
      for(let i=0;i<6;i++) at(0,0,1,()=>oval(0,-19,12,23,'white'),i*Math.PI/3);
      oval(0,0,8,8,'#555');
    },a);
    if(index===0) {
      line('M376 530V126H905V528M311 172L380 102H903L966 170Z',7,'#333');
      line('M478 173V220Q480 247 501 220M484 227Q409 257 411 357Q469 392 558 361Q563 263 484 227Z',4,'#454545');
      line('M434 342Q484 187 535 346Z',3,'#090909');
      line('M325 413H960V439H325ZM418 441V537M863 441V537');
      flower(695,381,-1.44);
    } else if(index===1) {
      line('M210 232Q460 225 650 232T1070 231M412 255H790M690 275H893',3);
      flower(560,201,-1.39);
      at(637,434,1,()=>{
        line('M-73 0H44L115 28M44 0L102 -31M-42 0L9 39M-43 0L4 -42',7);
        oval(-110,0,37,37,'#999'); oval(-120,20-40*t,5,5,'#111');
      },.24-.48*t);
    } else if(index===2) {
      oval(805,272,163,163,'#999'); oval(805,272,156,156,'#222');
      for(let i=0;i<8;i++) at(805,272,1,()=>line('M0 0L0 155',3),i*Math.PI/4+.39);
      c.font='bold 47px serif'; c.fillStyle='white'; c.fillText('糖',781,193);
      line('M790 85H820L805 126Z',3,'white');
      line('M338 305Q298 535 519 524Q747 533 690 305Z',6,'#181818');
      oval(514,303,195,31,'#aaa'); oval(514,303,182,23,'#111');
      flower(419,174,-.42);
    } else if(index===3) {
      line('M390 310V480Q652 575 890 480V310M391 400Q640 478 890 400M536 343V433M741 348V434M638 442V520');
      oval(640,306,258,71,'#aaa'); oval(640,306,227,54,'#000');
      flower(550,340,-1.49);
    } else if(index===4) {
      line('M456 465L430 113L536 169L639 74L741 169L850 113L826 465ZM399 493V310H495V405H789V310H883V493Z',7,'#282828');
      line('M540 224Q639 264 740 224L725 349L640 397L553 349Z',5,'#ddd');
      path('M576 274L614 295M702 274L666 295M644 243L619 302L645 324L632 390',8);
      flower(586,517,-1.55);
    } else {
      line('M280 163H990M253 415H1010M450 165V103M800 416V528',3);
      for(let j=0;j<3;j++) at(408+j*167,241,1,()=>{
        for(let i=0;i<4;i++) at(i*32,0,1,()=>line('M3 0L-6 110',7));
        line('M-24 86L121 19',6);
      });
      flower(559,476,-1.44);
    }
  }
};
