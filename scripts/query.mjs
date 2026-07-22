#!/usr/bin/env node

const date = process.argv[2];
if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '')) {
  console.error('用法：node query.mjs YYYY-MM-DD');
  process.exit(2);
}

const sourceUrl = process.env.PIM_HOLIDAYS_URL
  ?? 'https://the-cold-season.github.io/china-mainland-holidays/holidays-2026.json';
const response = await fetch(sourceUrl);
if (!response.ok) {
  throw new Error(`无法读取在线节假日数据：${response.status} ${response.statusText}`);
}
const calendar = await response.json();
const matched = calendar.items.filter((item) => item.date === date);

console.log(JSON.stringify({ sourceUrl, date, items: matched, workdayStatus: matched.some((item) => item.kind === 'make-up-workday') ? 'make-up-workday' : matched.some((item) => item.kind === 'holiday') ? 'holiday' : 'ordinary-day' }, null, 2));
