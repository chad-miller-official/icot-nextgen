import {customElement} from "lit/decorators.js";
import {Win32Icon} from "../icon.ts";
import {FileExplorer} from "../apps/file-explorer.ts";
import type {Win32App} from "../app.ts";

@customElement('file-explorer-icon')
export class FileExplorerIcon extends Win32Icon {
  icon = {
    small: '/img/icons/small/file-explorer-small.ico',
    large: '/img/icons/file-explorer.ico',
  }

  getLaunchOptions() {
    return {
      size: {
        width: 600,
        height: 400,
      },
    }
  }

  getAppInstance(): Win32App {
    const fileExplorer = new FileExplorer()

    if (this.fileLinkNode) {
      fileExplorer.path = this.fileLinkNode.physicalPath
    }

    return fileExplorer
  }
}
