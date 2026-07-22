# 中国大陆节假日与调休

本项目将人工维护的 2026 年节假日 Markdown 转换为两种产物：

- GitHub Pages 上的 `holidays-2026.md`：供人阅读和审阅。
- GitHub Pages 上的 `holidays-2026.json`：供 PIM Agent 在线查询工作日、法定假日与调休上班日；不作为本地持久数据使用。
- `docs/china-mainland-holidays.ics`：供 Apple Calendar 通过 HTTPS 订阅。

## 构建

```sh
node scripts/build.mjs
```

## 查询单日

```sh
node scripts/query.mjs 2026-10-10
```

该命令默认读取 GitHub Pages；在发布前可临时指定本地预览服务或测试 URL：

```sh
PIM_HOLIDAYS_URL=https://example.com/holidays-2026.json node scripts/query.mjs 2026-10-10
```

## 发布后订阅

发布到 GitHub Pages 后，在 macOS「日历」中选择“文件 → 新建日历订阅”，填入：

```text
https://the-cold-season.github.io/china-mainland-holidays/china-mainland-holidays.ics
```

所有事件为全天、透明事件：可见但不占用忙闲状态。
