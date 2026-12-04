import {customElement} from "lit/decorators.js";
import {Win32Icon} from "../icon.ts";
import {getLinkName} from "../../lib/fs.ts";

@customElement('plaintext-icon')
export class PlainTextIcon extends Win32Icon {
  icon = {
    small: '/img/icons/small/notepad-small.ico',
    large: '/img/icons/notepad.ico',
  }

  async getAppInstance() {
    const module = await import('../apps/notepad.ts')
    const notepad = new module.Notepad()
    notepad.windowTitle = `Notepad - ${this.fileLinkNode ? getLinkName(this.fileLinkNode, false) : 'Untitled'}`
    notepad.fileLinkNode = this.fileLinkNode
    return notepad
  }
}