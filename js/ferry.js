const Ferry = {
  greeting:"大门边坐着一个人。还是那张没有脸的脸。'过门要付钱。'他晃了晃钱袋，'不过，我也卖别的。'",
  goods:[
    ['memory','一段记忆','理智 +2','别问我从哪弄来的。'],
    ['ticket','一张船票','接回公主 · 1 颗心','她一直在船上等。'],
    ['flowers','一束花','留在门边','给他们的？……也好。']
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
    document.querySelector('main').inert=true;
    const el=document.createElement('section');
    el.id='shop';
    el.className='ferry';
    el.innerHTML='<article><h2>大门前 · 摆渡人</h2><canvas></canvas><p></p><strong></strong><div></div><footer></footer></article>';
    document.body.append(el);
    ShopArt.merchant(el.querySelector('canvas'));
    const line=el.querySelector('p'), rack=el.querySelector('div');
    const render=()=>{
      line.textContent=bought.line || this.greeting;
      el.querySelector('strong').textContent='金币 '+Game.gold+'　·　理智 '+s.sanity+' / '+Config.story.max;
      rack.replaceChildren();
      for (const [id,name,detail,reply] of this.goods) {
        if (id==='ticket' && s.princess==='救了') continue;
        const price=Config.ferry[id];
        const button=document.createElement('button');
        button.textContent=name+'\n'+detail+'\n'+(bought[id]?'已买下':price+' 金币');
        button.disabled=!!bought[id] || Game.gold<price;
        button.onclick=()=>{
          Game.gold-=price;
          bought[id]=true;
          bought.line=reply;
          if (id==='memory') Story.change(Config.ferry.sanity);
          if (id==='ticket') {
            if (s.princess!=='被抓走') s.fake=Math.random()<Config.ferry.fakeChance;
            s.princess='救了';
            s.princessHp=1;
            s.princessMax=Math.max(1,s.princessMax);
          }
          render();
        };
        rack.append(button);
      }
      if (!Game.debugRun) Save.step('ferry',seconds);
      else try { sessionStorage.setItem(this.key,JSON.stringify({story:s,gold:Game.gold,hp:Game.hp,maxHp:Game.maxHp})); } catch {}
    };
    render();
    ShopArt.button(el.querySelector('footer'),'推开大门',()=>{
      const toll=Math.floor(Game.gold/2);
      Game.gold-=toll;
      line.textContent='下次见。';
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
    });
  }
};
