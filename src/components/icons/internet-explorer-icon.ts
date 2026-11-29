import {Win32Icon} from "../icon.ts";
import {customElement} from "lit/decorators.js";
import {InternetExplorer} from "../apps/internet-explorer.ts";
import type {Win32App} from "../app.ts";

@customElement('internet-explorer-icon')
export class InternetExplorerIcon extends Win32Icon {
  icon = {
    small: '/img/icons/small/internet-explorer.ico', // TODO change to actual small icon
    large: '/img/icons/html-file.ico',
  }

  getLaunchOptions() {
    return {
      size: {
        width: 600,
        height: 400,
      }
    }
  }

  getAppInstance(): Win32App {
    const internetExplorer = new InternetExplorer()

    if (this.fileLinkNode) {
      internetExplorer.path = this.fileLinkNode
    }

    return internetExplorer
  }
}