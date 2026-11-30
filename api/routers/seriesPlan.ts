// 全集续写的批次计划与断点推断（纯函数，无环境依赖，供 seriesJobs 与单元测试使用）
import type { ConceptScriptPack } from "@contracts/pipeline";

// 与 pipeline.ts / packJobs.ts 中的常量保持一致（首卡集数 / 每批集数）
export const FIRST_CARD_EPISODES = 10;
export const EPISODES_PER_CHUNK = 5;

export interface SeriesPlanStep {
  batch: number;
  start: number;
  end: number;
  label: string;
}

/** 续写批次计划：首卡之后每 5 集一批，直到全剧总集数 */
export function seriesPlan(totalEpisodes: number): SeriesPlanStep[] {
  const steps: SeriesPlanStep[] = [];
  for (let start = FIRST_CARD_EPISODES + 1; start <= totalEpisodes; start += EPISODES_PER_CHUNK) {
    const end = Math.min(start + EPISODES_PER_CHUNK - 1, totalEpisodes);
    steps.push({
      batch: steps.length,
      start,
      end,
      label: `第 ${start}~${end} 集连贯剧本（全集 ${totalEpisodes} 集之续写）`,
    });
  }
  return steps;
}

/** 按已落库集数推断续跑起点：批次内全部集都在库则跳过（幂等），返回第一个缺集的批次 */
export function nextSeriesBatchIndex(pack: ConceptScriptPack | null, plan: SeriesPlanStep[]): number {
  const have = new Set((pack?.episodes ?? []).map((e) => e.epNo));
  for (const s of plan) {
    for (let n = s.start; n <= s.end; n++) {
      if (!have.has(n)) return s.batch;
    }
  }
  return plan.length;
}
