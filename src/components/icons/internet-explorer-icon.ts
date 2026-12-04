import {Win32Icon} from "../icon.ts";
import {customElement} from "lit/decorators.js";

@customElement('internet-explorer-icon')
export class InternetExplorerIcon extends Win32Icon {
  icon = {
    small: '/img/icons/small/html-file-small.ico',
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

  async getAppInstance() {
    const module = await import('../apps/internet-explorer.ts')
    const internetExplorer = new module.InternetExplorer()

    if (this.fileLinkNode) {
      internetExplorer.path = this.fileLinkNode
    }

    return internetExplorer
  }
}