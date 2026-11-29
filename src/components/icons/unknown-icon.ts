import {customElement} from "lit/decorators.js";
import {Win32Icon} from "../icon.ts";
import type {Win32App} from "../app.ts";
import {Win32Alert} from "../apps/dialog/alert.ts";
import {getLinkName} from "../../lib/fs.ts";
import {WindowRestriction} from "../window.ts";
import type {Launch} from "../../lib/events.ts";

@customElement('unknown-icon')
export class UnknownIcon extends Win32Icon {
  getAppInstance(): Win32App {
    const alert = new Win32Alert()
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