const Songs = (()=>{
// ───────── 新曲谱 ─────────  和弦：[低音, 和弦音…]
const F=[41,65,69,72], C=[36,64,67,72], Dm=[38,62,65,69], Bb=[34,62,65,70], Gm=[43,62,67,70], Am=[45,64,69,72], G=[43,62,67,71], Em=[40,64,67,71],
  Ed=[40,64,67,70], A=[45,61,64,69], ACs=[37,61,64,69], FC=[36,65,69,72], GB=[35,62,67,71];
const LULL3 = [[[74,1],[77,1],[81,2]],[[82,1.5],[81,.5],[77,2]],[[79,1],[76,1],[73,2]],[[76,2],[74,1],[76,1]],
  [[73,1],[76,1],[79,2]],[[82,1.5],[79,.5],[76,2]],[[77,1],[74,1],[69,2]],[[74,3],[0,1]]];

const SONGS = {
  // 第一章 B：六八拍民间舞，三弦领头，跳跃感更强
  moon: { bpm:Config.sound.moon, beats:6, gain:1, form:['空灵鼓+贝斯','三弦','二胡','二胡（摇篮曲）','三弦独奏','合奏'],
    chords:[Am,G,F,C,Am,G,F,Am], chordsB:[Am,F,G,Em,Dm,Am,F,G],
    mel:[[[69,2],[72,1],[74,2],[76,1]],[[79,2],[76,1],[74,3]],[[72,2],[74,1],[76,2],[72,1]],[[67,3],[72,3]],
      [[69,2],[72,1],[74,2],[76,1]],[[79,1],[81,1],[79,1],[76,2],[74,1]],[[72,1],[74,1],[72,1],[69,2],[67,1]],[[69,4],[0,2]]],
    lull:[[[69,2],[72,2],[76,2]],[[77,3],[76,1],[72,2]],[[74,2],[71,2],[67,2]],[[71,4],[71,2]],[[69,2],[74,2],[77,2]],[[76,3],[74,1],[72,2]],[[72,2],[69,2],[65,2]],[[67,4],[0,2]]],
    bar(b,s,k,t,q) {
      const lull = s===3, [lo,...ch] = (lull?this.chordsB:this.chords)[k], solo = s===4;
      const lead = lull?this.lull[k]:s?this.mel[k]:null;
      [0,1,2,3,4,5].forEach(j=>{ if (!solo||j%3===0) b.drum(t+j*q,fit([ch[0],ch[2],ch[1],ch[2],ch[1]+12,ch[2]][(j+k%2*3)%6],j,2,lead,ch)||ch[0],j%3?.085:.17); });
      if (!solo) {
        b.bass(t,lo,q*1.6); b.bass(t+3*q,lo+7,q*1.2,.4); b.bass(t+5*q,lo+12,q*.7,.3);
        b.skin(t,b.boss?.65:.36); b.skin(t+3*q,b.boss?.5:.2); b.skin(t+5*q,.16);
        for (let j=0;j<6;j++) b.shaker(t+j*q,j%3===2?.07:.03);
        if (s) b.clap(t+3*q,.1);
      }
      if (s===1||solo||s===5) play(b,t,this.mel[k],q,(x,m,l)=>b.sanxian(x,m,l,solo?.45:.62));
      if (s===2||s===5) b.bow(t,this.mel[k],q,{vol:s===5?.1:.14});
      if (s===2||lull) [0,2,3,5].forEach((p,j)=>b.sanxian(t+p*q,fit(ch[j%3],p,.8,lead,ch)||ch[0],q*.8,.17));
      if (lull) b.bow(t,this.lull[k],q,{vol:.15});
      if (b.boss) { for (const j of [1,2,4,5]) b.snare(t+j*q,.07); b.kick(t+3*q,.5); for (let j=0;j<12;j++) b.pluck('sanxian',t+j*q/2,lo+24,q*.3,.12); }
    } },
  // 第三章 B：下行的“悲叹低音”，弦乐暴风雨
  storm: { bpm:Config.sound.storm, beats:4, gain:1, form:['弦乐','加鼓','小提琴','管风琴（摇篮曲）','管风琴独奏','合奏'],
    chords:[Dm,ACs,FC,GB,Bb,A,Gm,A], chordsB:[Dm,Dm,A,A,A,A,Dm,Dm],
    mel:[[[81,.5],[74,.5],[74,.5],[76,.5],[77,.5],[76,.5],[74,1]],[[81,.5],[73,.5],[73,.5],[74,.5],[76,.5],[74,.5],[73,1]],
      [[81,.5],[72,.5],[72,.5],[74,.5],[77,.5],[79,.5],[81,1]],[[83,.5],[74,.5],[74,.5],[76,.5],[79,.5],[81,.5],[83,1]],
      [[82,.5],[77,.5],[77,.5],[79,.5],[82,.5],[84,.5],[86,1]],[[85,.5],[81,.5],[81,.5],[79,.5],[76,.5],[79,.5],[81,1]],
      [[82,.5],[79,.5],[79,.5],[77,.5],[74,.5],[76,.5],[79,1]],[[81,1],[76,.5],[73,.5],[69,1],[0,1]]],
    bar(b,s,k,t,q) {
      const lull = s===3, solo = s===4, [lo,...ch] = (lull?this.chordsB:this.chords)[k];
      if (solo) {
        play(b,t,this.mel[k],q,(x,m,l)=>b.pipe(x,[m,m-12],l*.9,.07)); for (let p=0;p<4;p++) b.pipe(t+p*q,fit(lo,p,.95,this.mel[k],ch)||lo,q*.96,.08);
        if (k>3) for (let j=0;j<4;j++) b.skin(t+j*q,.2+.05*k);
        return;
      }
      const lead = lull?LULL3[k]:s===2||s===5?this.mel[k]:null;
      for (let i=0;i<16;i++) b.tone(t+i*q/4,fit(ch[[0,0,1,1,2,2,1,1][i>>1]],i/4,.2,lead,ch)||ch[0],q*.15,{wave:'sawtooth',vol:(i%4?.055:.1)*(lull?.7:1),cut:2600,attack:.008,release:.03,detune:i%2?5:-5});
      for (let i=0;i<8;i++) b.bass(t+i*q/2,fit(i%2?lo+12:lo,i/2,.4,lead,ch)||lo,q*.4,.42);
      if (s || k>3) beat(b,t,q,k);
      if (s===2||s===5) { b.bow(t,this.mel[k],q,{vol:.13,erhu:false});
        if(b.octave) b.bow(t,this.mel[k],q,{vol:.065,erhu:false,shift:12}); }
      if (s===5) this.mel[k].reduce((x,[m,l])=>(m&&b.harp(x,m,l*q*.95,.3),x+l*q),t);
      if (s===1) for (let i=0;i<8;i++) b.harp(t+i*q/2,ch[[2,1,0,1][i%4]]+12,q*.48,.32);
      if (lull) { play(b,t,LULL3[k],q,(x,m,l)=>b.pipe(x,[m,m-12],l*.95,.08)); b.pipe(t,fit(lo,0,3.9,LULL3[k],ch)||lo,q*3.9,.07); }
      if (s===5) for (let p=0;p<4;p++) b.pipe(t+p*q,[...new Set(ch.map(m=>fit(m,p,.9,lead,ch)).filter(Boolean))],q*.92,.028);
    } }
};
// 伴奏让路：如果这个音和主旋律正好差半音（听着打架），就换成和弦里最近的、不打架的音
const clash = (a,b) => [1,11].includes(Math.abs(a-b)%12);
function fit(m,from,len,lead,pool) {
  const busy = []; let x = 0;
  for (const [n,l] of lead||[]) { if (n && x<from+len-.02 && x+l>from+.02) busy.push(n); x += l; }
  const ok = n => !busy.some(v=>clash(n,v));
  if (ok(m)) return m;
  return pool.flatMap(n=>[n-12,n,n+12]).filter(ok).sort((a,b)=>Math.abs(a-m)-Math.abs(b-m))[0] ?? 0;
}
function play(b,t,mel,q,fn) { let x = t; for (const [m,l] of mel) { if (m) fn(x,m,l*q); x += l*q; } }
// 第三章共用的重鼓
function beat(b,t,q,k) {
  for (let j=0;j<4;j++) { b.kick(t+j*q,.7); b.hat(t+(j+.5)*q,.08,.06); if (j%2) { b.snare(t+j*q,.2); b.clap(t+j*q,.06); } }
  if (k===7) for (let j=0;j<6;j++) b.snare(t+(2.5+j/4)*q,.08+j*.025);
  if (b.boss) { for (let j=0;j<8;j++) b.kick(t+(j+.5)*q/2,.42); b.skin(t,.6); b.skin(t+2.5*q,.45); }
}

// 用同一份编曲静音遍历，包含 Boss 专用拨弦和 fit 改过的音高。
function prepare(b,id) {
  b.prepared ??= new Set();
  if(b.prepared.has(id)) return;
  const pick=kind=>(t,m)=>b.sample(kind,m);
  const silent=()=>{};
  const probe={boss:true,bass:pick('bass'),harp:pick('harp'),sanxian:pick('sanxian'),
    pluck:(kind,t,m)=>b.sample(kind,m),drum:silent,skin:silent,shaker:silent,clap:silent,
    bow:silent,snare:silent,kick:silent,pipe:silent,tone:silent,hat:silent};
  const song=SONGS[id];
  for(let i=0;i<song.form.length*8;i++) song.bar(probe,Math.floor(i/8),i%8,0,60/song.bpm);
  b.prepared.add(id);
}
// 按试听页的段落顺序排一小节。
function bar(b,id,i,t,state) {
  prepare(b,id);
  b.usedHall=true;
  b.octave=state.octave;
  const song=SONGS[id], part=Math.floor(i/8)%song.form.length, k=i%8;
  const q=60/(song.bpm*(state.speed||1)*(b.mad?1+.05*Math.sin(i*1.3):1));
  song.bar(b,part,k,t,q);
  const lead=part===3?(song.lull||LULL3):part>=2||part===1&&id==='moon'?song.mel:null;
  if(b.clean && lead) play(b,t,lead[k],q,(x,m)=>b.bell(x,m+12,.05,.6));
  return song.beats*q;
}
return {bar,prepare};
})();
