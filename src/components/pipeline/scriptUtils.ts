// 剧本文本导出与格式工具（纯函数，无 React 依赖）
// 场景头「集-场  日/夜  内/外  地点」；▲ 动作行；台词 角色(情绪): "EN"（中文）；【字幕】【特效】
import type {
  EpisodeScript,
  ScriptScene,
  ScriptBeat,
  ConceptScriptPack,
  DirectionCard,
  CharacterBio,
} from "@contracts/pipeline";

const CN_NUM = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];

/** 1→一，12→十二，21→二十一，60→六十 */
export function cnNum(n: number): string {
  if (n <= 10) return CN_NUM[n];
  if (n < 20) return `十${CN_NUM[n - 10]}`;
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  return `${CN_NUM[tens]}十${ones ? CN_NUM[ones] : ""}`;
}

export function sceneHeader(epNo: number, sc: ScriptScene): string {
  return `${epNo}-${sc.sceneNo}  ${sc.timeOfDay}  ${sc.intExt}  ${sc.location}`;
}

/** 模型有时会把 ▲ / 【】 直接写进文本，渲染与导出前统一剥掉 */
export function cleanAction(zh: string): string {
  return zh.replace(/^[▲\s]+/, "");
}
export function cleanNote(zh: string): string {
  return zh.replace(/^【+/, "").replace(/】+$/, "");
}

function formatBeat(b: ScriptBeat): string {
  switch (b.type) {
    case "dialogue":
      return b.isVo
        ? `${b.character ?? "？"} (vo): "${b.en ?? ""}"（${b.zh}）`
        : `${b.character ?? "？"}${b.mood ? `(${b.mood})` : ""}: "${b.en ?? ""}"（${b.zh}）`;
    case "caption":
      return `【字幕: ${b.en ?? ""}】（${b.zh}）`;
    case "note":
      return `【${cleanNote(b.zh)}】`;
    default:
      return `▲ ${cleanAction(b.zh)}`;
  }
}

export function formatScript(s: EpisodeScript): string {
  const lines: string[] = [];
  lines.push(`第${cnNum(s.epNo)}集${s.titleZh ? `《${s.titleZh}》` : ""}${s.title ? `（${s.title}）` : ""}`);
  for (const sc of s.scenes) {
    lines.push("");
    lines.push(sceneHeader(s.epNo, sc));
    if (sc.cast?.length) lines.push(`出场人物: ${sc.cast.join("、")}`);
    for (const b of sc.beats) lines.push(formatBeat(b));
  }
  return lines.join("\n");
}

/** 是否为旧版格式的剧本包（无方向卡/人物小传/集纲），需要重新产出 */
export function isLegacyPack(pack: { directionCard?: unknown; characters?: unknown; outline?: unknown }): boolean {
  return !pack.directionCard || !pack.characters || !pack.outline;
}

function formatDirectionCard(card: DirectionCard): string {
  const lines = ["一、方向卡"];
  lines.push(`核心期待：${card.expectation}`);
  lines.push(`元素：${card.elements.join("、")}`);
  lines.push(`忍的代价（写死）：${card.enduranceCost}`);
  if (card.clock) lines.push(`时钟：${card.clock}`);
  if (card.mastermind) lines.push(`真正的反派：${card.mastermind}`);
  lines.push(`「不得不破戒」的触发点：${card.breakingPoint}`);
  lines.push(`强弱格局：${card.powerMap}`);
  if (card.motifs?.length) lines.push(`母题复合：${card.motifs.join("、")}`);
  if (card.objectHooks?.length) {
    for (const o of card.objectHooks) lines.push(`物件钩：${o.name} —— ${o.chain}`);
  }
  if (card.colorCode) lines.push(`色彩编码：${card.colorCode}`);
  return lines.join("\n");
}

function formatBios(characters: CharacterBio[]): string {
  const lines = ["二、人物小传"];
  for (const c of characters) {
    lines.push("");
    lines.push(`【${c.name}｜${c.nameZh}】${c.role}${c.age ? `，${c.age}` : ""}`);
    if (c.realIdentity) lines.push(`真实身份：${c.realIdentity}`);
    if (c.coverIdentity) lines.push(`表面身份：${c.coverIdentity}`);
    if (c.captionCard) lines.push(`登场字幕卡：${c.captionCard}`);
    if (c.backstory) lines.push(`前史：${c.backstory}`);
    lines.push(`性格：${c.personality}`);
    if (c.desire) lines.push(`欲望：${c.desire}`);
    if (c.weakness) lines.push(`弱点：${c.weakness}`);
    if (c.weapon) lines.push(`武器/筹码：${c.weapon}`);
    if (c.arc4) lines.push(`四态弧线：起点「${c.arc4.start}」→ 转折「${c.arc4.turn}」→ 高潮「${c.arc4.climax}」→ 终点「${c.arc4.end}」`);
    else if (c.arc) lines.push(`弧光：${c.arc}`);
    if (c.powerPosition) lines.push(`强弱定位：${c.powerPosition}`);
    if (c.villainCheck) lines.push(`反派三查：${c.villainCheck}`);
  }
  return lines.join("\n");
}

function formatOutline(outline: NonNullable<ConceptScriptPack["outline"]>): string {
  const lines = ["三、全剧集纲"];
  lines.push(`大期待：${outline.expectation}`);
  lines.push(`框架：${outline.framework}`);
  lines.push(`核心梗：${outline.coreGimmick}`);
  for (const b of outline.beats) {
    lines.push("");
    lines.push(`第${b.epNo}集${b.paywall ? "【付费墙】" : ""}`);
    lines.push(`钩子：${b.hook}`);
    lines.push(`剧情：${b.plot}`);
    lines.push(`集尾悬念：${b.cliffhanger}`);
  }
  return lines.join("\n");
}

export function formatPackText(pack: ConceptScriptPack): string {
  const parts: string[] = [];
  parts.push(pack.logline);
  parts.push("");
  parts.push(formatDirectionCard(pack.directionCard));
  parts.push("");
  parts.push(formatBios(pack.characters));
  if (pack.outline) {
    parts.push("");
    parts.push(formatOutline(pack.outline));
  }
  parts.push("");
  parts.push(pack.outline ? "四、连贯剧本" : "三、连贯剧本");
  parts.push(pack.episodes.map(formatScript).join("\n\n\n"));
  parts.push("");
  parts.push(pack.outline ? "五、投流素材（完整单集 · 不连贯）" : "四、投流素材（完整单集 · 不连贯）");
  for (const c of pack.promoClips) {
    parts.push("");
    parts.push(`【投流素材｜${c.promoName}】落在第${c.epNo}集 · ${c.positionHint}`);
    parts.push(`情境前提：${c.premise}`);
    parts.push(formatScript(c.episode));
    parts.push(`【大字幕金句】"${c.hookLine}"（${c.hookLineZh}）`);
  }
  return parts.join("\n");
}
