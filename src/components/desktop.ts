import {customElement, queryAssignedElements} from "lit/decorators.js";
import {css, html, LitElement} from "lit";
import {Win32Icon} from "./icon.ts";
import {
  ACTIVE_WINDOW_CHANGE_EVENT,
  CLOSE_WINDOW_EVENT,
  FILE_PICKED_EVENT,
  type FilePicked,
  type Launch,
  LAUNCH_EVENT
} from "../lib/events.ts";
import {Win32Window, WindowRestriction} from "./window.ts";
import {Win32App} from "./app.ts";
import type {FilePickedHandler} from "./apps/dialog/file-picker.ts";

@customElement('win32-desktop')
export class Win32Desktop extends LitElement {
  static styles = css`
    .desktop {
      align-items: flex-start;
      background-image: url("/img/bliss.jpg");
      background-position: center;
      background-size: cover;
      box-sizing: border-box;
      display: flex;
      height: 100dvh;
      padding: 16px 8px;
      width: 100dvw;
    }

    slot[name=icons] {
      display: grid;
      grid-auto-columns: 80px;
      grid-auto-flow: column;
      grid-template-rows: repeat(auto-fill, 84px);
      max-height: 100%;
      row-gap: 14px;
    }`

  @queryAssignedElements({slot: 'icons'})
  icons!: Win32Icon[]

  @queryAssignedElements({slot: 'windows'})
  windows!: Win32Window[]

  private appInstanceCount = new Map<string, number>()

  firstUpdated() {
    this.addEventListener(ACTIVE_WINDOW_CHANGE_EVENT, this.handleActiveWindowChange)
    this.addEventListener(CLOSE_WINDOW_EVENT, this.handleCloseWindow)
    this.addEventListener(FILE_PICKED_EVENT, this.handleFilePicked)
    this.addEventListener(LAUNCH_EVENT, this.handleLaunch)
  }

  private getWindowByAppId(appId: string): Win32Window | undefined {
    return this.windows.find(w => w.getApp().getAppId() === appId)
  }

  private handleActiveWindowChange(event: Event): void {
    const targetAppId = (event as CustomEvent).detail?.targetAppId
    let targetWindow: Win32Window | undefined

    if (targetAppId) {
      targetWindow = this.getWindowByAppId(targetAppId)
    } else {
      const target = event.target as Element
      targetWindow = (target.classList.contains('win32-app') ? target.parentElement : target) as Win32Window
    }

    if (!targetWindow) {
      return
    }

    targetWindow.active = true
    targetWindow.style.zIndex = Win32Window.instanceCount.toString()

    this.windows
      .filter(w => w !== targetWindow)
      .toSorted((a, b) => parseInt(a.style.zIndex) - parseInt(b.style.zIndex))
      .forEach((w, index) => {
        w.active = false
        w.style.zIndex = index.toString()
      })
  }

  private handleCloseWindow(event: Event): void {
    let appName: string

    if (event.target instanceof Win32Window) {
      appName = (event.target as Win32Window).getApp().constructor.name
    } else if (event.target instanceof Win32App) {
      appName = (event.target as Win32App).constructor.name
    } else {
      return
    }

    const instanceCount = this.appInstanceCount.get(appName)!
    this.appInstanceCount.set(appName, instanceCount - 1)
  }

  private handleLaunch(event: Event): void {
    const launchData = (event as CustomEvent<Launch>).detail

    launchData.init().then(app => {
      app.classList.add('win32-app')

      const trackingName = app.getTrackingName()
      let instanceCount = 0

      if (trackingName) {
        instanceCount = this.appInstanceCount.get(trackingName) || 0
        this.appInstanceCount.set(trackingName, instanceCount + 1)
      }

      const win32Window = new Win32Window()
      win32Window.slot = 'windows'
      win32Window.classList.add('win32-window')
      win32Window.title = app.windowTitle
      win32Window.disallowFlags = launchData.disallowFlags || WindowRestriction.AllowAll

      if (app.windowIcon) {
        win32Window.thumbnail = app.windowIcon
      }

      const appLastPosition = trackingName ? Win32Window.lastAppPositions.get(trackingName) : null
      const lastSize = appLastPosition?.size
      const eventSize = launchData.size
      const minSize = app.getMinimumDimensions()

      win32Window.size = {
        width: lastSize?.width || eventSize?.width || minSize.width,
        height: lastSize?.height || eventSize?.height || minSize.height,
      }

      win32Window.minSize = minSize
      const location = launchData.location

      if (location !== 'center') {
        win32Window.location = {
          x: (appLastPosition?.location.x || location?.x || 0) + (instanceCount > 0 ? 16 : 0),
          y: (appLastPosition?.location.y || location?.y || 0) + (instanceCount > 0 ? 16 : 0),
        }
      }

      win32Window.append(app)
      this.append(win32Window)
    })
  }

  private handleFilePicked(event: Event): void {
    const detail = (event as CustomEvent<FilePicked>).detail
    const app = this.getWindowByAppId(detail.targetAppId)?.getApp() as unknown as FilePickedHandler
    app.handleFilePicked(detail.fileLinkNode)
  }

  private handleClick(event: Event): void {
    this.icons?.filter(i => i !== event.target).forEach(i => i.deselect())

    this.windows?.forEach(w => {
      if (!w.contains(event.target as Node)) {
        w.setInactive()
        const app = w.getApp()

        if (event.target instanceof Win32Icon) {
          app.getContainedIcons()
            .filter(i => i !== event.target)
            .forEach(i => i.deselect())
        }

        if (event.target !== app) {
          app.closeToolbar()
        }
      }
    })
  }

  render() {
    return html`
      <div class="desktop" @click="${this.handleClick}">
        <slot name="icons"></slot>
        <slot name="windows"></slot>
      </div>`
  }
}