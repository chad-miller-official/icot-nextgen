import {MediaIcon} from "../components/icons/media-icon.ts";
import {InternetExplorerIcon} from "../components/icons/internet-explorer-icon.ts";
import {GalleryIcon} from "../components/icons/gallery-icon.ts";
import {PlainTextIcon} from "../components/icons/plaintext-icon.ts";
import {type IconGraphic, Win32Icon} from "../components/icon.ts";
import {type DBSchema, type IDBPDatabase, openDB} from "idb";
import {FileExplorerIcon} from "../components/icons/file-explorer-icon.ts";
import {UnknownIcon} from "../components/icons/unknown-icon.ts";
import dayjs from "dayjs";

const FILE_SYSTEM_STORE = 'file-system'
const SYSTEM_FOLDERS: Map<SystemFolder, string> = new Map()

export enum LinkNodeType {
  File = 'file',
  Folder = 'folder',
}

export enum SystemFolder {
  Root = 'Root',
  MyDocuments = 'My Documents',
  MyMusic = 'My Music',
  MyPictures = 'My Pictures',
  MyVideos = 'My Videos',
}

export type LinkNode = {
  type: LinkNodeType,
  physicalPath: string,
  logicalPath: string,
  metadata?: FsMetadata,
}

export type FolderNode = {
  path: string,
  links: LinkNode[],
  metadata?: FsMetadata,
}

type FsMetadata = {
  alias?: string,
  icon?: Partial<IconGraphic>,
  timestamp?: number,
}

type FsRecord = {
  path: string,
  filesJson?: string,
  folders: Pick<FsRecord, 'path' | 'metadata'>[],
  metadata?: FsMetadata,
}

type FsStruct = {
  $?: FsMetadata & { systemFolder: SystemFolder },
  '.'?: string,
} & { [dir: string]: FsStruct }

interface IdbSchema extends DBSchema {
  'file-system': {
    key: string,
    value: FsRecord,
  }
}

let idb: IDBPDatabase<IdbSchema>

// Side effect - this also populates SYSTEM_FILES
function loadFoldersHelper(prefix: string, cwd: string, fsStruct: FsStruct): FsRecord[] {
  const folders = Object.keys(fsStruct)
    .filter(f => !f.match(/^[.$]$/))
    .map(f => ({
      path: f,
      metadata: fsStruct[f].$
    }))

  const record: FsRecord = {
    path: `${prefix}${cwd}`,
    metadata: fsStruct.$,
    filesJson: fsStruct['.'],
    folders,
  }

  if (fsStruct.$?.systemFolder) {
    SYSTEM_FOLDERS.set(fsStruct.$.systemFolder, record.path)
  }

  const additionalRecords = record.folders
    .map(m => loadFoldersHelper(`${record.path}\\`, m.path, fsStruct[m.path]))
    .flat()

  return [record, ...additionalRecords]
}

export async function initDb() {
  if (idb) {
    return
  }

  idb = await openDB<IdbSchema>('chad-db', 1, {
    async upgrade(db) {
      db.createObjectStore(FILE_SYSTEM_STORE, {keyPath: 'path'})
    }
  })

  const response = await fetch("/data/_folders.json")
  const folders = await response.json()
  const root = Object.keys(folders)[0]
  const records = loadFoldersHelper('', root, folders[root])

  const tx = idb.transaction(FILE_SYSTEM_STORE, 'readwrite')

  await Promise.all([
    ...records.map(record => tx.store.put(record)),
    tx.done
  ])
}

export async function loadFolderNode(path: string, omitFileLinks: boolean = false): Promise<FolderNode> {
  path = path.replace(/\\?$/, '')
  const record = await idb.get(FILE_SYSTEM_STORE, path)

  if (!record) {
    throw new Error(`Failed to load file system record: ${path}`)
  }

  let folderLinks: LinkNode[] = []
  const folders = record.folders

  if (folders) {
    folderLinks = record.folders
      .sort((a, b) => a.path.localeCompare(b.path))
      .map(folder => {
        const fullPath = `${path}\\${folder.path}`

        return {
          type: LinkNodeType.Folder,
          physicalPath: fullPath,
          logicalPath: fullPath,
          metadata: folder.metadata,
        }
      })
  }

  let fileLinks: LinkNode[] = []
  const filesJson = record.filesJson

  if (filesJson && !omitFileLinks) {
    const filesResponse = await fetch(filesJson)

    if (!filesResponse.ok) {
      throw new Error(`Failed to load files data: ${record.filesJson}`)
    }

    const filesResponseJson = await filesResponse.json()
    const protoNodes = filesResponseJson.paths as Pick<FsRecord, 'path' | 'metadata'>[]

    fileLinks = protoNodes
      .sort((a, b) => a.path.localeCompare(b.path))
      .map(n => {
        return {
          type: LinkNodeType.File,
          physicalPath: n.path,
          logicalPath: `${path}\\${n.path.split('/').pop()}`,
          metadata: n.metadata,
        }
      })
  }

  return {
    path,
    metadata: record.metadata,
    links: [...folderLinks, ...fileLinks],
  }
}

export function getSystemFolderName(file: SystemFolder): string {
  return SYSTEM_FOLDERS.get(file) || ''
}

export function getLinkName(linkNode: LinkNode, withExtension = true): string {
  let fileName

  if (linkNode.type === LinkNodeType.File) {
    fileName = linkNode.physicalPath.split('/').pop() || ''

    if (!withExtension) {
      fileName = fileName?.replace(/\.[^.]+$/, '')
    }
  } else {
    fileName = linkNode.physicalPath.split('\\').pop() || ''
  }

  return fileName
}

export function getFileExtension(linkNode: LinkNode): string {
  return linkNode.physicalPath.split('.').pop() || ''
}

export function getFormattedTimestamp(linkNode: LinkNode): string {
  return dayjs(linkNode.metadata?.timestamp).format('dddd, MMMM D, YYYY [at] h:mm A')
}

export function getParentFolderName(folderNode: FolderNode): string {
  const parentPathParts = folderNode.path.split('\\')
  parentPathParts.pop()
  return parentPathParts.join('\\')
}

export function getFileLinkNodes(folderNode: FolderNode): LinkNode[] {
  return folderNode.links.filter(f => f.type === LinkNodeType.File)
}

export function getFolderLinkNodes(folderNode: FolderNode): LinkNode[] {
  return folderNode.links.filter(f => f.type === LinkNodeType.Folder)
}

export function linkNodeToIcon(linkNode: LinkNode): Win32Icon {
  const title = getLinkName(linkNode)
  let icon: Win32Icon

  if (linkNode.type === LinkNodeType.File) {
    const extension = getFileExtension(linkNode)

    switch (extension) {
      case 'wav':
      case 'mp3':
        icon = new MediaIcon()

        icon.icon = {
          small: '/img/icons/audio.ico',
          large: '/img/icons/audio.ico',
        }

        break
      case 'mp4':
      case 'webm':
        icon = new MediaIcon()

        icon.icon = {
          small: '/img/icons/video.ico',
          large: '/img/icons/video.ico',
        }

        break
      case 'html':
        icon = new InternetExplorerIcon()
        break
      case 'jpg':
        icon = new GalleryIcon()
        break
      case 'txt':
        icon = new PlainTextIcon()
        break
      default:
        icon = new UnknownIcon()
    }
  } else {
    icon = new FileExplorerIcon()
  }

  icon.fileLinkNode = linkNode

  if (linkNode.metadata?.icon) {
    icon.icon = {
      small: linkNode.metadata.icon.small || icon.icon.small,
      large: linkNode.metadata.icon.large || icon.icon.large,
    }
  }

  icon.innerText = title
  icon.classList.add('win32-icon')

  return icon
}