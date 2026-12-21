'use strict';
/* ===== src/app/10-guide.js · 游戏简介/规则速览界面 ===== */
/* ---------- 游戏简介 ---------- */
var GUIDE_UNITS = {
  bomber: '3 格直线攻击（核心受损后变 2 格）；攻击后休整 1 回合（下个自己的回合不可行动，再下一回合恢复）。',
  fighter: '单格攻击；被攻击时 7×7 内可免费反击（最多 2 架）；战斗机攻击不会引发对方反击。友方轰炸机或侦察机任一全灭后，战斗机攻击后立即确认是否命中；两者均全灭时战斗机攻击只花 1K。',
  recon: '唯一情报来源：基础侦察范围随地图放大——小图 26×36 为 7 整行/5 整列，中图 39×54 为 11 整行/7 整列，大图 52×72 为 13 整行/9 整列（核心受损：5/3、7/5、9/5；自定义地图按同样比例）；被干扰时已攻击格按未命中蓝点显示，不提示干扰。高级侦察固定 7×7 并判断有无未受损目标（有目标时扫描框变红颤抖+警报音）。',
  strat: '5×5 去角范围攻击（21 格）；需准备 4 回合；只确认命中/未命中，被攻击区域在防守方下一回合内不能修理，其他区域可正常修理。可花 2K 发动自杀式攻击：7×7 全范围，攻击后本机消失，并使敌方下个回合 K−1（无需准备完毕，需弹窗确认）。',
  missile: '9×9 内一次性拦截来袭攻击，拦截后获得 1 格反击；不能被主动攻击或移动。',
  decoy: '需要 3 次命中才被击毁；可花 0K 沿同行/同列移动，不能穿过单位（残骸可以），每回合只能移动一次。',
  repairtruck: '单格 1/1（任意一次命中即被击毁）；存活时以它为中心的 7×7 范围内，我方单位修理仅需 1K（范围外 2K）；可花 2K 移动到任意空格（无路径限制，可覆盖残骸），移动算该车本回合行动；不算攻击机、不参与胜负判定。',
  balloon: '单格 1/1，但只有被选为主动攻击的中心格时才会被击毁；非中心的范围溅射、反击或预警机反击均不能击毁气球。被选为中心时立即消失，并只在攻击单位的未受损机翼格中随机伤害 1 格：轰炸机每格 1/4、战斗机每格 1/2、战略轰炸机每格 1/6（分别造成 3 / 6 / 2 点伤害，只伤这一格，不会一次击毁攻击机）；每场最多带 4 个（自定义 PvE 不限制）。',
  transport: '28 格大型运输机：第 10 回合开始时由玩家手动放置（可覆盖残骸）或跳过；不能普通攻击，可花 2K 发动自杀式攻击（7×7 全范围，攻击后本机消失并使敌方下个回合 K−1，需弹窗确认）；在场时每回合 K 变为 3，被击毁后恢复 2K；第 10 回合结束未放视为放弃。',
  awacs: '预警机（$22）：7×7 预警区（中心 3×3 受损后 5×5）被敌方侦察范围碰到时，可在敌方回合结束后用 1 架战斗机免费反击 1 格；也可花 1K 干扰我方 3×3 区域（敌方普通侦察把区域内已攻击格显示为未命中蓝点、不提示干扰；高级侦察提示结果不完整），或花 2K 做一次不会被敌方预警机发现的静默基础侦察（范围同侦察机基础侦察，随地图大小缩放）。'
};
function guideShape(key) {
  var spec = BG.UNITS[key], cs = 9, d = window.devicePixelRatio || 1;
  var xs = spec.cells.map(function (c) { return c[0]; }), ys = spec.cells.map(function (c) { return c[1]; });
  var minx = Math.min.apply(null, xs), maxx = Math.max.apply(null, xs);
  var miny = Math.min.apply(null, ys), maxy = Math.max.apply(null, ys);
  var w = (maxx - minx + 1) * cs, h = (maxy - miny + 1) * cs;
  var cv = document.createElement('canvas');
  cv.width = w * d; cv.height = h * d; cv.style.width = w + 'px'; cv.style.height = h + 'px';
  var c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0);
 var gts = getComputedStyle(document.body); c.fillStyle = (gts.getPropertyValue('--boardBg') || '').trim() || '#081008'; c.fillRect(0, 0, w, h);
  spec.cells.forEach(function (cl) {
    var x = (cl[0] - minx) * cs, y = (cl[1] - miny) * cs;
    c.fillStyle = spec.color; c.fillRect(x, y, cs, cs);
    c.strokeStyle = '#081008'; c.strokeRect(x + .5, y + .5, cs - 1, cs - 1);
    if (cl[3]) { c.fillStyle = '#ffd24a'; c.beginPath(); c.arc(x + cs / 2, y + cs / 2, Math.max(1, cs * .14), 0, 7); c.fill(); }
    if (cl[4]) { c.strokeStyle = '#ffd24a'; c.lineWidth = 1.6; c.beginPath(); c.arc(x + cs / 2, y + cs / 2, Math.max(2, cs * .28), 0, 7); c.stroke(); }
  });
  return cv;
}
