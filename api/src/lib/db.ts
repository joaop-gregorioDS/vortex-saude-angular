import { PrismaClient } from "@prisma/client";

const g = globalThis as unknown as { prisma?: PrismaClient };
export const db = g.prisma ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") g.prisma = db;

export const APP_VERSION = process.env.APP_VERSION ?? "0.1.0";

export async function getSetting(key: string, def = ""): Promise<string> {
  const s = await db.setting.findUnique({ where: { key } });
  return s?.value ?? def;
}
export async function getSettingNum(key: string, def: number) {
  const v = Number(await getSetting(key, String(def)));
  return Number.isFinite(v) ? v : def;
}
export async function getSettingBool(key: string, def = false) {
  const v = await getSetting(key, def ? "1" : "0");
  return v === "1" || v === "true";
}
export async function setSetting(key: string, value: string) {
  await db.setting.upsert({ where: { key }, update: { value }, create: { key, value } });
}
