import { pool, query } from "../config/database";
import type { RowDataPacket } from "mysql2/promise";

export const DEFAULT_THEME = "emerald";

interface SettingsRow extends RowDataPacket {
  theme: string;
  logo: string | null;
}

export async function getSettings() {
  const rows = await query<SettingsRow[]>("SELECT theme, logo FROM settings WHERE id = 1 LIMIT 1");
  return {
    theme: rows[0]?.theme ?? DEFAULT_THEME,
    logo: rows[0]?.logo ?? null
  };
}

export async function updateTheme(theme: string) {
  await pool.execute(
    "INSERT INTO settings (id, theme) VALUES (1, ?) ON DUPLICATE KEY UPDATE theme = VALUES(theme)",
    [theme]
  );
  return { theme };
}

export async function updateLogo(logo: string) {
  await pool.execute(
    "INSERT INTO settings (id, logo) VALUES (1, ?) ON DUPLICATE KEY UPDATE logo = VALUES(logo)",
    [logo]
  );
  return { logo };
}

export async function removeLogo() {
  await pool.execute(
    "INSERT INTO settings (id, logo) VALUES (1, NULL) ON DUPLICATE KEY UPDATE logo = NULL"
  );
  return { logo: null };
}
