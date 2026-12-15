const Sudoku = (() => {
  // 用同一个编号规则处理三种宫格。
  function box(i, { size, rows, cols }) {
    return Math.floor(i / size / rows) * (size / cols) + Math.floor(i % size / cols);
  }

  // 随机打乱数组，供终盘生成和挖空使用。
  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }

  // 用位掩码记录行、列、宫的占用。生成时保留首解，验题时最多数到两个解。
  function solve(board, spec, generate = false) {
    const n = spec.size;
    const used = new Int32Array(3 * n);
    const empty = [];
    const units = board.map((_, i) => [Math.floor(i / n), n + i % n, 2 * n + box(i, spec)]);
    for (let i = 0; i < board.length; i++) {
      if (!board[i]) {
        empty.push(i);
        continue;
      }
      const bit = 1 << (board[i] - 1);
      for (const u of units[i]) {
        if (used[u] & bit) return 0;
        used[u] |= bit;
      }
    }

    // 优先试候选数字最少的格子，达到解数上限就回退。
    function search(depth, limit) {
      if (depth === empty.length) return 1;
      let best = depth, min = n + 1, mask = 0;
      for (let k = depth; k < empty.length; k++) {
        const [a, b, c] = units[empty[k]];
        const available = ((1 << n) - 1) & ~(used[a] | used[b] | used[c]);
        if (!available) return 0;
        let count = 0;
        for (let bits = available; bits; bits &= bits - 1) count++;
        if (count < min) {
          best = k;
          min = count;
          mask = available;
          if (min === 1) break;
        }
      }
      [empty[depth], empty[best]] = [empty[best], empty[depth]];
      const i = empty[depth];
      const [a, b, c] = units[i];
      const choices = [];
      for (; mask; mask &= mask - 1) choices.push(mask & -mask);
      if (generate) shuffle(choices);
      let total = 0;
      for (const bit of choices) {
        used[a] |= bit;
        used[b] |= bit;
        used[c] |= bit;
        board[i] = 32 - Math.clz32(bit);
        total += search(depth + 1, limit - total);
        if (generate && total) return total;
        board[i] = 0;
        used[a] ^= bit;
        used[b] ^= bit;
        used[c] ^= bit;
        if (total >= limit) break;
      }
      [empty[depth], empty[best]] = [empty[best], empty[depth]];
      return total;
    }
    return search(0, generate ? 1 : 2);
  }

  // 每个单位分别记录出现过一次以上、两次以上的候选位。
  function findable(board, spec) {
    const n = spec.size;
    const units = board.map((_, i) => [Math.floor(i / n), n + i % n, 2 * n + box(i, spec)]);
    const used = new Int32Array(3 * n), seen = used.slice(), repeated = used.slice();
    const masks = new Int32Array(board.length);
    board.forEach((d, i) => {
      if (d) for (const u of units[i]) used[u] |= 1 << (d - 1);
    });
    board.forEach((d, i) => {
      if (d) return;
      const [a,b,c] = units[i];
      const mask = masks[i] = ((1 << n) - 1) & ~(used[a] | used[b] | used[c]);
      for (const u of units[i]) {
        repeated[u] |= seen[u] & mask;
        seen[u] |= mask;
      }
    });
    const result = [];
    masks.forEach((mask, i) => {
      if (!mask) return;
      const [a,b,c] = units[i];
      const bit = mask & (mask - 1) ? mask & ~(repeated[a] & repeated[b] & repeated[c]) : mask;
      if (bit) result.push({ i, digit: 32 - Math.clz32(bit) });
    });
    return result;
  }

  // 在副本上逐轮填入所有确定格，卡住就撤销本次挖空。
  function simple(board, spec) {
    const copy = board.slice();
    while (copy.includes(0)) {
      const moves = findable(copy, spec);
      if (!moves.length) return false;
      for (const { i, digit } of moves) copy[i] = digit;
    }
    return true;
  }

  // 偶尔挖不够时换一个终盘。
  function create(spec) {
    const answer = Array(spec.size ** 2).fill(0);
    solve(answer, spec, true);
    const board = answer.slice();
    let remaining = 0;
    for (const i of shuffle([...board.keys()])) {
      board[i] = 0;
      if (!simple(board, spec)) board[i] = answer[i];
      else if (++remaining === spec.holes) break;
    }
    return remaining === spec.holes ? { board, answer, remaining } : create(spec);
  }

  return { box, create, solve, findable };
})();
