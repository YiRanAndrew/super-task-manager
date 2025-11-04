# 超级任务管理系统（开发说明）

本项目使用 React + TypeScript + Vite 构建前端，并配套 Express 提供本地 API 服务。

## 开发端口锁定（LOCKED）

- 前端（Vite）：`http://localhost:5173`（端口 5173）
- 后端（API）：`http://localhost:8000`（端口 8000）
  - 在 `.env` 中通过 `PORT=8000` 指定后端端口
- 代理：`/api` 由前端代理到 `http://localhost:8000`

约束：后续操作禁止 (MUST NOT) 修改或使用未声明的端口，除非通过变更控制流程获得授权。

## 启动开发环境

```bash
npm run dev
# 前端访问 http://localhost:5173/
# 后端日志显示 Server ready on port 8000
```

如遇到 `[vite] failed to connect to websocket` 或 `Invalid hook call`：

1. 清理浏览器缓存并在开发者工具的 Application 面板中 Unregister 所有 Service Worker；执行空缓存 + 硬刷新。
2. 本项目已在 `index.html` 中加入开发环境的前置脚本，会在应用引导前自动注销 Service Worker 并清理缓存。
3. 若仍异常，请停止并重启 `npm run dev`，或联系维护者。

## Dashboard 数据加载策略（重要）

- 事件展示（右侧“今日截止事件”）
  - 数据来源：前端本地 `EventStore`（`localStorage.events`）。
  - 显示规则：默认无论是否登录都会加载并显示今日到期事件（到期日期匹配本地时区的 `YYYY-MM-DD`）。
  - 可配置项：在“系统设置”中可以关闭“未登录时显示 Dashboard 的‘今日截止事件’卡片”。
  - 说明：即便未登录也可以在 Dashboard 看到今天到期的事件，便于快速查看与处理。

### 今日截止事件 - 分类筛选（新增）
* 位置：Dashboard 页右侧“今日截止事件”卡片的右上角（extra）。
* 控件：分类下拉框（Ant Design Select）。
* 可选项：`全部 / 工作 / 学习 / 生活 / 健康 / 社交 / 其他`。
* 行为：在计算“今日截止事件”列表后，按所选分类进一步过滤；选择“全部”时不过滤。
* 排序：保留原综合排序（重要性 + 紧急程度，降序）。
* 持久化：选择会保存到 `localStorage`，键名 `dashboardCategoryFilter`，页面刷新后仍生效。

- 任务统计（顶部四个统计卡片）
  - 数据来源：测试账号关联的任务（`getUserTasks(user.id)`）。
  - 显示规则：需要登录后才会计算统计数据（总任务、已完成、今日任务、紧急任务）。
  - 测试账号：
    - 管理员：`admin@test.com / 123456`
    - 普通用户：`user@test.com / 123456`

## 运行单元测试（Vitest）

项目内置 Vitest 测试环境（jsdom）。首次使用请安装依赖：

```bash
npm install
```

运行测试：

```bash
npm run test
# 或
npm run test:run
```

当前覆盖的用例示例：
- 未登录状态下，Dashboard 仍能显示 `EventStore` 中“今日截止事件”的列表。

### 测试环境兼容（jsdom polyfills）
* 为兼容某些浏览器 API，在 `src/test/setup.ts` 中加入下列 polyfill：
  - `window.getComputedStyle`：提供最小桩实现，避免第三方库在 jsdom 下报 `Not implemented`。
  - `Element.prototype.scrollIntoView`：替换为空函数，避免对话滚动相关测试报错。
* 注意：这些 polyfill 仅用于测试运行环境，不影响生产构建。


## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default tseslint.config({
  extends: [
    // Remove ...tseslint.configs.recommended and replace with this
    ...tseslint.configs.recommendedTypeChecked,
    // Alternatively, use this for stricter rules
    ...tseslint.configs.strictTypeChecked,
    // Optionally, add this for stylistic rules
    ...tseslint.configs.stylisticTypeChecked,
  ],
  languageOptions: {
    // other options...
    parserOptions: {
      project: ['./tsconfig.node.json', './tsconfig.app.json'],
      tsconfigRootDir: import.meta.dirname,
    },
  },
})
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default tseslint.config({
  extends: [
    // other configs...
    // Enable lint rules for React
    reactX.configs['recommended-typescript'],
    // Enable lint rules for React DOM
    reactDom.configs.recommended,
  ],
  languageOptions: {
    // other options...
    parserOptions: {
      project: ['./tsconfig.node.json', './tsconfig.app.json'],
      tsconfigRootDir: import.meta.dirname,
    },
  },
})
```
