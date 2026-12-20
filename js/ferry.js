const Ferry = {
  greeting:"门前的黑水上停着一条小船。撑船的人眼睛上压着两枚铜币。'过门要付钱。不过，我也卖别的。'",

  // 他会看情况说话，台词轮流出现。
  talk() {
    const s=Game.story, lines=['又一个。','你们都走到这里，又都推开那扇门。'];
    if (s.princess==='救了') lines.push('船上只坐得下两个人。你，和谁？');
    else lines.push('这次，你一个人来的。');
    if (s.sanity<=Config.endings.rampage) lines.push('你的眼神，和上一个人一样。');
    if (Game.gold>=Config.ferry.memory) lines.push('钱袋这么沉。可船只载人。');
    else if (!Game.gold) lines.push('没钱也没关系。门不认钱，只认人。');
    lines.push('别急。门不会跑。');
    return lines;
  },
  keyFlowers:'sudoku-warrior-farewell',
  tributes:[
    ['商人','他也替我收过钱。','摊位空了。'],
    ['湖中仙子','她在湖里等的不是剑。','湖面很平静。'],
    ['女巫','她煮的汤，从来没人喝完。','锅凉了。'],
    ['井底的声音','他喊的一直是你。','井底不再喊你的名字了。'],
    ['魔王','他也坐过我的船。','他终于可以休息了。'],
    ['你自己','……也好。','下一个醒来的人，会看见它。']
  ],
  collected() {
    try {
      return new Set(JSON.parse(Config.storage.getItem(this.keyFlowers)));
    } catch { return new Set(); }
  },
  goods:[
    ['memory','一段记忆','理智 +2','别问我从哪弄来的。'],
    ['flowers','一枝白花','献给他们中的一个']
  ],

  // 调试只在本标签页刷新时续接，不接触正式进度。
  preview() {
    const params=new URLSearchParams(location.search);
    Game.debugRun=true;
    Game.level=Config.lastLevel;
    Game.elapsed=0;
    Game.hp=Config.maxHp;
    Game.resetBoosts();
    Shop.reset(params);
    Gear.reset(params);
    Story.debug(params);
    this.key='ferry:'+location.search;
    try {
      if (performance.getEntriesByType('navigation')[0]?.type==='reload') {
        const saved=JSON.parse(sessionStorage.getItem(this.key));
        if (saved) Object.assign(Game,saved);
      }
    } catch {}
    this.open();
  },

  open(seconds=Game.elapsed) {
    Game.status='cleared';
    Game.elapsed=seconds;
    Game.readBest();
    const s=Game.story, bought=s.ferry??={};
    const together=s.princess==='救了';
    const given=this.collected();
    const previewAll=Game.debugRun && new URLSearchParams(location.search).get('farewell')==='all';
    const pool=this.tributes.filter(([name])=>!given.has(name));
    const last=!bought.flowers && (previewAll || !pool.length);
    const goods=[this.goods[0],last?['flowers','最后一枝白花','献给摆渡人']:this.goods[1]];
    document.querySelector('main').inert=true;
    const el=document.createElement('section');
    el.id='shop';
    el.className='ferry';
    el.innerHTML='<article><h2>摆渡人</h2><canvas></canvas><p></p><strong></strong><div></div><footer></footer></article>';
    document.body.append(el);
    FerryArt.draw(el.querySelector('canvas'));
    const line=el.querySelector('p'), rack=el.querySelector('div');
    // 开场先说问候，之后每 6 秒换一句；买东西时先说回答，再接着轮流说。
    const lines=this.talk();
    let n=-1, pause=0;
    const chat=setInterval(()=>{
      if (!el.isConnected || el.inert) return clearInterval(chat);
      if (pause>0) { pause--; return; }
      n=(n+1)%lines.length;
      line.textContent=lines[n];
    },this.c?.talkMs || 6000);
    const render=()=>{
      line.textContent=bought.line || this.greeting+(together?' 船上只坐得下两个人。你，和谁？':'');
      el.querySelector('strong').textContent='金币 '+Game.gold+'　·　理智 '+s.sanity+' / '+Config.story.max;
      rack.replaceChildren();
      for (const [id,name,detail,reply] of goods) {
        const price=Config.ferry[id];
        const button=document.createElement('button');
        button.textContent=name+'\n'+detail+'\n'+(bought[id]?'已买下':price+' 金币');
        button.disabled=!!bought[id] || Game.gold<price;
        button.onclick=()=>{
          if (bought[id] || el.inert || Game.gold<price) return;
          Game.gold-=price;
          bought[id]=true;
          bought.line=reply;
          pause=1;
          if (id==='memory') Story.change(Config.ferry.sanity);
          else {
            if (last) {
              bought.first=true;
              return depart(false,true);
            }
            const [who,words]=pool[Math.floor(Math.random()*pool.length)];
            bought.who=who;
            bought.line=words;
            given.add(who);
            if (!Game.debugRun) try { Config.storage.setItem(this.keyFlowers,JSON.stringify([...given])); } catch {}
          }
          render();
        };
        rack.append(button);
      }
      if (!Game.debugRun) Save.step('ferry',seconds);
      else try { sessionStorage.setItem(this.key,JSON.stringify({story:s,gold:Game.gold,hp:Game.hp,maxHp:Game.maxHp})); } catch {}
    };
    const depart=(leave,first=false)=>{
      if (el.inert) return;
      if (leave) s.leftPrincess=true;
      const toll=first?0:Math.floor(Game.gold/2);
      Game.gold-=toll;
      line.textContent=first?'……':'下次见。';
      el.querySelector('strong').textContent='金币 '+Game.gold+(toll?'　−'+toll+' 已交付':'');
      el.inert=true;
      if (Game.debugRun) {
        try { sessionStorage.removeItem(this.key); } catch {}
      } else Save.remove();
      Endings.capture(null,true);
      Achievements.ending();
      setTimeout(()=>{
        el.remove();
        Endings.play(null,true);
      },1100);
    };
    render();
    const footer=el.querySelector('footer');
    ShopArt.button(footer,together?'带她过门':'推开大门',()=>depart(false));
    if (together) ShopArt.button(footer,'把她留在岸边',()=>depart(true));
  }
};
