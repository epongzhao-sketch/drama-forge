// 全集续写批次计划与断点续跑逻辑（纯函数，不连数据库）
import { describe, it, expect } from "vitest";
import { seriesPlan, nextSeriesBatchIndex } from "./seriesPlan";
import type { ConceptScriptPack, EpisodeScript } from "@contracts/pipeline";

const mkEp = (epNo: number) => ({ epNo, title: "", titleZh: "", scenes: [] }) as EpisodeScript;
const mkPack = (epNos: number[]): ConceptScriptPack =>
  ({
    conceptId: "c1",
    logline: "",
    directionCard: {},
    characters: [],
    episodes: epNos.map(mkEp),
    promoClips: [],
    status: "done",
  }) as unknown as ConceptScriptPack;

const range = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

describe("seriesPlan", () => {
  it("总集数 60 → 10 批，首批 11~15、末批 56~60", () => {
    const plan = seriesPlan(60);
    expect(plan.length).toBe(10);
    expect([plan[0].start, plan[0].end]).toEqual([11, 15]);
    expect([plan[9].start, plan[9].end]).toEqual([56, 60]);
  });

  it("总集数 62 → 末批 61~62（不足 5 集的尾批）", () => {
    const plan = seriesPlan(62);
    expect(plan.length).toBe(11);
    expect([plan[10].start, plan[10].end]).toEqual([61, 62]);
  });

  it("总集数 ≤ 首卡 10 → 空计划（无需续写）", () => {
    expect(seriesPlan(10).length).toBe(0);
    expect(seriesPlan(8).length).toBe(0);
  });
});

describe("nextSeriesBatchIndex", () => {
  it("全集已齐（1~60 连续）→ 返回 plan.length（视为完成）", () => {
    const plan = seriesPlan(60);
    expect(nextSeriesBatchIndex(mkPack(range(60)), plan)).toBe(plan.length);
  });

  it("从未续写（仅首卡 1~10）→ 从第 0 批（11~15）开始", () => {
    const plan = seriesPlan(60);
    expect(nextSeriesBatchIndex(mkPack(range(10)), plan)).toBe(0);
  });

  it("续到 20 集 → 从第 2 批（21~25）开始，完整批次跳过", () => {
    const plan = seriesPlan(60);
    expect(nextSeriesBatchIndex(mkPack(range(20)), plan)).toBe(2);
  });

  it("批内缺集（已有 1~22，缺 23~25）→ 仍回第 2 批补缺失集", () => {
    const plan = seriesPlan(60);
    expect(nextSeriesBatchIndex(mkPack(range(22)), plan)).toBe(2);
  });

  it("pack 为 null → 从第 0 批开始", () => {
    expect(nextSeriesBatchIndex(null, seriesPlan(60))).toBe(0);
  });
});
