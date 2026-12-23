import mysql, { type PoolConnection, type RowDataPacket } from "mysql2/promise";
import { env } from "./env";

type SqlValue = string | number | boolean | Date | Buffer | Uint8Array | bigint | null;

export const pool = mysql.createPool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  connectionLimit: env.DB_CONNECTION_LIMIT,
  waitForConnections: true,
  queueLimit: 0,
  charset: "utf8mb4",
  decimalNumbers: true,
  supportBigNumbers: true,
  bigNumberStrings: false
});

export async function query<T extends RowDataPacket[]>(sql: string, values: SqlValue[] = []): Promise<T> {
  const [rows] = await pool.execute<T>(sql, values);
  return rows;
}

export async function withTransaction<T>(work: (connection: PoolConnection) => Promise<T>): Promise<T> {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function verifyDatabaseSchema(): Promise<void> {
  const required: Record<string, string[]> = {
    user: ["id", "name", "email", "emailVerified", "createdAt", "updatedAt", "role"],
    session: ["id", "token", "userId", "expiresAt", "createdAt", "updatedAt", "ipAddress", "userAgent"],
    account: ["id", "userId", "providerId", "accountId", "accessToken", "refreshToken", "idToken", "accessTokenExpiresAt", "refreshTokenExpiresAt", "scope", "password", "createdAt", "updatedAt"],
    verification: ["id", "identifier", "value", "expiresAt", "createdAt", "updatedAt"],
    menu: ["id", "name", "description", "price", "category", "image_url", "is_available"],
    dining_tables: ["id", "table_number", "qr_token", "is_active"],
    guest_sessions: ["id", "table_id", "token_hash", "expires_at"],
    carts: ["id", "guest_session_id", "status"],
    cart_items: ["id", "cart_id", "menu_id", "quantity"],
    orders: ["id", "guest_session_id", "status", "payment_status", "total_amount", "payment_method", "customer_name", "notes", "idempotency_key", "tracking_token_hash", "created_at"],
    order_items: ["id", "order_id", "menu_id", "product_name", "unit_price", "quantity"],
    payments: ["id", "order_id", "method", "status", "proof_path", "rejection_reason", "verified_by", "verified_at"],
    order_status_history: ["id", "order_id", "status", "changed_by", "note", "created_at"],
    settings: []
  };
  const [rows] = await pool.query<RowDataPacket[]>(
    "SELECT TABLE_NAME, COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ?",
    [env.DB_NAME]
  );
  const actual = new Map<string, Set<string>>();
  for (const row of rows) {
    const table = String(row.TABLE_NAME);
    if (!actual.has(table)) actual.set(table, new Set());
    actual.get(table)!.add(String(row.COLUMN_NAME));
  }
  const missing = Object.entries(required).flatMap(([table, columns]) => {
    const absentTable = !actual.has(table);
    const absentColumns = columns.filter((column) => !actual.get(table)?.has(column));
    return absentTable ? [`${table} (table missing)`] : absentColumns.map((column) => `${table}.${column}`);
  });
  if (missing.length) {
    throw new Error(`Database schema mismatch for ${env.DB_NAME}; missing required fields: ${missing.join(", ")}. See docs/DATABASE.md. No database changes were made.`);
  }
  const [indexes] = await pool.query<RowDataPacket[]>(
    "SELECT TABLE_NAME, INDEX_NAME, NON_UNIQUE, GROUP_CONCAT(COLUMN_NAME ORDER BY SEQ_IN_INDEX) AS columns_in_index FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = ? GROUP BY TABLE_NAME, INDEX_NAME, NON_UNIQUE",
    [env.DB_NAME]
  );
  const uniqueSets = [
    ["orders", "guest_session_id,idempotency_key"],
    ["orders", "tracking_token_hash"],
    ["dining_tables", "qr_token"]
  ];
  const absentUnique = uniqueSets.filter(([table, columns]) =>
    !indexes.some((index) => index.TABLE_NAME === table && Number(index.NON_UNIQUE) === 0 && index.columns_in_index === columns)
  );
  if (absentUnique.length) {
    throw new Error(`Database schema requires unique indexes: ${absentUnique.map(([table, columns]) => `${table}(${columns})`).join(", ")}. See docs/DATABASE.md. No database changes were made.`);
  }
}
