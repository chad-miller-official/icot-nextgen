import {css, html, LitElement, nothing, type TemplateResult, unsafeCSS} from "lit";
import {customElement, property, query, queryAll} from "lit/decorators.js";

import xpStyle from 'xp.css/dist/XP.css?inline'
import {classMap} from "lit/directives/class-map.js";
import {styleMap} from "lit/directives/style-map.js";

export enum ToolbarUiElement {
  DIVIDER,
}

export enum ToolbarSelectionStyle {
  CHECK = 'check',
  RADIO = 'radio',
}

export type ToolbarMenuItem = {
  text: string,
  shortcut?: string,
  selected?: boolean | (() => boolean),
  disabled?: boolean | (() => boolean),
  action?: (event: Event) => void,
  bold?: boolean | (() => boolean),
  icon?: string,
}

export type ToolbarMenu = {
  text: string,
  items: ToolbarItem[] | (() => ToolbarItem[]),
  icon?: string,
  selectedStyle?: ToolbarSelectionStyle,
}

type ToolbarItem = ToolbarMenuItem | ToolbarUiElement | ToolbarMenu

@customElement('win32-toolbar')
export class Win32Toolbar extends LitElement {
  static styles = [
    unsafeCSS(xpStyle),
    css`
      hr {
        color: #808080;
        margin: 0 4px;
      }

      menu {
        display: flex;
        font-family: "Pixelated MS Sans Serif", ui-sans-serif;
        margin: 0;
        padding: 1px 2px;
        user-select: none;
      }

      .bold {
        font-weight: bold;
      }

      .logo-container {
        align-items: center;
        background-color: #ffffff;
        border-left: 1px groove #c7c5b2;
        display: flex;
        height: 100%;
        padding: 0 10px;
        user-select: none;
      }

      .toolbar-container {
        align-items: center;
        background-color: #ece9d8;
        border-bottom: 1px groove #c7c5b2;
        display: flex;
        height: 100%;
        justify-content: space-between;
      }

      .toolbar-menu {
        list-style-type: none;
        padding: 4px 9px;

        &:hover {
          background-color: #316ac5;
          color: #ffffff;
        }

        &.active {
          background-color: #316ac5;
          color: #ffffff;

          & > .toolbar-menu-items {
            display: block;
          }
        }
      }

      .toolbar-menu-item {
        display: flex;
        justify-content: space-between;
        list-style-type: none;
        margin: 1px;
        padding: 4px calc(7px + 1ch);

        &:hover {
          background-color: #316AC5;
          color: #ffffff;
        }

        &.disabled {
          color: #808080;
        }

        &.selected {
          padding-left: 1ch;

          &::before {
            content: url('/img/check.png');
          }

          &.radio::before {
            content: "\\25CF";
          }
        }

        &.toolbar-menu {
          padding-right: 1ch;

          &::after {
            align-items: center;
            content: "\\25B6";
            display: flex;
            font-size: 6pt;
            margin-left: 4px;
          }

          &:hover > .toolbar-menu-items {
            display: block;
            left: calc(100% + 5px);
            margin-top: -4px;
          }
        }

        & > span {
          display: flex;
          gap: 4ch;
          justify-content: space-between;
          margin: 0 1ch;
          width: 100%;

          &[data-command]::after {
            content: attr(data-command);
          }

          &[data-icon]::before {
            content: var(--icon);
          }
        }
      }

      .toolbar-menu-items {
        background-color: #ffffff;
        border: 1px solid #808080;
        color: #000000;
        display: none;
        filter: drop-shadow(3px 2px 2px #00000070);
        margin-left: -9px;
        margin-top: 4px;
        padding: 0;
        position: absolute;
        width: max-content;
      }

      .with-icon {
        padding: 2px;

        & > span {
          align-items: center;
          gap: 1ch;
          justify-content: start;
          margin: 0 2px;
        }
      }`
  ]

  @query('#menuBar')
  menuBar!: HTMLMenuElement

  @property({type: String})
  logo?: string

  @property({attribute: false})
  toolbarSpec!: ToolbarMenu[]

  @queryAll('li.toolbar-menu')
  toolbarItems: NodeListOf<HTMLLIElement> | undefined

  closeAll(): void {
    if (this.toolbarItems) {
      this.toolbarItems.forEach(item => item.classList.remove('active'))
    }
  }

  private buildMenu(menu: ToolbarMenu, additionalClasses?: string): TemplateResult {
    let items = menu.items

    if (typeof items === 'function') {
      items = items()
    }

    const menuIconStyle: any = {}

    if (menu.icon) {
      menuIconStyle['--icon'] = `url(${menu.icon})`
    }

    return html`
      <li class="toolbar-menu ${menu.icon ? 'with-icon' : ''} ${additionalClasses}"
          @click="${this.handleItemClick}"
          @mouseenter="${this.handleMouseEnter}">
        <span style="${styleMap(menuIconStyle)}"
              data-icon="${menu.icon || nothing}">${menu.text}</span>
        <ul class="toolbar-menu-items">
          ${items.map(item => {
            if (item === ToolbarUiElement.DIVIDER) {
              return html`
                <hr/>`
            } else if ('items' in item) {
              return this.buildMenu(item, 'toolbar-menu-item')
            } else {
              let selected = item.selected

              if (typeof selected === 'function') {
                selected = selected()
              }

              let disabled = item.disabled

              if (typeof disabled === 'function') {
                disabled = disabled()
              }

              let bold = item.bold

              if (typeof bold === 'function') {
                bold = bold()
              }

              let onClick = null

              if (disabled) {
                onClick = () => {
                }
              } else if (item.action) {
                onClick = (event: Event) => this.handleToolbarMenuItemClick(event, item.action!)
              }

              const toolbarMenuItemClasses = {
                'toolbar-menu-item': true,
                disabled: Boolean(disabled),
                selected: Boolean(selected),
                [(menu.selectedStyle || ToolbarSelectionStyle.CHECK).toString()]: true,
                'with-icon': Boolean(item.icon)
              }

              const itemIconStyle: any = {}

              if (item.icon) {
                itemIconStyle['--icon'] = `url(${item.icon})`
              }

              return html`
                <li class="${classMap(toolbarMenuItemClasses)}" @click="${onClick}">
                  <span data-command="${item.shortcut || nothing}"
                        data-icon="${item.icon || nothing}"
                        style="${styleMap(itemIconStyle)}" class="${bold ? 'bold' : ''}">
                    ${item.text}
                  </span>
                </li>`
            }
          })}
        </ul>
      </li>`
  }

  private handleItemClick(event: Event): void {
    let targetLi = event.target as HTMLElement

    if (targetLi.tagName.toLowerCase() === 'span') {
      targetLi = targetLi.parentElement!
    }

    if (targetLi.classList.contains('disabled')) {
      return
    }

    const selectedLi = Array.from(this.toolbarItems!)
      .filter(item => item.classList.contains('active'))
      .pop()

    if (selectedLi) {
      if (selectedLi === targetLi) {
        targetLi.classList.remove('active')
        return
      } else {
        selectedLi.classList.remove('active')
      }
    }

    targetLi.classList.add('active')
  }

  private handleMouseEnter(event: Event): void {
    const targetLi = event.target as HTMLLIElement

    const selectedLi = Array.from(this.toolbarItems!)
      .filter(item => item.classList.contains('active'))
      .pop()

    if (selectedLi && !selectedLi.contains(targetLi)) {
      selectedLi.classList.remove('active')
      targetLi.classList.add('active')
    }
  }

  private handleToolbarMenuItemClick(event: Event, func: (event: Event) => void): void {
    func(event)
    this.closeAll()
    this.requestUpdate()
  }

  private handleClick(event: Event) {
    if (event.target !== this.menuBar && !this.menuBar.contains(event.target as Element)) {
      this.closeAll()
    }
  }

  render() {
    return html`
      <div class="toolbar-container" @click="${this.handleClick}">
        <menu id="menuBar">
          ${this.toolbarSpec.map(item => this.buildMenu(item))}
        </menu>
        ${this.logo ? html`
          <div class="logo-container">
            <img src="${this.logo}"/>
          </div>` : nothing}
      </div>`
  }
}
