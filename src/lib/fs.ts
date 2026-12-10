import {type IconGraphic, Win32Icon} from "../components/icon.ts";
import {type DBSchema, type IDBPDatabase, openDB} from "idb";
import dayjs from "dayjs";
import {load} from "js-yaml";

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
  size?: number,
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

  try {
    const response = await fetch("/data/_folders.yaml")
    const folders: any = load(await response.text())
    const root = Object.keys(folders)[0]
    const records = loadFoldersHelper('', root, folders[root])

    const tx = idb.transaction(FILE_SYSTEM_STORE, 'readwrite')

    await Promise.all([
      ...records.map(record => tx.store.put(record)),
      tx.done
    ])
  } catch (error: any) {
    const blueScreenTemplate = document.querySelector('template#blueScreen') as HTMLTemplateElement
    const blueScreen = document.importNode(blueScreenTemplate.content, true)

    blueScreen.querySelector('.error-message')!.textContent = error instanceof Error ? error.message : String(error)
    blueScreen.querySelector('.error-name')!.textContent = 'UFOLDERS_MISSING_OR_MALFORMED'
    blueScreen.querySelector('.follow-steps')!.textContent = 'Check to make sure your computer is connected to the internet.'

    blueScreen.querySelectorAll('.error-code').forEach(errorCode =>
      errorCode.textContent = `0x${Math.round(100 * Math.random()).toString(16).padStart(8, '0').toUpperCase()}`)

    document.body.append(blueScreen)
  }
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

    const filesResponseJson: any = load(await filesResponse.text())
    let pathRoot: string | undefined = filesResponseJson.pathRoot

    if (pathRoot && !pathRoot.endsWith('/')) {
      pathRoot += '/'
    }

    const protoNodes = filesResponseJson.paths as { path: string, $: FsMetadata }[]

    fileLinks = protoNodes
      .sort((a, b) => a.path.localeCompare(b.path))
      .map(n => {
        const metadata = n.$

        if (metadata.icon?.thumbnail) {
          metadata.icon.thumbnail = `${pathRoot}${metadata.icon.thumbnail}`
        }

        return {
          type: LinkNodeType.File,
          physicalPath: `${pathRoot || ''}${n.path}`,
          logicalPath: `${path}\\${n.path.split('/').pop()}`,
          metadata,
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

export function getFormattedTimestamp(linkNode: LinkNode, folderNode?: FolderNode): string {
  return dayjs(linkNode.metadata?.timestamp || folderNode?.metadata?.timestamp || 0)
    .format('dddd, MMMM D, YYYY [at] h:mm A')
}

export function getFormattedSize(linkNode: LinkNode): string {
  const size = linkNode.metadata?.size

  if (!size) {
    return ''
  }

  const units = ['B', 'KB', 'MB', 'GB']
  const i = Math.min(Math.floor(Math.log(size) / Math.log(1000)), units.length - 1)
  const value = size / Math.pow(1000, i)

  const formatted = Intl.NumberFormat('en-US', {
    maximumFractionDigits: 1,
    minimumFractionDigits: 1
  }).format(value)

  return `${formatted} ${units[i]}`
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

export async function linkNodeToIcon(linkNode: LinkNode): Promise<Win32Icon> {
  let icon: Win32Icon

  if (linkNode.type === LinkNodeType.File) {
    const extension = getFileExtension(linkNode)

    switch (extension) {
      case 'wav':
      case 'mp3':
        icon = await import('../components/icons/media-icon.ts').then(module => new module.MediaIcon())

        icon.icon = {
          small: '/img/icons/audio.ico',
          large: '/img/icons/audio.ico',
        }

        break
      case 'mp4':
      case 'webm':
        icon = await import('../components/icons/media-icon.ts').then(module => new module.MediaIcon())

        icon.icon = {
          small: '/img/icons/video.ico',
          large: '/img/icons/video.ico',
        }

        break
      case 'html':
        icon = await import('../components/icons/internet-explorer-icon.ts').then(module => new module.InternetExplorerIcon())
        break
      case 'jpg':
      case 'png':
      case 'bmp':
        icon = await import('../components/icons/gallery-icon.ts').then(module => new module.GalleryIcon())

        icon.icon = {
          small: `/img/icons/${extension}-small.ico`,
          large: `/img/icons/${extension}.ico`,
        }

        break
      case 'txt':
        icon = await import('../components/icons/plaintext-icon.ts').then(module => new module.PlainTextIcon())
        break
      default:
        icon = await import('../components/icons/unknown-icon.ts').then(module => new module.UnknownIcon())
    }
  } else {
    icon = await import('../components/icons/file-explorer-icon.ts').then(module => new module.FileExplorerIcon())
  }

  icon.fileLinkNode = linkNode

  if (linkNode.metadata?.icon) {
    icon.icon = {
      small: linkNode.metadata.icon.small || icon.icon.small,
      large: linkNode.metadata.icon.large || icon.icon.large,
      thumbnail: linkNode.metadata.icon.thumbnail,
    }
  }

  icon.innerText = linkNode.metadata?.alias || getLinkName(linkNode)
  icon.classList.add('win32-icon')

  return icon
}