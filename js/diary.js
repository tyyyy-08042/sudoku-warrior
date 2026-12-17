const Diary = (() => {
  const key = 'sudoku-warrior-diary';
  const pages = [
    '我不记得自己是怎么进来的。只记得一扇门，和很亮的光。',
    '墙上的题越来越难。我开始忘记一些事……妈妈做的饭是什么味道？',
    '今天在荒原上看到一个倒下的人。他绑着和我一样的头巾。',
    '守门的怪物说话了。它的声音，很像我。',
    '如果你读到这里：别走进那扇门。跟着指针走。'
  ];
  let saved = 0, current = 0;

  // 存储不可用时仍可在同一窗口接续阅读。
  function begin(reset = false) {
    try {
      const value = Number(Config.storage.getItem(key));
      if (Number.isInteger(value) && value <= pages.length) saved = Math.max(saved, value);
    } catch {}
    current = reset ? 0 : saved;
  }

  // 封面仅展示正式存档中读过的内容。
  function init() {
    begin();
    const button = document.getElementById('readDiary');
    button.hidden = !saved;
    button.onclick = () => {
      const book = document.getElementById('journal');
      const list = book.querySelector('ol');
      list.replaceChildren();
      pages.forEach((page,i) => {
        const line = document.createElement('li');
        line.textContent = i < saved ? page : '……';
        list.append(line);
      });
      book.showModal();
    };
  }

  // 调试只推进内存游标，正式开局重新从存档接续。
  function read(canvas) {
    const text = pages[current++];
    Game.story.diaryPages++;
    if (!Game.debugRun) {
      saved = current;
      if (saved === pages.length) Achievements.unlock('读完日记');
      try { Config.storage.setItem(key, String(saved)); } catch {}
    }
    const dialog = canvas.closest('dialog');
    dialog.classList.add('page');
    dialog.querySelector('h2').textContent = '第 ' + current + ' 页 / 共 ' + pages.length + ' 页';
    canvas.remove();
    return text;
  }

  return { init, begin, read, get complete() { return saved === pages.length; }, get available() { return current < pages.length; } };
})();
