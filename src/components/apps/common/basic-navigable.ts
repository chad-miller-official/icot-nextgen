import type {Win32AppConstructor} from "../../app.ts";
import {playSound, SystemSound} from "../../../lib/os.ts";
import type {PathStack} from "../../../lib/path-stack.ts";

export function BasicNavigable<T extends Win32AppConstructor>(Base: T) {
  abstract class BasicNavigableMixin extends Base {
    protected abstract path: any
    protected abstract pathInput: HTMLInputElement
    protected abstract pathStack: PathStack<any>

    protected goBack(): void {
      if (this.pathStack.canGoBack()) {
        playSound(SystemSound.Click).then(() => this.path = this.pathStack.goBack())
      }
    }

    protected navigate(newPath: string): void {
      if (this.path.replace(/\\?$/, '') !== newPath.replace(/\\?$/, '')) {
        playSound(SystemSound.Click).then(() => {
          this.path = newPath
          this.pathStack.truncate()
          this.pathStack.push(newPath)
        })
      }
    }

    protected handleNavigate(event: SubmitEvent) {
      event.preventDefault()
      this.navigate(this.pathInput.value)
    }
  }

  return BasicNavigableMixin
}