// 讲价题独立于战斗棋盘。每轮同时找出所有显性、隐性唯一数。
const Bargain = (() => {
  // 洗牌不改变原数组。
  function shuffle(list) {
    const a = list.slice();
    for (let i=a.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1));
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  }

  // 按行、列、宫建立单元，宫内行列可以分别置换。
  function create({size:n,rows,cols,holes,steps}) {
    const range=k=>Array.from({length:k},(_,i)=>i);
    const axis=k=>shuffle(range(n/k)).flatMap(g=>shuffle(range(k)).map(i=>g*k+i));
    const cells=range(n*n), units=range(3*n).map(()=>[]);
    for (const i of cells) {
      units[Math.floor(i/n)].push(i);
      units[n+i%n].push(i);
      units[2*n+Math.floor(i/n/rows)*rows+Math.floor(i%n/cols)].push(i);
    }
    const masks=new Int32Array(n*n), moves=new Int32Array(n*n);
    // 每轮开始前冻结候选，避免同轮推导相互借用。
    function singles(board) {
      moves.fill(0);
      for(const i of cells) masks[i]=board[i]?0:(1<<n)-1;
      for(const unit of units) {
        let used=0;
        for(const i of unit) if(board[i]) used|=1<<(board[i]-1);
        for(const i of unit) masks[i]&=~used;
      }
      for(const unit of units) {
        let seen=0, repeated=0;
        for(const i of unit) {
          repeated|=seen&masks[i];
          seen|=masks[i];
        }
        for(const i of unit) {
          const m=masks[i];
          moves[i]|=(m&(m-1))===0?m:m&~repeated;
        }
      }
    }

    // 从合法终盘挖空。全部格子都能由必然推理填回，即证明存在且唯一。
    for (;;) {
      const digits=shuffle(range(n)).map(i=>i+1), columns=axis(cols);
      const answer=axis(rows).flatMap(r=>columns.map(c=>digits[(r*cols+Math.floor(r/rows)+c)%n]));
      const board=answer.slice(), empty=shuffle(cells).slice(0,holes);
      for(const i of empty) board[i]=0;
      const work=board.slice();
      let left=holes, target;
      for(let round=1;left;round++) {
        singles(work);
        // 在第 steps 轮才出现的格子，即使任选前面的推理也无法提前解出。
        const batch=empty.filter(i=>moves[i]);
        if(!batch.length) break;
        for(const i of batch) work[i]=32-Math.clz32(moves[i]);
        left-=batch.length;
        if(round===steps) target=batch[0];
        if(!left && target!==undefined) return {board,target,digit:answer[target]};
      }
    }
  }
  return {create};
})();
if(typeof module!=='undefined') module.exports=Bargain;
