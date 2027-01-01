# Error

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `error` | string | Yes | 人类可读的错误信息 |
| `code` | string | No | 可选的错误码；`LEDGER_UNREADABLE` 表示账本文件无法读取，`DUPLICATE_ID` 表示记录 id 已存在 |
