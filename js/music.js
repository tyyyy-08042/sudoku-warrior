const Music = (() => {
// 音高用 MIDI 编号，时值以拍为单位。0 表示休止。
const THEME = [
  [[74,1],[77,1],[81,1]], [[82,1.5],[81,.5],[77,1]], [[79,1],[76,1],[73,1]], [[76,2],[75,.5],[76,.5]],
  [[73,1],[76,1],[79,1]], [[82,1.5],[79,.5],[76,1]], [[77,1],[74,1],[69,1]], [[74,2],[0,1]],
  [[82,1],[79,1],[74,1]], [[86,1.5],[84,.5],[82,1]], [[81,1],[77,1],[74,1]], [[81,2],[80,.5],[81,.5]],
  [[82,1],[79,1],[75,1]], [[76,1],[73,1],[69,1]], [[74,1],[69,.5],[68,.5],[69,1]], [[74,2],[0,1]]
];
// 每小节：低音两个音，和弦三个音。
const DM=[38,45,[62,65,69]], A7=[45,40,[61,64,67]], GM=[43,38,[62,67,70]], EB=[39,46,[63,67,70]];
const CHORDS = [DM,DM,A7,A7,A7,A7,DM,DM,GM,GM,DM,DM,EB,A7,DM,DM];
// 小调变大调，让同一段旋律变温暖。
const bright = m => m && ({5:m+1,10:m+1,3:m+1}[m%12] ?? m);
const names=['封面','第一章','第二章','第三章','第一章 Boss','第二章 Boss','第三章 Boss','Boss','挑战关','最终魔王','商店','抢劫商人','女巫战','头奖','八音盒','拆掉它','照片','回家','失控','引路人','守门人','地狱之门','风声','时停','阵亡','营火','营火·第二夜'];
const bossTracks=['第一章 Boss','第二章 Boss','第三章 Boss','Boss','挑战关','最终魔王','抢劫商人','女巫战'];
const limits={八音盒:8,拆掉它:4,照片:4,守门人:5,阵亡:1};
// 章节普通版和重鼓版各自记录进度。华尔兹每八小节为一段。
function songId(name) {
  if(name.startsWith('第一章')) return 'moon';
  if(name.startsWith('第三章') || name==='最终魔王') return 'storm';
}
const chapters=names.slice(1,7);
const first=name=>bossTracks.includes(name) && !['抢劫商人','女巫战'].includes(name)?8:0;
function bar(b,name,i,t,state={}) {
  const c=Config.sound, k=i%16, mel=THEME[k], [lo,alt,ch]=CHORDS[k];
  const boss=bossTracks.includes(name), home=['回家','照片','地狱之门'].includes(name);
  const box=['八音盒','拆掉它','引路人','守门人'].includes(name);
  const clean=state.sanity>=9, low=state.sanity<=2;
  b.shift=0;
  b.back.gain.setTargetAtTime(b.shift?.52:.33,t,.08);
  b.clean=clean;
  b.mad=low || name==='失控' || name==='引路人';
  b.drift=!low && state.sanity<=4 ? 34 : 0;
  const id=songId(name);
  if(id){
    b.boss=boss;
    if(name==='最终魔王') state={...state,speed:(state.speed||1)*c.finalSpeed};
    return Songs.bar(b,id,i,t,state);
  }
  let bpm=c.tempo[name] || (home?88:c.waltz);
  if(name==='失控') bpm*=1+Math.min(1,i*.14);
  if(name==='守门人') bpm/=1+i*.24;
  if(name==='商店') bpm*=.98+.02*Math.sin(i*2);
  const q=60/(bpm*(state.speed||1)*(b.mad?1+.05*Math.sin(i*1.3):1));
  if(name.startsWith('营火')) return CampMusic.bar(b,i,t,q,THEME,name==='营火·第二夜');
  if(name==='风声') {
    b.noise(t,2.5,{type:'bandpass',freq:420,to:160,vol:.45});
    return 1.2;
  }
  if(name==='时停') { b.bone(t,i%2?70:62,.2); return 1.25; }
  if(name==='阵亡') {
    b.tone(t,62,1.3,{wave:'sawtooth',cut:700,vol:.26,slide:-32,decay:true});
    b.tone(t,38,1.6,{vol:.3,slide:-19,decay:true});
    return 2;
  }
  if(home || box) {
    const f=home?bright:m=>m;
    let x=t;
    for(const [m,len] of mel) {
      if(m) b.bell(x,f(m)+(home?0:12),home?.2:.17,home?1.7:1.2);
      x+=len*q*(home?1:1+Math.random()*.025);
    }
    if(name!=='守门人'){
      b.bell(t,f(ch[0]),.09,1.6);
      b.bell(t+q,f(ch[1]),.06); b.bell(t+2*q,f(ch[2]),.06);
    }
    if(home) for(const m of [lo+12,...ch]) b.tone(t,f(m),q*2.7,{vol:.04,attack:.3,release:.5,wet:true});
    return q*3;
  }
  const shop=name==='商店', sparse=shop || name==='封面', rich=!sparse && name!=='第一章';
  b.tuba(t,k%2?alt:lo,q*.7);
  if(!shop) for(const beat of [1,2]) b.organ(t+beat*q+(beat===1?-.018:0),ch,q*.32,.045);
  let x=t;
  for(const [m,len] of mel) {
    if(m){
      if(!sparse) b.reed(x,m,len*q);
      if(state.octave) b.reed(x,m+12,len*q,.065);
      if(sparse || clean || rich && (!boss || Math.floor(i/16)%2))
        b.bell(x,m+12,sparse?.17:.07,sparse?1.2:.6);
    }
    x+=len*q;
  }
  if(rich && k%4===3){ b.bone(t+q*2,81,.14); b.bone(t+q*2.5,82,.14); }
  if(rich){ b.hat(t+q,.035); b.hat(t+2*q,.035); }
  if(boss){ b.kick(t); b.snare(t+q,.11); b.snare(t+2*q,.15); b.tuba(t+2*q,lo+1,q*.4,.2); }
  if(b.shift && k%4===0) b.tone(t,26,q*6,{vol:.16,attack:.4,release:.6});
  if(name==='女巫战') for(let j=0;j<4;j++) Sfx.play(b,'冒泡',t+j*q*.73);
  return q*3;
}

function scene(){
  const spec=Game.spec;
  if(document.querySelector('#cinema')){
    const {branch,index}=Endings.shot;
    if(!branch || branch>=10) return '';
    if(branch===7) return '引路人';
    if(branch===8) return '风声';
    if(branch===9) return index===2?'':'第三章 Boss';
    if(branch===1 || branch===6) return index<3?'风声':index<6?'回家':'';
    if(branch===2) return index<2?'失控':performance.now()-Endings.start<Config.pull.eatMs*Config.pull.close && index===2?'失控':'';
    if(branch===5) return index?'第三章 Boss':'地狱之门';
    return Endings.titles[branch-1];
  }
  if(document.querySelector('#shop.ferry')) return '商店';
  if(document.querySelector('#settlement')) return '';
  if(Camp.d?.el.open) return Camp.q.night===2?'营火·第二夜':'营火';
  if(Game.status==='story' && !document.querySelector('#intro').hidden) return '第一章';
  if(!document.querySelector('#intro').hidden || !spec) return '封面';
  if(Game.status==='lost') return spec.voluntary?'':'阵亡';
  if(document.querySelector('#shop')) return '商店';
  if(Magic.watch) return '时停';
  if(spec.witch && !spec.pack) return '女巫战';
  if(spec.robbery) return '抢劫商人';
  const chapter=names[Config.chapter(Game.level)];
  if(spec.final) return '最终魔王';
  return spec.rule || spec.boss ? chapter+' Boss' : chapter;
}
function cadence(b,t){
  for(const [m,len] of THEME.slice(-2).flat()){
    if(m) b.reed(t,m,len*.29);
    t+=len*.29;
  }
}
  const variations={
    '理智很低':['第二章',{sanity:1}], '轻微走音':['第二章',{sanity:4}],
    '理智清明':['第一章',{sanity:10}], '时间紧迫':['第二章',{speed:Config.sound.rush}],
    '最终魔王·低血量':['最终魔王',{octave:true}]
  };
  for(const chapter of ['第一章','第三章']){
    for(const label of ['理智很低','轻微走音','理智清明','时间紧迫'])
      variations[chapter+'·'+label]=[chapter,variations[label][1]];
  }
return {variations,names,bar,scene,limits,cadence,chapters,songId,first};
})();
