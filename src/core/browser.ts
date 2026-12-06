import { chromium, type Frame, type Page } from "playwright";
import { API_PATH, TARGET_URL, USER_AGENT } from "./constants.js";
import { normalizeApiResponse } from "./parser.js";
import type { BranchMapping, QueueNumbers } from "../types/index.js";

/** 啟動 Chromium、執行 callback 後自動關閉瀏覽器 */
export async function withBrowser<T>(callback: (page: Page) => Promise<T>): Promise<T> {
  const browser = await chromium.launch({
    headless: true,
    // 可指定既有的 Chromium（例如 Playwright 瀏覽器版本與套件不符時）
    executablePath: process.env.DINTAIFUNG_CHROMIUM_PATH || undefined,
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });

  try {
    const context = await browser.newContext({ userAgent: USER_AGENT });
    const page = await context.newPage();
    return await callback(page);
  } finally {
    await browser.close();
  }
}

/** 在頁面中找出包含門市 <select> 的 frame */
export async function resolveQueueFrame(page: Page, debug = false): Promise<Frame> {
  await page.goto(TARGET_URL, { waitUntil: "networkidle", timeout: 30000 });
  await page.waitForSelector("select", { state: "visible", timeout: 10000 });

  const frames = page.frames();
  if (debug) console.log(`DEBUG frames=${frames.length}`);

  for (const frame of frames) {
    try {
      await frame.waitForSelector("select", { timeout: 2000 });
      return frame;
    } catch {
      /* 繼續找下一個 */
    }
  }

  throw new Error("找不到包含門市選單的 frame");
}

/** 從頁面的 <select> 取出所有門市名稱→storeId 對照表 */
export function extractBranchMapping(frame: Frame): Promise<BranchMapping> {
  return frame.evaluate(() => {
    const select = document.querySelector<HTMLSelectElement>("select");
    if (!select) return {} as Record<string, string>;

    const result: Record<string, string> = {};
    for (const option of Array.from(select.options)) {
      const text = option.textContent?.trim() ?? "";
      const value = option.value.trim();
      if (text && value) result[text] = value;
    }
    return result;
  });
}

/** 從門市選單找出目標門市的 storeId（option value） */
export async function findStoreIdInFrame(frame: Frame, branchName: string): Promise<string> {
  const storeId = await frame.evaluate((target): string | null => {
    const select = document.querySelector<HTMLSelectElement>("select");
    if (!select) return null;
    for (const option of Array.from(select.options)) {
      if (option.text.includes(target) && option.value.trim()) return option.value.trim();
    }
    return null;
  }, branchName);

  if (!storeId) throw new Error(`找不到門市：${branchName}`);
  return storeId;
}

/**
 * 在頁面內用 JS 呼叫官網自己使用的叫號端點
 *
 * 與官網切換門市時送出的請求相同（POST /Queue/Home/WebApiTest，欄位 storeid），
 * 直接拿 JSON，不必等 DOM 更新，也不會讀到預設門市的舊資料。
 */
export async function fetchQueueInPage(frame: Frame, storeId: string): Promise<unknown> {
  return frame.evaluate(
    async ({ path, id }) => {
      const form = new FormData();
      form.append("storeid", id);
      const res = await fetch(path, { method: "POST", body: form, credentials: "same-origin" });
      if (!res.ok) throw new Error(`WebApiTest HTTP ${res.status}`);
      return res.json();
    },
    { path: API_PATH, id: storeId },
  );
}

/** 查詢指定門市叫號（在頁面內以 JS 取得 JSON 後標準化） */
export async function extractQueueData(
  frame: Frame,
  branchName: string,
): Promise<{ waitTime: string; numbers: QueueNumbers }> {
  const storeId = await findStoreIdInFrame(frame, branchName);
  const payload = await fetchQueueInPage(frame, storeId);
  const { waitTime, numbers } = normalizeApiResponse(payload, branchName);
  return { waitTime, numbers };
}
