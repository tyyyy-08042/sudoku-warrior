// 本地试玩或 ?report=1 启用。记录跟随本局存档，不联网。
const BattleLog = {
  enabled:location.protocol==='file:' || new URLSearchParams(location.search).get('report')==='1',
  get data(){return Game.route?.report;},
  reset(){
    if(!this.enabled)return;
    Game.route.report={rows:[],income:0,spent:0,gain:0,used:[],opening:Game.gold};
    document.querySelectorAll('[data-report]').forEach(b=>b.remove());
  },
  resume(){
    if(!this.enabled || this.data)return;
    this.reset();
    this.data.partial=true;
    if(Game.status!=='won')this.begin();
  },
  begin(){
    const d=this.data;
    if(!d || d.closed)return;
    const s=Game.spec;
    d.rows.push({level:Game.level,type:s.rule||(s.witch?'女巫':s.robbery?'商人':''),
      sword:Game.sword,gear:Game.gear.weapon?.name||'无',hp:s.initial,
      manual:0,auto:0,damage:{manual:0,item:0,bolt:0,relic:0},items:[]});
  },
  get row(){return this.data?.rows.at(-1);},
  fill(source,damage){
    const r=this.row;
    if(!r || r.result)return;
    const manual=source==='manual';
    r[manual?'manual':'auto']++;
    this.damage(manual?'manual':source==='bolt'?'bolt':'item',damage);
  },
  damage(kind,n){
    const r=this.row;
    if(r && !r.result)r.damage[kind]+=n;
  },
  gain(){if(this.data && !this.data.closed)this.data.gain++;},
  use(id){
    if(!this.data || this.data.closed)return;
    const name=Config.magic.types[id]?.[0] || Config.items.types[id]?.name || Config.items.advanced[id]?.name || id;
    this.data.used.push(name);
    this.row?.items.push(name);
  },
  finish(status){
    const d=this.data,r=this.row;
    if(!d || !r || d.closed)return;
    r.result=status==='lost'?'败':Magic.skipped?'跳过':Game.remaining?'击杀':'清盘';
    r.seconds=Math.round((Date.now()-Game.startedAt-Game.spec.startElapsed)/1000);
    if(status==='won')return;
    d.closed=true;
    d.elapsed=Date.now()-Game.startedAt;
    d.gold=Game.gold;

  },
  text(){
    const d=this.data, rows=d.rows;
    const sum=fn=>rows.reduce((n,r)=>n+fn(r),0);
    const m=sum(r=>r.manual),a=sum(r=>r.auto);
    const sec=Math.floor((d.elapsed??((Magic.lesson?.wall??Date.now())-Game.startedAt))/1000);
    const keys=['manual','item','bolt','relic'], damage=keys.map(k=>sum(r=>r.damage[k]));
    const total=damage.reduce((a,b)=>a+b,0);
    const pct=(n,t)=>t?(100*n/t).toFixed(1)+'%':'—';
    return [
      '数独勇士 v1.13.1 · '+Config.modes[Config.mode][0]+(d.partial?' · 从续档开始统计':''),
      '本局计时 '+Math.floor(sec/60)+'分'+sec%60+'秒 · 手填 '+m+'（'+pct(m,m+a)+'） · 自动 '+a,
      '伤害占比（剑击含暴击与连击 / 道具含提示 / 落雷 / 骰子） '+damage.map(n=>pct(n,total)).join(' / '),
      '共鸣（双斩 / 三斩 / 天罚） '+[2,3,4].map(k=>sum(r=>r.chords?.[k]||0)).join(' / ')+
        ' · 追加伤害 '+sum(r=>r.extra||0).toFixed(1)+'（已计入剑击）',
      '遗物追击 '+sum(r=>r.buildDamage||0).toFixed(1)+'（已计入剑击）'+(sum(r=>r.links||0)?' · 遗物共鸣 '+sum(r=>r.links||0)+' 次':''),
      Object.keys(Config.builds.items).map(id=>[id,sum(r=>r.fired?.[id]||0)]).filter(([,n])=>n)
        .map(([id,n])=>Config.builds.items[id][1]+' ×'+n).join(' · '),
      '金币 初始 '+d.opening+' · 获得 '+d.income+' · 支出 '+d.spent+' · 剩余 '+(d.gold??Game.gold),
      '道具 获得 '+d.gain+' · 使用 '+d.used.length+' · 零手填胜利 '+rows.filter(r=>!r.manual && ['击杀','清盘'].includes(r.result)).length,
      '关卡 | 结果 | 秒 | 手填/自动 | 敌血 | 剑 | 使用道具',
      ...rows.map(r=>[r.level+r.type,r.result||'进行中',r.seconds??'—',r.manual+'/'+r.auto,r.hp,r.sword+' '+r.gear,r.items.join('、')||'—'].join(' | '))
    ].join('\n');
  },
  attach(el,ready=false){
    el.querySelector('[data-report]')?.remove();
    if(!this.enabled || ready || !this.data)return;
    const b=document.createElement('button');
    b.dataset.report='';b.textContent='战斗报告';b.onclick=()=>this.open();el.append(b);
  },
  open(){
    const box=document.createElement('dialog');
    box.style.cssText='width:min(620px,90vw);max-height:82vh;overflow:auto';
    box.innerHTML='<h2>战斗报告</h2><textarea readonly aria-label="战斗报告" style="width:96%;height:42vh;font:14px/1.6 monospace"></textarea><br><button>复制报告</button> <button>关闭</button>';
    const field=box.querySelector('textarea'),copy=box.querySelector('button');
    field.value=this.text();
    copy.onclick=async()=>{
      try{await navigator.clipboard.writeText(field.value);copy.textContent='已复制';}
      catch{field.focus();field.select();copy.textContent='已选中，请手动复制';}
    };
    box.lastElementChild.onclick=()=>box.close();
    box.onclose=()=>box.remove();
    document.body.append(box);box.showModal();
  }
};
