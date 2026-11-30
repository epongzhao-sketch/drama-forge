// isLoginAllowed 三分支语义（不连数据库、不依赖环境快照：每次调用实时读 process.env）
import { describe, it, expect, beforeEach } from "vitest";
import { isLoginAllowed } from "./access";

const OWNER = "owner-union-id";

beforeEach(() => {
  process.env.OWNER_UNION_ID = OWNER;
  delete process.env.ALLOWED_UNION_IDS;
});

describe("isLoginAllowed", () => {
  it("显式白名单：列表内放行、列表外拒绝", () => {
    process.env.ALLOWED_UNION_IDS = `a, ${OWNER}`;
    expect(isLoginAllowed("a")).toBe(true);
    expect(isLoginAllowed("stranger")).toBe(false);
  });

  it("显式白名单是唯一依据：owner 不在列同样拒绝", () => {
    process.env.ALLOWED_UNION_IDS = "a";
    expect(isLoginAllowed(OWNER)).toBe(false);
  });

  it("白名单解析容忍空格与空项", () => {
    process.env.ALLOWED_UNION_IDS = " a ,, b ,";
    expect(isLoginAllowed("b")).toBe(true);
    expect(isLoginAllowed("a")).toBe(true);
  });

  it("无白名单、有 owner：仅 owner 放行（线上单租户默认）", () => {
    expect(isLoginAllowed(OWNER)).toBe(true);
    expect(isLoginAllowed("stranger")).toBe(false);
  });

  it("两者皆空：不限制（自托管默认）", () => {
    process.env.OWNER_UNION_ID = "";
    expect(isLoginAllowed("stranger")).toBe(true);
  });
});
