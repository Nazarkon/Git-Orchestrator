// jsdom lacks the layout APIs React Flow touches on mount.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

export function stubLayoutApis() {
  globalThis.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver
}
