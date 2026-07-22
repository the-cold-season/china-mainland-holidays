#!/usr/bin/env node

import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const projectDir = resolve(scriptDir, '..');
const sourcePath = resolve(
  projectDir,
  '../../../personal-vault/life/calendar/holidays-2026.md',
);
const outputDir = resolve(projectDir, 'docs');
const year = 2026;

function escapeIcs(value) {
  return value.replaceAll('\\', '\\\\').replaceAll(';', '\\;').replaceAll(',', '\\,').replaceAll('\n', '\\n');
}

function uidFor(date, kind) {
  return `${createHash('sha256').update(`china-mainland-${date}-${kind}`).digest('hex').slice(0, 24)}@the-cold-season.github.io`;
}

function eventTitle(item) {
  if (item.kind === 'make-up-workday') return `调休上班 · ${item.holiday}`;
  if (item.type === '假期') return `${item.holiday}（休）`;
  return `${item.holiday} · ${item.type}`;
}

function toIcsDate(date) {
  return date.replaceAll('-', '');
}

function nextDay(date) {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + 1);
  return value.toISOString().slice(0, 10);
}

function parseMarkdown(markdown) {
  let holiday = null;
  const items = [];

  for (const line of markdown.split('\n')) {
    const heading = line.match(/^##\s+(.+)\s*$/);
    if (heading) {
      holiday = heading[1].trim();
      continue;
    }

    const row = line.replaceAll('**', '').match(/^\|\s*(\d{2}-\d{2})[^|]*\|\s*([^|]+?)\s*\|\s*$/);
    if (!holiday || !row || row[1] === '日期') continue;

    const type = row[2].trim();
    const date = `${year}-${row[1]}`;
    const kind = type === '调休上班' ? 'make-up-workday' : 'holiday';
    items.push({ date, holiday, type, kind });
  }

  if (items.length === 0) throw new Error('未能从节假日 Markdown 解析出任何日期');
  return items.sort((a, b) => a.date.localeCompare(b.date));
}

function buildIcs(items) {
  const now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const events = items.map((item) => [
    'BEGIN:VEVENT',
    `UID:${uidFor(item.date, item.kind)}`,
    `DTSTAMP:${now}`,
    `DTSTART;VALUE=DATE:${toIcsDate(item.date)}`,
    `DTEND;VALUE=DATE:${toIcsDate(nextDay(item.date))}`,
    `SUMMARY:${escapeIcs(eventTitle(item))}`,
    `CATEGORIES:${item.kind === 'holiday' ? '中国大陆节假日' : '中国大陆调休上班'}`,
    'TRANSP:TRANSPARENT',
    `DESCRIPTION:${escapeIcs(`来源：2026 年中国法定节假日安排；类型：${item.type}`)}`,
    'END:VEVENT',
  ].join('\r\n'));

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//the-cold-season//China Mainland Holidays//ZH',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:中国大陆节假日与调休',
    'X-WR-TIMEZONE:Asia/Shanghai',
    ...events,
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

const source = await readFile(sourcePath, 'utf8');
const items = parseMarkdown(source);
const output = {
  calendar: '中国大陆节假日与调休',
  region: 'CN',
  year,
  sourceDescription: '2026 年中国法定节假日安排',
  generatedAt: new Date().toISOString(),
  items,
};

await mkdir(outputDir, { recursive: true });
await writeFile(resolve(outputDir, 'holidays-2026.md'), source);
await writeFile(resolve(outputDir, 'holidays-2026.json'), `${JSON.stringify(output, null, 2)}\n`);
await writeFile(resolve(outputDir, 'china-mainland-holidays.ics'), buildIcs(items));

const holidayCount = items.filter((item) => item.kind === 'holiday').length;
const workdayCount = items.filter((item) => item.kind === 'make-up-workday').length;
console.log(`已生成 ${items.length} 条：${holidayCount} 个休假日，${workdayCount} 个调休上班日。`);
