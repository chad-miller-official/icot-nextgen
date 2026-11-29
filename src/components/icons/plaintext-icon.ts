import {customElement} from "lit/decorators.js";
import {Win32Icon} from "../icon.ts";
import {Notepad} from "../apps/notepad.ts";
import type {Win32App} from "../app.ts";
import {getLinkName} from "../../lib/fs.ts";

@customElement('plaintext-icon')
export class PlainTextIcon extends Win32Icon {
  icon = {
    small: '/img/icons/small/notepad-small.ico',
    large: '/img/icons/notepad.ico',
  }

  getAppInstance(): Win32App {
    const notepad = new Notepad()
    notepad.windowTitle = `Notepad - ${this.fileLinkNode ? getLinkName(this.fileLinkNode, false) : 'Untitled'}`
    notepad.fileLinkNode = this.fileLinkNode
    return notepad
  }
}