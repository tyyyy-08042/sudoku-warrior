const Classic = (() => {
  const cfg=Config.classic, spec={size:9,rows:3,cols:3};
  const debug=new URLSearchParams(location.search).get('classic');
  const direct=Object.hasOwn(cfg.holes,debug);
  const key='warrior-classic-difficulty';
  const digits=[1,2,3,4,5,6,7,8,9];
  const peers=Array.from({length:81},(_,i)=>Array.from({length:81},(_,j)=>j)
    .filter(j=>i!==j && (Math.floor(i/9)===Math.floor(j/9) || i%9===j%9 ||
      Sudoku.box(i,spec)===Sudoku.box(j,spec))));
  const intro=document.querySelector('#intro'), entry=document.createElement('button');
  let screen,grid,cells,keys,pencil,level,number,selected,writing,history,notes,board,given;
  let pending,prepare,advance;

  function unlock() {
    entry.hidden=!Endings.count() && Game.fastest===null;
  }
  function init() {
    entry.id='classicEntry';
    entry.textContent='经典模式';
    document.querySelector('#restart').after(entry);
    entry.onclick=enter;
    unlock();
    if(direct) enter();
    return direct;
  }
  function enter() {
    intro.hidden=true;
    document.body.classList.add('classic');
    screen=document.createElement('section');
    screen.id='classic';
    screen.innerHTML='<div class="cTop"><small></small><button>退出</button></div>'+
      '<div class="cLevels"><button>简单</button><button>普通</button><button>困难</button></div>';
    document.body.append(screen);
    screen.querySelector('button').onclick=exit;
    document.addEventListener('keydown',keydown,true);
    number=0;
    let last;
    try { last=Config.storage.getItem(key); } catch {}
    screen.querySelectorAll('.cLevels button').forEach((button,i)=>{
      const mode=Object.keys(cfg.holes)[i];
      button.classList.toggle('last',mode===last);
      button.onclick=()=>start(mode);
    });
    if(direct) start(debug);
  }
  function exit() {
    clearTimeout(advance);
    clearTimeout(prepare);
    document.removeEventListener('keydown',keydown,true);
    screen.remove();
    document.body.classList.remove('classic');
    intro.hidden=false;
    pending=advance=history=board=notes=given=grid=cells=keys=pencil=screen=null;
  }
  function start(mode) {
    level=mode;
    if(!direct) try { Config.storage.setItem(key,mode); } catch {}
    screen.querySelector('.cLevels').remove();
    screen.insertAdjacentHTML('beforeend','<div class="cGrid"></div><div class="cKeys"></div>'+
      '<div class="cTools"><button title="N">✎ 笔记</button><button title="Ctrl+Z">撤销</button><button title="退格键">擦除</button></div>');
    grid=screen.querySelector('.cGrid');
    cells=peers.map((_,i)=>{
      const cell=document.createElement('button');
      cell.tabIndex=-1;
      cell.style.animationDelay=Math.hypot(i%9-4,Math.floor(i/9)-4)*74+'ms';
      cell.onclick=()=>select(i);
      grid.append(cell);
      return cell;
    });
    keys=digits.map(d=>{
      const button=document.createElement('button');
      button.textContent=d;
      button.onclick=()=>edit(d);
      screen.querySelector('.cKeys').append(button);
      return button;
    });
    const tools=screen.querySelectorAll('.cTools button');
    pencil=tools[0];
    pencil.onclick=()=>{ if(!advance) { writing=!writing; paint(); } };
    tools[1].onclick=undo;
    tools[2].onclick=()=>edit(0);
    next();
  }
  function generate() {
    return Sudoku.create({...spec,holes:cfg.holes[level]}).board;
  }
  function next() {
    advance=null;
    given=pending || generate();
    pending=null;
    board=given.slice();
    notes=Array(81).fill(0);
    history=[];
    selected=-1;
    writing=false;
    screen.querySelector('small').textContent='第 '+(++number)+' 题';
    grid.classList.remove('done');
    paint();
    prepare=setTimeout(()=>{pending=generate();},150);
  }
  function select(i) {
    if(advance) return;
    selected=i;
    paint();
  }
  function undo() {
    if(advance || !history.length) return;
    ({board,notes,selected}=history.pop());
    paint();
  }
  function edit(d) {
    const i=selected;
    if(advance || i<0 || given[i] || (d && writing && board[i])) return;
    if(!writing && d===board[i] && !notes[i] || !d && !board[i] && !notes[i]) return;
    // 一次落笔只留一份快照，撤销时连同其他格被删的笔记一起还原。
    history.push({board:board.slice(),notes:notes.slice(),selected});
    if(writing && d) notes[i]^=1<<d;
    else {
      board[i]=d;
      notes[i]=0;
      if(d) for(const j of peers[i]) notes[j]&=~(1<<d);
    }
    if(d) Sound.fx('写字');
    paint();
    // 唯一解的盘面填满且无重复即完成，不用答案判断中间步骤。
    if(!board.includes(0) && !grid.querySelector('.conflict')) {
      grid.classList.add('done');
      advance=setTimeout(next,cfg.delay);
    }
  }
  function paint() {
    pencil.setAttribute('aria-pressed',writing);
    cells.forEach((cell,i)=>{
      const d=board[i];
      cell.classList.toggle('given',!!given[i]);
      cell.classList.toggle('conflict',!!d && peers[i].some(j=>board[j]===d));
      cell.classList.toggle('peer',!!peers[selected]?.includes(i));
      cell.classList.toggle('same',!!d && d===board[selected]);
      cell.classList.toggle('chosen',i===selected);
      if(notes[i]) cell.innerHTML='<span>'+digits.map(n=>'<i>'+(notes[i]&(1<<n)?n:'')+'</i>').join('')+'</span>';
      else cell.textContent=d || '';
    });
    keys.forEach((button,i)=>button.classList.toggle('full',board.filter(d=>d===i+1).length>=9));
  }
  function keydown(e) {
    const k=e.key.toLowerCase();
    if(k==='m') return;
    e.stopImmediatePropagation();
    if(k==='escape') { e.preventDefault(); return exit(); }
    if(!number) return;
    const i=Math.max(0,selected);
    const moves={arrowleft:i%9?i-1:i,arrowright:i%9<8?i+1:i,arrowup:i>=9?i-9:i,arrowdown:i<72?i+9:i};
    if((e.ctrlKey || e.metaKey) && k==='z') undo();
    else if(e.ctrlKey || e.metaKey || e.altKey) return;
    else if(Object.hasOwn(moves,k)) select(selected<0?0:moves[k]);
    else if(k==='backspace') edit(0);
    else if(k==='n') { if(!e.repeat) pencil.click(); }
    else if(/^[1-9]$/.test(k)) edit(+k);
    else return;
    e.preventDefault();
  }
  return {init,unlock};
})();
