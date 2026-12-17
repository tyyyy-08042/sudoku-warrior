const Sfx = (() => {
// 音效也沿用舞曲的小调音阶，和背景音乐叠在一起不打架。
const SCALE = [62,65,69,74,77,81,86,89,93,98];

const FX = {
  '填对': (b,t,n=1)=>{ const m=SCALE[Math.min(9,n-1)]; b.noise(t,.08,{vol:.6,type:'bandpass',freq:3200,to:900}); b.bone(t+.03,m,.8); b.bell(t+.03,m,.16,.4); },
  '填错': (b,t)=>{ b.tone(t,50,.3,{wave:'sawtooth',vol:.25,cut:700,slide:-7}); b.tone(t,51,.3,{wave:'sawtooth',vol:.2,cut:700,slide:-9}); },
  '暴击': (b,t)=>{ b.noise(t,.3,{vol:.4,type:'bandpass',freq:5200,to:500}); b.kick(t+.03,1); [74,81,86].forEach((m,i)=>b.bell(t+.03+i*.03,m,.2,.7)); },
  '闪电大招': (b,t)=>{ for(let i=0;i<9;i++) b.bone(t+i*.035,69+i*3,.2); b.noise(t+.32,.7,{vol:.55,type:'lowpass',freq:6500,to:120}); b.kick(t+.32,1); },
  '炸弹': (b,t)=>{ b.tone(t,86,.35,{wave:'sine',vol:.16,slide:-24}); b.noise(t+.36,.8,{vol:.7,type:'lowpass',freq:2400,to:70}); b.kick(t+.36,1); },
  '穿云箭': (b,t)=>{ b.noise(t,.28,{vol:.3,type:'bandpass',freq:900,to:6500,q:4}); for(let i=0;i<4;i++) b.bone(t+.18+i*.07,74+i*4,.5); },
  '金币': (b,t)=>{ for(let i=0;i<4;i++) b.bell(t+i*.07,[98,93,98,105][i],.3,.4); },
  '数字填完': (b,t)=>{ [74,77,81,86].forEach((m,i)=>b.bell(t+i*.06,m,.28,.6)); },
  '商店开门': (b,t)=>{ b.tone(t,40,.7,{wave:'sawtooth',vol:.12,cut:600,slide:5,vib:40}); b.bell(t+.65,81,.2); b.bell(t+.8,75,.2); },
  '被吃掉 + 打嗝': (b,t)=>{ b.tone(t,70,.4,{wave:'sawtooth',vol:.2,cut:1200,slide:-30}); for(let i=0;i<3;i++){ b.noise(t+.5+i*.3,.11,{vol:.5,type:'lowpass',freq:1100,to:200}); b.kick(t+.5+i*.3,.5); } b.tone(t+1.6,38,.55,{wave:'sawtooth',vol:.4,cut:480,slide:-5,vib:130}); },
  '公主说谢谢': (b,t)=>{ [81,77,74].forEach((m,i)=>b.bell(t+i*.28,m,.2,1)); b.tone(t+.9,26,1.8,{wave:'sawtooth',vol:.3,cut:260,attack:.5,release:.6}); }
};
// 短音按乐器分组，滑音只用于动作和角色拟声。
const bells={
  成就:[74,81,86,89],拿到道具:[77,81],开启遗物:[62,69,77,86],加心:[74,81],补心:[86],
  反弹盾:[69,86,81],锁定:[93,93],妙手:[86,81,89],凤凰:[62,69,74,77,81,86],
  怀表:[93,81],偷窃:[81,77,69],钟响:[38,50,57],走音:[81,80.6]
};
for(const [id,notes] of Object.entries(bells)) FX[id]=(b,t)=>notes.forEach((m,i)=>
  b.bell(t+i*(id==='走音'?0:.085),m,id==='钟响'?.5:.24,id==='钟响'?5:1));
const bones={选格:[86],按钮:[74],弹窗:[69,77],穿装备:[50,62],骰子:[69,74,69,65,62],
  拉杆:[62,55],转轮:[77],转盘:[81],锁链:[81,69,77,65,74,62],打字:[93],停一:[69],停二:[74],停三:[81]};
for(const [id,notes] of Object.entries(bones)) FX[id]=(b,t)=>notes.forEach((m,i)=>
  b.bone(t+i*.062,m,['选格','打字'].includes(id)?.042:.27));
function sweep(b,t,m,slide,len=.25,vol=.28,cut=850){
  b.tone(t,m,len,{slide,vol,cut,wave:'sawtooth',vib:32});
}
function air(b,t,f,to,len=.28,vol=.4){
  b.noise(t,len,{vol,type:'bandpass',freq:f,to});
}
function laugh(b,t,m,n){
  for(let j=0;j<n;j++) sweep(b,t+j*.145,m+j%2*4,-7,.09,.22,1500);
}
Object.assign(FX,{
  怪物受击(b,t){ b.kick(t,.42); b.bone(t,55,.35); },
  扣心(b,t){ FX.盾碎(b,t); b.kick(t,.84); },
  护盾(b,t){ b.bone(t,62,.55); b.bell(t,81,.28,.32); },
  獠牙(b,t){ air(b,t,450,3300); b.bell(t+.15,77); },
  倒下(b,t){ sweep(b,t,50,-23,.56); b.kick(t+.5); },
  过关:Music.cadence,
  瞄准(b,t){ sweep(b,t,69,5,.16,.14,1800); },
  盾碎(b,t){ air(b,t,5700,1200); [93,89,86].forEach((m,i)=>b.bone(t+.04*i,m)); },
  扑翅(b,t){ for(let i=0;i<3;i++) air(b,t+i*.12,1200,220,.14); },
  吸血(b,t){ air(b,t,2200,380,.45); sweep(b,t,62,-10,.31,.16); },
  拉弓(b,t){ sweep(b,t,50,17,.65,.12); air(b,t,800,4200,.6,.15); },
  引线(b,t){ air(b,t,6200,3200,1.4); },
  窃笑(b,t){ laugh(b,t,69,3); },
  喷火(b,t){ air(b,t,550,2400,1.6,.8); b.kick(t); },
  汪(b,t){ sweep(b,t,57,-9,.14,.39,1500); sweep(b,t+.21,62,-11,.12); },
  羽毛笔(b,t){ air(b,t,4100,1900,.14,.9); },
  大刀(b,t){ air(b,t,5500,400,.48,.7); b.kick(t+.24); },
  翅膀(b,t){ air(b,t,420,4600,.9); FX.加心(b,t); },
  泄气(b,t){ sweep(b,t,57,-13,.57); },
  狂笑(b,t){ laugh(b,t,62,9); for(let j=0;j<5;j++) FX.金币(b,t+j*.28); },
  嘎嘎(b,t){ laugh(b,t,74,4); },
  啪(b,t){ b.snare(t,.56); b.tone(t,81,.15,{slide:-24}); },
  冒泡(b,t){ b.tone(t,45+Math.random()*10,.09,{slide:16,vol:.13,wave:'sine'}); },
  黏液(b,t){ air(b,t,1400,330,.13); FX.冒泡(b,t); },
  咀嚼(b,t){ for(let i=0;i<3;i++){ air(b,t+i*.26,900,240,.13,.6); b.kick(t+i*.26,.35); } },
  大门(b,t){ sweep(b,t,33,7,1.15,.33,380); air(b,t,600,150,1.2); },
  撕照片(b,t){ for(let i=0;i<6;i++) air(b,t+i*.045,2400+i*500,700,.09); },
  烧照片(b,t){ air(b,t,3300,450,1.6); for(let i=0;i<8;i++) b.hat(t+i*.12,.12); },
  心跳(b,t,n=1){ b.kick(t,n); b.kick(t+.17,n*.66); }
});
return {names:Object.keys(FX),play(b,id,t,n){ if(FX[id]) Foley.play(b,id,t,n,FX[id]); }};
})();
