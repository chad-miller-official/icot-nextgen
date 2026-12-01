export class PathStack<T> {
  protected stack: T[] = []
  private idx: number = 0

  constructor(pathStack?: PathStack<T>) {
    if (pathStack) {
      this.stack = structuredClone(pathStack.stack)
      this.idx = pathStack.idx
    }
  }

  push(item: T, noInc = false): void {
    if (!noInc) {
      this.idx++
    }

    this.stack.push(item)
  }

  canGoBack(): boolean {
    return this.idx > 0
  }

  canGoForward(): boolean {
    return this.idx < this.stack.length - 1
  }

  goBack(): T {
    this.idx--
    return this.stack[this.idx]
  }

  goForward(): T {
    this.idx++
    return this.stack[this.idx]
  }
}