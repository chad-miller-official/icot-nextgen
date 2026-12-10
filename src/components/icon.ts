import {property, state} from "lit/decorators.js";
import {styleMap} from "lit/directives/style-map.js";
import {css, type CSSResultGroup, html, LitElement, type TemplateResult} from "lit";
import {type Launch, launchEvent} from "../lib/events.ts";
import type {Win32App} from "./app.ts";
import type {LinkNode} from "../lib/fs.ts";
import {classMap} from "lit/directives/class-map.js";

export type IconGraphic = {
  small: string,
  large: string,
  thumbnail?: string,
}

export enum IconViewMode {
  Icons = 'icons',
  Details = 'details',
  Thumbnails = 'thumbnails',
}

export abstract class Win32Icon extends LitElement {
  static styles: CSSResultGroup = css`
    .filter {
      display: none;
      filter: brightness(0) saturate(100%) invert(34%) sepia(21%) saturate(3619%) hue-rotate(191deg) brightness(100%) contrast(85%) opacity(40%);
    }

    .icon {
      -webkit-font-smoothing: none;
      align-items: center;
      display: flex;
      font-family: "Pixelated MS Sans Serif", Arial;
      font-size: 11px;
      touch-action: manipulation;
      user-select: none;
    }

    .icon-name {
      border: 1px solid rgba(0, 0, 0, 0);
      line-height: 1.3;
      margin: 1px;
      max-width: 100%;
      overflow: hidden;
      padding: 1px;
      text-align: center;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .expanded {
      overflow: unset;
      position: relative;
      text-overflow: unset;
      white-space: unset;
      word-wrap: anywhere;
    }

    .icon-wrapper {
      display: grid;
      margin: 0 auto;
      width: fit-content;

      * {
        grid-area: 1 / 1;
      }
    }

    .selected {
      .filter {
        display: block;
      }

      .icon-name {
        background-color: #316ac5;
        border: 1px dotted #ffff7f;
        color: #ffffff;
      }
    }

    .shadowed {
      text-shadow: 2px 2px 2px rgba(0, 0, 0, 75%);
    }

    .view-details {
      flex-direction: row;

      .icon-wrapper {
        margin: 0;
      }
    }

    .view-icons {
      flex-direction: column;
      gap: 6px;

      &.selected {
        height: calc(58px + 1rem);
      }

      .icon-name {
        max-width: 80px;
      }
    }

    .view-thumbnails {
      flex-direction: column;
      max-width: 100%;

      &.selected {
        height: calc(102px + 1rem);

        .icon-wrapper {
          border: 1px solid #316ac5;
        }
      }

      .icon-wrapper {
        border: 1px solid #EBEBEE;
        flex-shrink: 0;
        height: 96px;
        width: 96px;

        & > img {
          margin: auto;
          max-height: 96px;
          max-width: 96px;
        }
      }
    }`

  @property({type: String})
  color = '#000000'

  @property({type: String})
  cwdSpecPath?: string

  @property({type: Object})
  fileLinkNode?: LinkNode

  @property({type: Object})
  icon: IconGraphic = {
    small: '/img/icons/small/unknown-small.ico',
    large: '/img/icons/unknown.ico',
  }

  @property({type: Boolean})
  shadow = false

  @property({type: String})
  viewMode = IconViewMode.Icons

  @state()
  selected = false

  abstract getAppInstance(): Promise<Win32App>

  getLaunchOptions(): Omit<Launch, 'init'> {
    return {}
  }

  private select(event: PointerEvent): void {
    this.selected = true
    this.onclick?.(event)
  }

  deselect(): void {
    this.selected = false
  }

  launch(event?: MouseEvent): void {
    if (event && this.ondblclick) {
      this.ondblclick(event)
    } else {
      this.dispatchEvent(launchEvent(this.getAppInstance.bind(this), this.getLaunchOptions()))
    }
  }

  render() {
    const textStyle: any = {};

    if (!this.selected) {
      textStyle.color = this.color
    }

    let iconElement: TemplateResult

    switch (this.viewMode) {
      case IconViewMode.Details:
        iconElement = html`
          <div class="icon-wrapper">
            <img src="${this.icon.small}" width="16" height="16"/>
            <img src="${this.icon.small}" class="filter" width="16" height="16"/>
          </div>`

        break
      case IconViewMode.Thumbnails:
        iconElement = html`
          <div class="icon-wrapper">
            <img src="${this.icon.thumbnail || this.icon.large}"/>
          </div>`

        break
      default:
        iconElement = html`
          <div class="icon-wrapper">
            <img src="${this.icon.large}" width="48" height="48"/>
            <img src="${this.icon.large}" class="filter" width="48" height="48"/>
          </div>`
        break
    }

    if (this.viewMode === IconViewMode.Details) {

    } else if (this.viewMode === IconViewMode.Icons) {

    } else {

    }

    const iconClasses = {
      'icon-name': true,
      shadowed: this.shadow,
      expanded: this.selected && (this.viewMode === IconViewMode.Icons || this.viewMode === IconViewMode.Thumbnails),
    }

    return html`
      <div class="icon view-${this.viewMode} ${this.selected ? 'selected' : ''}"
           @click="${this.select}" @dblclick="${this.launch}">
        ${iconElement}
        <span class="${classMap(iconClasses)}" style="${styleMap(textStyle)}">
          <slot></slot>
        </span>
      </div>`
  }
}