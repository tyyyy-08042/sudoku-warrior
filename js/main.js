UI.init();
Save.init();
Endings.init();
Achievements.init();

// 验收入口只接受正整数关卡，其他情况停留在封面。
const initialLevel = Number(new URLSearchParams(location.search).get('level'));
const validLevel = Number.isSafeInteger(initialLevel) && initialLevel >= Config.firstLevel && initialLevel <= Config.lastLevel;
const rule = new URLSearchParams(location.search).get('challenge');
if (new URLSearchParams(location.search).get("demo")==="all") {
  Demo.gallery();
} else if (Classic.init()) {
  // 经典模式直达时跳过闯关调试入口。
} else if (Endings.preview()) {
  Endings.play();
} else if (new URLSearchParams(location.search).get('ferry')==='1') {
  Ferry.preview();
} else if (Witch.boot(validLevel && initialLevel)) {
  // 新事件直达不进入普通关的介绍和倒计时。
} else if (new URLSearchParams(location.search).get('rob') === '1') {
  Robbery.pending = true;
  UI.start(validLevel ? initialLevel : Config.shop.levels[0]);
} else if (Object.hasOwn(Config.challenge.rules, rule)) {
  UI.start(validLevel ? initialLevel : Config.chapterSize, Config.maxHp, rule);
} else if (new URLSearchParams(location.search).get('shop') === '1') {
  UI.start(validLevel ? initialLevel : Config.shop.levels[0]);
} else if (validLevel) UI.start(initialLevel);
