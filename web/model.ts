import { appPath } from "./paths";
export const kinds = {
  note: "说明文本",
  text: "文本框",
  radio: "单选框",
  check: "复选框",
  select: "下拉菜单",
};
export type Block = {
  required?: boolean;
  vertical?: boolean;
  content?: string;
  title: string;
  kind: keyof typeof kinds;
  options: string[];
};
export type Page = { blocks: Block[]; rev: string; answers: string[][] | null };
export async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
): Promise<T> {
  const res = await fetch(appPath("api/" + path), {
    method,
    headers: { "X-Dayfolio": "1", "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok)
    throw Error((await res.text()).trim().slice(0, 120) || "操作失败");
  return res.status === 204 ? (undefined as T) : res.json();
}
export const pad = (n: number) => String(n).padStart(2, "0");
export function local(d = new Date()) {
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}
export const week = "一二三四五六日";
