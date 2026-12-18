// 新结局复用大门、人物及家庭照。最后一帧只留画内刻字。
function drawAftermath(scene){
  const {branch,c,index,t,age,at,path,oval,wash,warrior,princess,gate,shadow,ease,head,mask}=scene;
  const ink='#1b1b1b',paper='#efeee8';
  function cell(){
    wash('#ababaa');
    for(let j=0;j<6;j++) at(0,j*83,1,()=>{
      path('M0 0Q690 7 1280 0',2,'','#686865');
      for(let i=0;i<7;i++)at(i*202+j%2*95,0,1,()=>path('M0 0L-3 83',2,'','#686865'));
    });
    path('M0 490H1280V720H0Z',4,'#d7d7d2');
    at(640,240,1,()=>{
      c.textAlign='center';c.font='bold 46px '+Config.handFont+',serif';
      c.fillStyle=paper;c.fillText('解开它们，就能出去。',1,2);
      c.fillStyle=ink;c.fillText('解开它们，就能出去。',0,0);
      path('M-224 15L-51 11M-129 -50L-140 -30M68 11L179 8',1);
    },-.05);
    for(const x of [75,964])at(x,120,1,()=>{
      for(let i=0;i<=9;i++)path('M0 '+i*24+'h216M'+i*24+' 0v216',i%3?1:3);
      c.font='18px serif';
      for(let i=0;i<81;i+=4)c.fillText(1+i%9,i%9*24+6,Math.floor(i/9)*24+19);
    });
  }
  if(branch===6){
    if(index<=5)return drawHome({...scene,double:true});
    if(index===6){
      drawHome({...scene,index:5,double:true,t:1});
      at(640,592,1,()=>{
        const w=486*ease(2*t);
        for(const side of [-1,1])at(0,0,1,()=>{
          c.scale(side,1);
          path('M490 0V-590H'+(490-w)+'V0Z',4,'#513c2f');
        });
      });
      warrior(92,595,1.75);
    }else{
      wash('#171514');
      at(640,0,1,()=>{
        path('M-104 0H105V720H-100Z',2,'#ffe9b3');
        shadow(6,635,1.75,1);
        princess(0,628,3.1,true);
        path('M-103 0H-67L-82 720H-104ZM105 0H76L85 720H105Z',1,ink);
      });
    }
    return;
  }
  if(branch===7){
    const u=index===2?ease(t*1.6):0;
    gate(index===0?t:index<2?1:index===2?1-ease((t-.6)*2.5):0);
    if(index<3 && u<1)princess(708-68*u,579-155*u,2.7-u*1.8,true);
    if(index===4){
      const v=ease(t*1.6);
      at(518-415*t,568,1,()=>{
        c.scale(-1,1);
        warrior(0,0,1.6,'bare',1);
      });
      at(515-v*82,345+235*v,1.5,()=>path('M-38 0L35 -12L53 -33L51 -7L75 4L36 0L-39 10Z',3,ink),v*2);
    }else warrior(510,580,1.7,index===2?'hold':'');
    if(index===2)path('M510 422L'+(697-63*u)+' '+(456-44*u),10);
    if(index===3)for(let i=0;i<4;i++)at(640,330,(1-t)*(i+1),()=>{
      c.globalAlpha=1-t;path('M-45 -5Q0 46 45 -5',3,'','#ddd');
    });
    return;
  }
  if(branch===8){
    if(!index){
      gate(1);
      const k=1.55-t;
      warrior(536+62*t,584-167*t,k,'hold',1);
      princess(536+62*t+130*k,584-167*t,k*2,false,true);
      wash('#fff',ease((t-.65)*3));
    }else{
      cell();
      warrior(526,575,1.55,'hold');
      princess(727,575,3.1,false,true);
      if(index>=2)oval(626,464,7+5*t,9,ink);
    }
    return;
  }
  if(index===2){
    const u=ease(age/Config.endings.silentMs);
    at(-640*u,-120*u,1+u,()=>{
      cell();
      at(575,491,2,()=>{
        head();
        for(const x of [8,22])oval(x,8,4,6*Math.max(0,1-5*u),paper);
        path('M0 34V72L83 78M0 47L-49 72',6);
      },.7-ease(u*4)*.7);
    });
    return;
  }
  gate(0);
  wash(ink,.47);
  path('M469 592V106L542 175L640 68L738 175L811 106V592Z',9,'#62625f');
  path('M430 593V418H497V509H783V418H850V593Z',6,'#393936');
  if(!index){
    warrior(640,583,2,'lift');
    at(640+156*(1-t),536-228*t,2,()=>mask((1-t)*.48));
  }else{
    warrior(640,583,2,'sit');
    at(640,337,2,()=>{
      for(const side of [-1,1])at(32*side,-22,t,()=>{
        c.scale(side,1);
        path('M-11 4Q39 -22 30 -82Q72 -19 6 18Z',3,ink);
      });
      at(0,21,.3+.7*t,()=>path('M-38 -10Q0 12 38 -10Q0 36 -38 -10Z',2,paper));
    });
  }
}
