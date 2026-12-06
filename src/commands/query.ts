import {
  withBrowser,
  resolveQueueFrame,
  extractBranchMapping,
  fetchQueueInPage,
} from "../core/browser.js";
import { queryApi } from "../core/api.js";
import { normalizeApiResponse } from "../core/parser.js";
import { findStoreId, normalizeBranchLabel } from "../core/matcher.js";
import { log, printResult, exitWithError } from "../utils/cli.js";
import type { QueueResult } from "../types/index.js";

/**
 * 執行 query 指令
 *
 * 只開一次瀏覽器：讀門市選單取得 storeId，接著在頁面內用 JS 呼叫官網的叫號端點。
 * 頁面內呼叫失敗時，才改用 Node 直接呼叫 API。
 */
export async function runQuery(
  branch: string,
  options: { json: boolean; debug: boolean },
): Promise<void> {
  const { json, debug } = options;

  try {
    log("🚀 啟動鼎泰豐叫號查詢...", json);

    const outcome = await withBrowser(async (page) => {
      const frame = await resolveQueueFrame(page, debug);
      const mapping = await extractBranchMapping(frame);
      const resolved = findStoreId(mapping, branch);

      if (!resolved) {
        const available = Object.keys(mapping).map(normalizeBranchLabel).join("、");
        throw new Error(`找不到門市：${branch}。可用門市：${available}`);
      }

      const { storeId, matchedLabel } = resolved;
      log(`📍 目標門市：${branch}`, json);
      if (matchedLabel !== branch) log(`🔁 匹配門市：${matchedLabel}`, json);
      log(`🔍 對應 storeId：${storeId}`, json);

      try {
        const payload = await fetchQueueInPage(frame, storeId);
        if (debug) log(`DEBUG page payload=${JSON.stringify(payload)}`, json);
        return { storeId, payload, error: null as string | null };
      } catch (pageError) {
        const msg = pageError instanceof Error ? pageError.message : String(pageError);
        return { storeId, payload: null, error: msg };
      }
    });

    let result: QueueResult;
    if (outcome.error === null) {
      result = { ...normalizeApiResponse(outcome.payload, branch), source: "playwright" };
    } else {
      log(`⚠️ 頁面內查詢失敗，改用直接呼叫 API：${outcome.error}`, json);
      const payload = await queryApi(outcome.storeId);
      if (debug) log(`DEBUG api payload=${JSON.stringify(payload)}`, json);
      result = normalizeApiResponse(payload, branch);
    }

    printResult(result, json);
  } catch (error) {
    exitWithError(error, json);
  }
}
