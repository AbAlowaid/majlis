// Only server-owned SQL is compiled here. Values are always bound separately.
// Explicit schema qualification works with transaction poolers and no session state.
function compile(sql) {
  let index = 0;
  return sql
    .replace(
      /\b(FROM|INTO|JOIN|UPDATE) (rooms|gifts|clicks|settings|reports|limits|participants|sessions|proprietors|entries|rewards|admin_events|admin_accounts)\b/g,
      "$1 majlis.$2",
    )
    .replace(/\?/g, () => "$" + ++index);
}
export function database(pool) {
  return {
    prepare(sql) {
      const text = compile(sql);
      return {
        bind(...values) {
          const execute = (client) => client.query(text, values);
          return {
            execute,
            run: () => execute(pool),
            async first() {
              return (await execute(pool)).rows[0] ?? null;
            },
            async all() {
              return { results: (await execute(pool)).rows };
            },
          };
        },
      };
    },
    async batch(statements) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        for (const statement of statements) await statement.execute(client);
        await client.query("COMMIT");
      } catch (e) {
        await client.query("ROLLBACK");
        throw e;
      } finally {
        client.release();
      }
    },
  };
}
