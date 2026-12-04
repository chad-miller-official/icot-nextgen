import {customElement} from "lit/decorators.js";
import {Win32Icon} from "../icon.ts";
import {getLinkName} from "../../lib/fs.ts";
import {WindowRestriction} from "../window.ts";
import type {Launch} from "../../lib/events.ts";

@customElement('unknown-icon')
export class UnknownIcon extends Win32Icon {
  async getAppInstance() {
    const module = await import('../apps/dialog/alert.ts')
    const alert = new module.Win32Alert()
    alert.windowTitle = 'Windows'
    alert.message = `Windows cannot open this file: '${getLinkName(this.fileLinkNode!)}'`
    alert.alertGraphic = '/img/search-file.ico'
    return alert
  }

  getLaunchOptions(): Omit<Launch, 'init'> {
    return {
      size: {width: Math.min((33 + getLinkName(this.fileLinkNode!).length) * 7, 500)},
      location: 'center',
      disallowFlags: WindowRestriction.DisallowAll,
    }
  }
}