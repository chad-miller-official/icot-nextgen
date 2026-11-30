import {customElement, property} from "lit/decorators.js";
import {Win32Icon} from "../icon.ts";
import type {Win32App} from "../app.ts";
import {ImageGallery} from "../apps/image-gallery.ts";

@customElement('gallery-icon')
export class GalleryIcon extends Win32Icon {
  icon = {
    small: '/img/icons/small/gallery-small.ico',
    large: '/img/icons/gallery.ico',
  }

  @property({type: String})
  fsSpecPath!: string

  getLaunchOptions() {
    return {
      size: {
        height: 600,
        width: 800,
      },
    }
  }

  getAppInstance(): Win32App {
    const imageGallery = new ImageGallery()
    imageGallery.fileLinkNode = this.fileLinkNode
    imageGallery.fsSpecPath = this.fsSpecPath
    return imageGallery
  }
}