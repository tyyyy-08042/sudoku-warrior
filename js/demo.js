// 分镜只使用固定样例。时刻为一轮的比例，落笔前依次点格、点键。
const Demo={
  names:{imp:'小鬼',shield:'盾兵',bat:'吸血蝠',archer:'弓箭手',bomb:'炸弹怪',thief:'小偷',
    fire:'喷火',chain:'锁链',trap:'捕兽夹',crack:'裂开的地板',link:'诅咒双生格',bet:'魔王的赌注',
    dark:'吃人的棋盘',king:'活着的地牢',queen:'暗黑女王',pack:'狼群'},
  weapons:['aim','aim2','arrow','arrow2','bomb','bomb2'],
  desktop(){return !Config.simulateTouch&&!document.body.classList.contains('touch');},
  extra(spec){return this.desktop()&&(spec.queen?'queen':spec.pack?'pack':null);},
  weaponName(id){return (Config.items.advanced[id]||Config.items.types[id]).name;},
  canvas(parent,id,weapon=false){
    const el=document.createElement('canvas');
    el.width=weapon?440:380;el.height=weapon?220:176;
    el.style.cssText='display:block;width:'+el.width/(weapon?2:1)+'px;max-width:100%;height:auto;margin:5px auto';
    el.setAttribute('aria-label',weapon?this.weaponName(id):this.names[id]);
    parent.append(el);
    const start=performance.now(),period=parent.classList.contains("learnTip")?Config.weapons.noticeMs:4800;
    const frame=now=>{
      if(!el.isConnected)return;
      // 首次获得的纸片在下一帧才进入顶层。
      if(!el.getClientRects().length){
        if(now-start<100)requestAnimationFrame(frame);
        return;
      }
      if(weapon)DemoArt.weapon(el,id,(now-start)%period/period);
      else this.draw(el,id,now-start);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    return el;
  },
  tip(parent,title){
    if(!this.desktop())return;
    const id=this.weapons.find(k=>this.weaponName(k)===title);
    if(id)this.canvas(parent,id,true);
  },
  gallery(){
    const page=document.createElement('div');
    page.style.cssText='position:fixed;inset:0;z-index:99999;background:#faf6e9;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(390px,100%),1fr));overflow:auto;text-align:center;gap:12px;padding:16px;align-content:start';
    document.body.append(page);
    const add=(id,weapon)=>{
      const box=document.createElement('div');
      box.style.cssText='border:2px dashed #baac90;padding:8px;font:bold 18px serif;color:#493c2d';
      box.textContent=weapon?this.weaponName(id):this.names[id];
      page.append(box);this.canvas(box,id,weapon);
    };
    Object.keys(this.names).forEach(id=>add(id,false));
    this.weapons.forEach(id=>add(id,true));
  },
  draw(el,id,ms,size=9,tier=0){
    const round=ms/5600,t=round%1,bad=Math.floor(round)%2===1;
    const {mobs:m,dungeon:d,skills:s,lake:q,wolf:w}=Config;
    const loss='-'+m.penalty[tier]+'秒',limit=m.limitMs[size]*(Config.mode==='hard'?Config.hard.reaction:1)/1000;
    const scene={id,t,bad,tier,moves:[],digits:[1,3,5,9,7,2,4,6,8],label:''};
    const move=(at,i,miss=false)=>scene.moves.push({at,i,miss});
    const series=(cells,start,step)=>cells.forEach((i,k)=>move(start+k*step,i));
    const say=(...lines)=>{for(const [at,text] of lines)if(t>=at)scene.label=text;};
    const hit='-'+d.cost+'心',power='伤害×'+d.double;
    switch(id){
      case 'imp':case 'archer':case 'bomb':case 'bat':case 'shield':{
        const [intro,action,win,fail]={
          imp:['它瞄准了这一格','快填对它！','打断！伤害×'+m.multiplier,loss],
          archer:['整行被瞄准','填对行内一格','箭断了！',m.arrowHitsHp(id)?'破盾或扣'+m.arrowCost+'心':loss],
          bomb:['引线烧起来了','填对炸弹格','反炸！伤害×'+m.bombMultiplier,loss+'，邻格烧焦'],
          bat:['蝙蝠靠近了','任意填对一格','蝙蝠退走了','吸血'+m.heal+'心并回血'],
          shield:['盾挡一半攻击','任意格填对7','盾碎了！','两刀只中一刀']
        }[id];
        if(!bad)move(.62,4);
        scene.seconds=id==='bat'?m.biteMs[size]/1000:limit;
        say([0,intro],[.24,action],[bad?.68:.62,bad?fail:win]);break;
      }
      case 'thief':
        for(let k=0;k<m.streak;k++)move(.34+.36*k/(m.streak-1),k,bad&&k===m.streak-1);
        say([0,'偷走了'+m.loot+'秒'],[.2,'连填对'+m.streak+'格'],[.7,bad?'填错！清零':'抢回'+m.loot+'秒！']);break;
      case 'chain':case 'fire':{
        const fire=id==='fire';
        move(.6,bad?(fire?4:5):0,bad);
        say([0,fire?'火烧'+s.fireMs/1000+'秒':'上锁'+s.chainMs/1000+'秒'],[.22,fire?'绕开着火格':'选没锁的键'],
          [.6,bad?'暂时不能填':'填对了！'],[.84,fire?'火灭了':'锁打开了']);break;
      }
      case 'trap':case 'king':{
        const king=id==='king',step=king?.1:.17;
        if(bad)move(.32,4);else series([0,1,2].slice(0,d.release),king?.14:.23,step);
        scene.release=bad?.32:scene.moves.at(-1).at;
        say([0,'先填'+d.release+'个普通格'],[scene.release,bad?hit+'，'+power:'解除一个夹子']);
        if(king){
          move(.61,3);if(!bad)move(.78,8);
          say([.46,'血量'+Math.round(d.middle*100)+'%出红线'],[.61,d.link/1000+'秒内填另一端'],
            [.81,bad?'超时'+hit:'伤害×'+d.multiple],[.91,'剩'+Math.round(d.last*100)+'%机关消失']);
        }break;
      }
      case 'crack':
        if(bad)series([1,3,5,7].slice(0,d.hits),.26,.2);else move(.55,4);
        say([0,'邻格会加深裂纹'],[.24,bad?'裂纹加深':'先填裂纹格'],[bad?.66:.55,bad?'塌陷'+d.collapse/1000+'秒':'+'+d.seconds+'秒']);break;
      case 'link':
        move(.32,3);if(!bad)move(.68,8);
        say([0,'先想好两端'],[.32,d.link/1000+'秒内填另一端'],[.7,bad?'超时'+hit:'第二击×'+d.multiple]);break;
      case 'bet':
        if(bad){
          move(.18,0,true);move(.4,7,true);
          series([3,4,5,6,7].slice(0,d.limit),.5,.09);
          say([0,'金币格填错'],[.18,'扣心×'+d.double],[.36,'不能跳开Ⅱ'],[.5,'前'+d.limit+'格内抢币'],[.86,'金币消失']);
        }else{
          series([0,1,2],.16,.11);series([6,7,8],.58,.12);
          say([0,'前'+d.limit+'格抢金币'],[.16,'每枚+'+d.coinGold+'金'],[.38,'集齐可抽魔法'],[.53,'按ⅠⅡⅢ开箱'],[.82,'+'+d.chestGold+'金和道具']);
        }break;
      case 'dark':
        if(!bad){move(.54,4);move(.76,8);}
        say([0,'每'+d.bite/1000+'秒吞一数'],[.22,'每'+d.fade/1000+'秒灭一烛'],[.39,'填对嘴巴格'],
          [.54,bad?'继续吞数':'数字全吐回'],[.72,bad?'烛光渐暗':'填完一种亮一烛']);break;
      case 'queen':
        series([0,1,2,3].slice(0,q.need),.17,.115);if(!bad)move(.8,5);
        say([0,'偶数被锁'],[.15,'填对'+q.need+'个奇数'],[.515,'解开一把锁'],[.63,'快填偶数阻止回锁'],[.82,bad?'又锁上了':'打断！']);break;
      case 'pack':
        if(!bad){move(.34,1);move(.71,4);}
        say([0,'狼头上有编号'],[.2,bad?'狼要扑过来！':'填3打3号狼'],[.57,bad?'扑咬！-'+w.loss+'心':'填7随机攻击']);break;
    }
    DemoArt.paint(el,scene);
  }
};
