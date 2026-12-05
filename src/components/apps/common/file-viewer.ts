import {type FolderNode, getParentFolderName, loadFolderNode} from "../../../lib/fs.ts";
import {Task} from "@lit/task";
import {alertDialog} from "../../../lib/os.ts";
import type {Win32AppConstructor} from "../../app.ts";

export const DEFAULT_WINDOW_ICON = '/img/icons/small/file-explorer-small.ico'

export function FileViewer<T extends Win32AppConstructor>(Base: T) {
  abstract class FileViewerMixin extends Base {
    protected folderNode?: FolderNode
    protected abstract path: string // This should be a path to an FS spec file

    protected iconLoaderTask = new Task(this, {
      task: async ([src]) => this.onLoadIcons(src),
      args: () => [this.path]
    })

    protected abstract navigate(to: string): void

    protected async onLoadIcons(path: string): Promise<FolderNode> {
      try {
        this.folderNode = await loadFolderNode(path)
      } catch (ex: any) {
        const errorMessage = ex instanceof Error
          ? `Windows cannot load '${path}': ${ex.message}`
          : `Windows cannot find '${path}'. Check the spelling and try again.`

        alertDialog(this, 'Address Bar', errorMessage)
      }

      return this.folderNode!
    }

    protected canGoUp() {
      return this.folderNode && getParentFolderName(this.folderNode) !== ''
    }

    protected goUp() {
      if (!this.folderNode) {
        return
      }

      const parentFolder = getParentFolderName(this.folderNode)

      if (parentFolder) {
        this.navigate(parentFolder)
      }
    }
  }

  return FileViewerMixin
}