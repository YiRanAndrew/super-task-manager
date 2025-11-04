// 测试环境全局初始化
// - 引入 jest-dom 以获得更丰富的断言
// - 提供必要的浏览器 API polyfill（如 ResizeObserver / matchMedia）

import '@testing-library/jest-dom'

// ResizeObserver polyfill（Ant Design 部分组件会依赖）
class RO {
  observe() {}
  unobserve() {}
  disconnect() {}
}
// @ts-ignore
global.ResizeObserver = global.ResizeObserver || RO

// matchMedia polyfill（有些响应式逻辑会依赖）
// @ts-ignore
if (!global.window.matchMedia) {
  // @ts-ignore
  global.window.matchMedia = () => ({
    matches: false,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
    onchange: null,
    media: '(prefers-color-scheme: no-preference)'
  })
}

// 防御性：确保 localStorage 可用（jsdom 提供，但这里加一层兜底）
// @ts-ignore
if (!global.localStorage) {
  const store = new Map<string, string>()
  // @ts-ignore
  global.localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, String(v)) },
    removeItem: (k: string) => { store.delete(k) },
    clear: () => { store.clear() },
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    length: 0,
  } as any
}

// jsdom 未实现的 API：scrollIntoView
// 某些页面（如 AIChat）会在渲染或新增消息后调用该方法以滚动到底部
// 这里提供一个无副作用的 mock，避免 TypeError
// @ts-ignore
if (!global.Element.prototype.scrollIntoView) {
  // eslint-disable-next-line @typescript-eslint/no-empty-function
  // @ts-ignore
  Object.defineProperty(global.Element.prototype, 'scrollIntoView', {
    value: () => {},
    writable: true,
    configurable: true,
  })
}

// jsdom 对 window.getComputedStyle 的实现在部分场景会抛出 "Not implemented"
// 例如 rc-util 的 useScrollLocker / getScrollBarSize 会读取 body 的样式
// 这里提供一个最小化的 stub，满足库的基本读取需求
// 注意：这仅用于测试环境，不影响生产代码
Object.defineProperty(global.window, 'getComputedStyle', {
  // @ts-ignore
  value: (elt: Element) => ({
    overflow: 'auto',
    paddingRight: '0px',
    getPropertyValue: (_prop: string) => {
      if (_prop === 'overflow') return 'auto'
      if (_prop === 'padding-right') return '0px'
      return ''
    },
  } as any),
  writable: true,
  configurable: true,
})