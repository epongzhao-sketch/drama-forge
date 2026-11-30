// 生产 TiDB 一次性迁移：evaluations 加 conceptId 列 + 重建唯一索引（幂等，可重复执行）
// 背景：判档报告旧模型按项目存一份（无 conceptId），多方案项目会张冠李戴；
//       新模型按 (projectId, scope, epNo, conceptId) 分行。历史行 conceptId 为 NULL，重新判档后按方案分行。
// 用法（对目标库执行，默认读 .env 的 DATABASE_URL）：
//   npx tsx -r dotenv/config ./scripts/migrate-eval-conceptid.mts
import mysql from "mysql2/promise";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("缺少 DATABASE_URL（用 -r dotenv/config 加载 .env，或显式 export）");
  process.exit(1);
}

const conn = await mysql.createConnection(url);
try {
  const [cols] = await conn.query(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'evaluations' AND COLUMN_NAME = 'conceptId'`,
  );
  if ((cols as unknown[]).length === 0) {
    await conn.query(`ALTER TABLE evaluations ADD COLUMN conceptId varchar(64) NULL`);
    console.log("✓ 已加列 evaluations.conceptId");
  } else {
    console.log("· conceptId 列已存在，跳过加列");
  }

  const [idx] = await conn.query(`SHOW INDEX FROM evaluations WHERE Key_name = 'evaluations_project_scope_ep'`);
  const idxCols = new Set((idx as { Column_name: string }[]).map((r) => r.Column_name));
  if (!idxCols.has("conceptId")) {
    if (idxCols.size > 0) {
      await conn.query(`DROP INDEX evaluations_project_scope_ep ON evaluations`);
      console.log("✓ 已删除旧唯一索引（不含 conceptId）");
    }
    await conn.query(
      `CREATE UNIQUE INDEX evaluations_project_scope_ep ON evaluations (projectId, scope, epNo, conceptId)`,
    );
    console.log("✓ 已重建唯一索引（含 conceptId；历史 NULL 行在 MySQL 唯一索引下互不冲突）");
  } else {
    console.log("· 唯一索引已含 conceptId，跳过重建");
  }
  console.log("迁移完成。");
} finally {
  await conn.end();
}
