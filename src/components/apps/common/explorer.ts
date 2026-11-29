import {css, html, type TemplateResult} from "lit";
import {Win32App} from "../../app.ts";
import {type ToolbarMenu, type ToolbarMenuItem, ToolbarUiElement} from "../../ui/toolbar.ts";
import {styleMap} from "lit/directives/style-map.js";
import {property, query, state} from "lit/decorators.js";
import {PathStack} from "../../../lib/path-stack.ts";
import {EXTENDED_UI_STYLE} from "../../ui/styles.ts";
import {closeWindowEvent, launchEvent} from "../../../lib/events.ts";
import {WindowRestriction} from "../../window.ts";
import {playSound, SystemSound} from "../../../lib/os.ts";
import type {Interactable} from "@interactjs/types";
import interact from "interactjs";
import type {DragEvent} from "@interactjs/actions/drag/plugin";

export abstract class Explorer<T> extends Win32App {
  static styles = [
    ...Win32App.styles,
    EXTENDED_UI_STYLE,
    css`
      @layer sidebar, hidden;

      @layer hidden {
        .hidden {
          display: none;
        }
      }

      @layer sidebar {
        #sidebar {
          display: flex;
          flex-direction: column;
          min-width: 12ch;
        }
      }

      #closeButton {
        height: 18px;
        width: 18px;
      }

      #goButton {
        padding: 0 16px 0 8px;
      }

      #pathInput {
        flex-grow: 1;
      }

      .address {
        align-self: center;
        opacity: 0.5;
        padding: 0 4px;
      }

      .address-bar {
        align-items: center;
        background-color: #ffffff;
        border: 1px solid #7f9db9;
        display: flex;
        padding-left: 3px;
        width: 100%;

        & > input {
          border: none;
        }
      }

      .content {
        -webkit-font-smoothing: none;
        display: flex;
        flex-direction: column;
        font-family: "Pixelated MS Sans Serif", Arial;
        font-size: 11px;
        height: 100%;
        user-select: none;
      }

      .explorer {
        background-color: #ffffff;
        display: flex;
        height: 100%;
        overflow: hidden;
      }

      .explorer-divider {
        background-color: #eee9d5;
        cursor: col-resize;
        width: 5px;
      }

      .navigation {
        align-items: center;
        background-color: #eceadb;
        border-bottom: 1px groove #c7c5b2;
        display: flex;
        gap: 1px;
        margin: 1px 0;

        button {
          padding: 9px 7px;
        }
      }

      .sidebar-header {
        align-items: center;
        background: linear-gradient(to right, #f3f4f7, #eee9d5);
        display: flex;
        justify-content: space-between;
        padding: 3px 7px;
      }`
  ]

  protected static sidebarWidth = 160

  @property()
  path!: T

  @query('#pathInput')
  pathInput!: HTMLInputElement

  @query('#sidebar')
  sidebar!: HTMLDivElement

  @state()
  showStandardButtons = true

  @state()
  showAddressBar = true

  @state()
  showStatusBar = true

  @state()
  showSidebar = false

  protected pathStack = new PathStack<T>()
  private sidebarInteractable?: Interactable

  protected toolbarCloseItem = {
    text: 'Close',
    action: () => this.dispatchEvent(closeWindowEvent())
  }

  protected toolbarViewToolbarsItem = {
    text: 'Toolbars',
    items: [
      {
        text: 'Standard Buttons',
        selected: () => this.showStandardButtons,
        action: () => this.showStandardButtons = !this.showStandardButtons,
      },
      {
        text: 'Address Bar',
        selected: () => this.showAddressBar,
        action: () => this.showAddressBar = !this.showAddressBar,
      },
    ],
  }

  protected toolbarViewStatusBarItem = {
    text: 'Status Bar',
    selected: () => this.showStatusBar,
    action: () => this.showStatusBar = !this.showStatusBar,
  }

  protected toolbarViewGoToItems(additionalItems: (ToolbarMenuItem | ToolbarUiElement | ToolbarMenu)[]) {
    return {
      text: 'Go To',
      items: [
        {
          text: 'Back',
          disabled: () => !this.pathStack.canGoBack(),
          action: () => this.goBack(),
          shortcut: 'Alt+Left Arrow',
        },
        {
          text: 'Forward',
          disabled: () => !this.pathStack.canGoForward(),
          action: () => this.goForward(),
          shortcut: 'Alt+Right Arrow',
        },
        ...additionalItems,
      ]
    }
  }

  protected toolbarHelpMenu<T extends Win32App>(aboutName: string, aboutApp: () => T) {
    return {
      text: 'Help',
      items: [
        {
          text: `About ${aboutName}`,
          action: (event: Event) => {
            event.stopPropagation()
            this.closeToolbar()

            this.dispatchEvent(launchEvent(aboutApp, {
              size: {
                width: 419,
                height: 350,
              },
              disallowFlags: WindowRestriction.DisallowAll,
            }))
          },
        },
      ],
    }
  }

  protected abstract toolbarSpec: ToolbarMenu[]

  protected abstract navigate(to: string): void

  protected abstract getNavigationButtons(): TemplateResult

  protected abstract getAddressBar(): TemplateResult

  protected abstract getSidebarContent(): TemplateResult

  protected abstract getMainContent(): TemplateResult

  protected abstract getStatusBarFields(): TemplateResult

  connectedCallback() {
    super.connectedCallback()
    this.pathStack.push(this.path, true)
  }

  firstUpdated() {
    this.sidebarInteractable = interact('.explorer-divider')
      .styleCursor(false)
      .draggable({
        startAxis: 'x',
        lockAxis: 'x',
        listeners: {
          move: (event: DragEvent) => {
            const newWidth = this.sidebar.offsetWidth + event.dx
            this.sidebar.style.width = `${newWidth}px`
            Explorer.sidebarWidth = newWidth
          }
        }
      })
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    this.sidebarInteractable?.unset()
  }

  getPositionTrackingName() {
    return 'explorer'
  }

  protected goBack() {
    if (this.pathStack.canGoBack()) {
      playSound(SystemSound.Click).then(() => this.path = this.pathStack.goBack())
    }
  }

  protected goForward() {
    if (this.pathStack.canGoForward()) {
      playSound(SystemSound.Click).then(() => this.path = this.pathStack.goForward())
    }
  }

  private handlePathInputSubmit(event: SubmitEvent) {
    event.preventDefault()
    this.navigate(this.pathInput.value)
  }

  render() {
    const sidebarStyle: any = {}

    if (this.showSidebar) {
      sidebarStyle.width = `${Explorer.sidebarWidth}px`
    }

    return html`
      <div class="app" @click="${this.handleClick}">
        <win32-toolbar id="toolbar" .toolbarSpec="${this.toolbarSpec}" logo="/img/logo.png"></win32-toolbar>
        <div class="content">
          <div class="navigation ${this.showStandardButtons ? '' : 'hidden'}">
            <button type="button" class="tool-button" ?disabled="${!this.pathStack.canGoBack()}"
                    @click="${this.goBack}">
              <img src="/img/explorer/back.png"/>
              <span>Back</span>
            </button>
            <button type="button" class="tool-button" ?disabled="${!this.pathStack.canGoForward()}"
                    @click="${this.goForward}">
              <img src="/img/explorer/forward.png"/>
            </button>
            ${this.getNavigationButtons()}
          </div>
          <form class="navigation ${this.showAddressBar ? '' : 'hidden'}"
                @submit="${this.handlePathInputSubmit}">
            <span class="address">Address</span>
            <div class="address-bar">
              ${this.getAddressBar()}
            </div>
            <button type="submit" id="goButton" class="tool-button">
              <img src="/img/explorer/go.png"/>
              <span>Go</span>
            </button>
          </form>
          <div class="explorer">
            <div id="sidebar" class="${this.showSidebar ? '' : 'hidden'}" style="${styleMap(sidebarStyle)}">
              <div class="sidebar-header">
                Favorites
                <button type="button" id="closeButton" class="tool-button"
                        @click="${() => this.showSidebar = false}">
                  <img src="/img/explorer/x.png"/>
                </button>
              </div>
              ${this.getSidebarContent()}
            </div>
            <div class="explorer-divider ${this.showSidebar ? '' : 'hidden'}"></div>
            ${this.getMainContent()}
          </div>
        </div>
        <div class="status-bar ${this.showStatusBar ? '' : 'hidden'}">
          ${this.getStatusBarFields()}
        </div>
      </div>`
  }
}