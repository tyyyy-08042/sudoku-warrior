// 整备按标价收费。换货不重置本店讲价结果、典当次数和本局背包。
const ShopServices={
  open(){
    if(Shop.free || Shop.limited)return;
    const c=Shop.c,actions=[],stock=Shop.stock;
    const option=(label,cost,apply,disabled=false)=>{
      actions.push([label+'　·　'+cost+' 金币',()=>{
        if(disabled || Shop.stock!==stock || Shop.free || Shop.limited || Game.gold<cost)return;
        Game.gold-=cost;
        Achievements.bought=true;
        apply();
        ShopArt.render('收好，别弄丢了。');
      },disabled || Game.gold<cost]);
    };
    const full=Game.slots.length===Config.items.keys.length;
    option(full?'背包已扩容':'扩容至 6 格普通道具＋1 格魔法',c.expand,()=>{
      while(Game.slots.length<Config.items.keys.length)Game.slots.push(null);
      Items.refresh();
    },full);
    option('刷新货架 · 本店每次涨 '+c.refresh+' 金币',c.refresh*(1+Shop.refreshes),()=>{
      Shop.refreshes++;
      Shop.prepare(Game.level,true);
    });
    for(const id of Game.relics){
      const done=Relics.boosted(id);
      option((done?'已强化 ':'强化 ')+Config.relics.types[id][0]+' · '+c.boosts[id],c.upgrade,()=>{
        (Game.route.boosts??=[]).push(id);
        Sound.fx('开启遗物');
      },done);
    }
    ShopArt.ask('整备　·　持有 '+Game.gold+' 金币\n按标价结算，扩容和强化本局有效。'+
      (Game.relics.size?'':'持有遗物后可强化。'),actions);
    ShopArt.panel.querySelector('.deal').classList.add('services');
  }
};
