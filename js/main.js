UI.init();

// 验收入口只接受正整数关卡，其他情况停留在封面。
const initialLevel = Number(new URLSearchParams(location.search).get('level'));
const validLevel = Number.isSafeInteger(initialLevel) && initialLevel >= Config.firstLevel && initialLevel <= Config.lastLevel;
const rule = new URLSearchParams(location.search).get('challenge');
if (Object.hasOwn(Config.challenge.rules, rule)) {
  UI.start(validLevel ? initialLevel : Config.chapterSize, Config.maxHp, rule);
} else if (validLevel) UI.start(initialLevel);
