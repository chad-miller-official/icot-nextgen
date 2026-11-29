import {activeWindowChangeEvent} from "../../../lib/events.ts";
import {type Win32AppConstructor} from "../../app.ts";

export type Win32DialogType<T> = { delegatingAppId: string } & T

export function Win32Dialog<T extends Win32AppConstructor>(Base: T) {
  abstract class DialogMixin extends Base {
    delegatingAppId!: string

    close(): void {
      this.dispatchEvent(activeWindowChangeEvent(this.delegatingAppId))
      super.close()
    }
  }

  return DialogMixin
}