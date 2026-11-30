import {css, LitElement, unsafeCSS} from "lit"
import xpStyle from 'xp.css/dist/XP.css?inline'
import {query, queryAll, queryAssignedElements} from "lit/decorators.js";
import {Win32Toolbar} from "./ui/toolbar.ts";
import {closeWindowEvent} from "../lib/events.ts";
import type {Dimensions} from "./window.ts";
import type {AbstractConstructor, Constructor} from "../lib/lang.ts";
import type {Win32Icon} from "./icon.ts";
import type {Win32DialogType} from "./apps/dialog/dialog.ts";

export type Win32AppConstructor = AbstractConstructor<Win32App>

export const APP_DEFAULT_MINIMUM_HEIGHT = 128
export const APP_DEFAULT_MINIMUM_WIDTH = 128

export abstract class Win32App extends LitElement {
  static styles = [
    unsafeCSS(xpStyle),
    css`
      #toolbar {
        z-index: 10000;
      }

      .app {
        display: flex;
        flex-direction: column;
        height: 100%;
      }

      .content {
        flex: 1;
        min-height: 0;
      }

      .status-bar {
        margin: 0;
      }

      .status-bar-field {
        user-select: none;

        &.spacer {
          width: 40%;
        }
      }`
  ]

  @query('#toolbar')
  toolbar?: Win32Toolbar

  @queryAll('.win32-icon')
  shadowDomIcons?: Win32Icon[]

  @queryAssignedElements({selector: '.win32-icon', flatten: true})
  lightDomIcons?: Win32Icon[]

  abstract windowTitle: string
  abstract windowIcon: string | null

  private appId: string = crypto.randomUUID()

  getAppId(): string {
    return this.appId
  }

  getContainedIcons(): Win32Icon[] {
    return [...(this.shadowDomIcons || []), ...(this.lightDomIcons || [])]
  }

  getMinimumDimensions(): Partial<Dimensions> {
    return {width: APP_DEFAULT_MINIMUM_WIDTH, height: APP_DEFAULT_MINIMUM_HEIGHT}
  }

  getPositionTrackingName(): string | null {
    return this.constructor.name
  }

  closeToolbar(): void {
    this.toolbar?.closeAll()
  }

  spawnDialog<T>(DialogApp: Constructor<Win32DialogType<T>>): Win32DialogType<T> {
    const dialog = new DialogApp()
    dialog.delegatingAppId = this.getAppId()
    return dialog
  }

  protected handleClick(event: Event): void {
    this.focus()

    if (event.target !== this.toolbar) {
      this.closeToolbar()
      this.getContainedIcons().filter(i => i !== event.target).forEach(i => i.deselect())
    }
  }

  close(..._: any[]): void {
    this.dispatchEvent(closeWindowEvent())
  }
}