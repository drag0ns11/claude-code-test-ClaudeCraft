// Vitest (node 环境) 下为 createAtlas 提供最小 canvas/document 桩。
// 仅用于测试：2d 上下文全部方法为 no-op，属性可写。
function fakeContext() {
  return new Proxy({}, {
    get(target, prop) {
      if (!(prop in target)) target[prop] = () => {};
      return target[prop];
    },
    set(target, prop, value) {
      target[prop] = value;
      return true;
    },
  });
}

if (typeof globalThis.document === 'undefined') {
  globalThis.document = {
    createElement(tag) {
      if (tag === 'canvas') {
        return { width: 0, height: 0, getContext: () => fakeContext() };
      }
      return {};
    },
  };
}
