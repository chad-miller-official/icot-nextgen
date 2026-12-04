import {customElement} from "lit/decorators.js";
import {Win32Icon} from "../icon.ts";

@customElement('gallery-icon')
export class GalleryIcon extends Win32Icon {
  icon = {
    small: '/img/icons/small/gallery-small.ico',
    large: '/img/icons/gallery.ico',
  }

  getLaunchOptions() {
    return {
      size: {
        height: 600,
        width: 800,
      },
    }
  }

  async getAppInstance() {
    const module = await import('../apps/image-gallery.ts')
    const imageGallery = new module.ImageGallery()
    imageGallery.fileLinkNode = this.fileLinkNode
    imageGallery.fsSpecPath = this.cwdSpecPath!
    return imageGallery
  }
}