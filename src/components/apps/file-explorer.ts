import {IconViewMode, type Win32Icon} from "../icon.ts";
import {customElement, property, query, queryAll, state} from "lit/decorators.js";
import {css, html, nothing, type TemplateResult} from "lit";
import {
  type FolderNode,
  getFileExtension,
  getFileLinkNodes,
  getFolderLinkNodes,
  getFormattedSize,
  getFormattedTimestamp,
  getLinkName,
  getSystemFolderName,
  type LinkNode,
  linkNodeToIcon,
  LinkNodeType,
  loadFolderNode,
  SystemFolder
} from "../../lib/fs.ts";
import {launchEvent, windowPropertyChangeEvent} from "../../lib/events.ts";
import {type ToolbarMenu, ToolbarSelectionStyle, ToolbarUiElement} from "../ui/toolbar.ts";
import {Explorer} from "./common/explorer.ts";
import {DEFAULT_WINDOW_ICON, FileViewer} from "./common/file-viewer.ts";
import type {Dimensions} from "../window.ts";
import {until} from "lit/directives/until.js";
import {styleMap} from "lit/directives/style-map.js";
import type {Interactable} from "@interactjs/types";
import interact from "interactjs";
import type {DragEvent} from "@interactjs/actions/drag/plugin";
import {DRAG_STYLE} from "../ui/styles.ts";

const DEFAULT_TREE_ICON = '/img/explorer/folder-closed.png'
const TH_PADDING = 15

enum SortColumn {
  Filename = 'filename',
  Modified = 'modified',
  Size = 'size',
}

@customElement('file-explorer')
export class FileExplorer extends FileViewer(Explorer<string>) {
  static styles = [
    ...Explorer.styles,
    DRAG_STYLE,
    css`
      .file-details {
        flex-grow: 1;
        overflow: auto;
      }

      .file-icons {
        display: grid;
        grid-auto-columns: var(--icon-width);
        grid-auto-flow: row;
        grid-gap: 14px;
        grid-template-columns: repeat(auto-fill, var(--icon-width));
        grid-template-rows: max-content;
      }

      .file-icons-wrapper {
        flex-grow: 1;
        overflow: auto;
        padding: 8px;
      }

      .menu-items {
        margin-top: -2px;
        z-index: 1000;

        &.visible {
          display: block;
        }
      }

      .sort {
        &::after {
          color: #aca797;
          margin-left: 1ch;
          white-space: pre;
        }

        &.asc::after {
          content: "\\25BC";
        }

        &.desc::after {
          content: "\\25B2";
        }
      }

      .tree-item {
        list-style-type: none;
        width: max-content;

        .selected {
          span {
            background-color: #316AC5;
            color: #ffffff;

            &:hover {
              color: #ffffff;
              text-decoration: underline;
              text-decoration-color: #ffffff;
            }
          }

          &.unfocused span {
            background-color: #ece9d8;
          }
        }
      }

      .tree-item-label {
        align-items: center;
        display: flex;
        gap: 4px;

        &:hover {
          color: #3f3f9f;
          text-decoration: underline;
        }

        & > span {
          padding: 2px;
        }
      }

      .tree-view {
        border: none;
        flex-grow: 1;
        overflow: auto;
      }

      col {
        &.divider {
          width: 8px;
        }

        &.selected {
          background-color: #f7f7f7;
        }
      }

      table {
        border-collapse: separate;
        border-spacing: 0;
        table-layout: fixed;
        width: stretch;
      }

      td {
        padding: 0 2px;
      }

      td, th {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      th {
        background-color: #eceadb;
        border-bottom: 3px solid #cfc9bb;
        font-weight: normal;
        padding: 5px 5px 5px 10px;
        position: sticky;
        text-align: start;
        top: 0;
        z-index: 1;

        &:active {
          background-color: #dedfda;
        }

        &:not(.divider) {
          &:hover {
            background-color: #f9f8f2;
            border-bottom-color: #f9ae13;
          }
        }

        &.divider {
          padding: 0;

          div {
            background-color: #ccc8b6;
            height: 14px;
            margin: auto;
            width: 1px;
          }
        }
      }`
  ]

  @query('#viewModeButton')
  viewModeButton!: HTMLButtonElement

  @query('.tree-item > .selected')
  selectedTreeItem?: HTMLElement

  @queryAll('th')
  headers?: HTMLTableCellElement[]

  @queryAll('.win32-icon')
  icons!: Win32Icon[]

  @query('table')
  table?: HTMLTableElement

  @property()
  viewMode = IconViewMode.Details

  @property({type: String})
  windowIcon = DEFAULT_WINDOW_ICON

  @property({type: String})
  windowTitle = 'File Explorer'

  @state()
  columnWidths = new Map([
    [SortColumn.Filename, 200],
    [SortColumn.Size, 100],
    [SortColumn.Modified, 200],
  ])

  @state()
  showSidebar = true

  @state()
  showViewModeMenu = false

  @state()
  sortAsc = true

  @state()
  sortColumn = SortColumn.Filename

  @state()
  tree?: object

  private treeOpenPaths: { [path: string]: boolean } = {}
  private selectedIcon?: Win32Icon

  protected toolbarSpec: ToolbarMenu[] = [
    {
      text: 'File',
      items: [
        {
          text: 'Open',
          bold: () => this.selectedIcon !== null,
          disabled: () => !this.selectedIcon,
          action: () => {
            const linkNode = this.selectedIcon!.fileLinkNode!

            if (linkNode.type === LinkNodeType.File) {
              this.selectedIcon!.launch()
            } else {
              this.navigate(linkNode.physicalPath)
            }
          }
        },
        {
          text: 'Explore',
          disabled: () => this.selectedIcon?.fileLinkNode?.type !== LinkNodeType.Folder,
          action: () => this.dispatchEvent(launchEvent(() => new Promise(resolve => {
            const fileExplorer = new FileExplorer()
            fileExplorer.path = this.selectedIcon!.fileLinkNode!.physicalPath
            resolve(fileExplorer)
          })))
        },
        ToolbarUiElement.DIVIDER,
        {text: 'Delete', disabled: true},
        {text: 'Rename', disabled: true},
        ToolbarUiElement.DIVIDER,
        this.toolbarCloseItem,
      ],
    },
    {
      text: 'View',
      items: [
        this.toolbarViewToolbarsItem,
        this.toolbarViewStatusBarItem,
        ToolbarUiElement.DIVIDER,
        {
          text: 'Thumbnails',
          selectedStyle: ToolbarSelectionStyle.RADIO,
          selected: () => this.viewMode === IconViewMode.Thumbnails,
          action: () => this.viewMode = IconViewMode.Thumbnails,
        },
        {
          text: 'Icons',
          selectedStyle: ToolbarSelectionStyle.RADIO,
          selected: () => this.viewMode === IconViewMode.Icons,
          action: () => this.viewMode = IconViewMode.Icons,
        },
        {
          text: 'Details',
          selectedStyle: ToolbarSelectionStyle.RADIO,
          selected: () => this.viewMode === IconViewMode.Details,
          action: () => this.viewMode = IconViewMode.Details,
        },
        ToolbarUiElement.DIVIDER,
        {
          text: 'Arrange Icons by',
          selectedStyle: ToolbarSelectionStyle.RADIO,
          items: [
            {
              text: 'Name',
              selected: () => this.sortColumn === SortColumn.Filename,
              action: () => this.handleMenuSort(SortColumn.Filename),
            },
            {
              text: 'Size',
              selected: () => this.sortColumn === SortColumn.Size,
              action: () => this.handleMenuSort(SortColumn.Size),
            },
            {
              text: 'Modified',
              selected: () => this.sortColumn === SortColumn.Modified,
              action: () => this.handleMenuSort(SortColumn.Modified),
            }
          ],
        },
        ToolbarUiElement.DIVIDER,
        this.toolbarViewGoToItems([{
          text: 'Up One Level',
          disabled: () => !this.canGoUp(),
          action: this.goUp.bind(this),
        }]),
        {
          text: 'Refresh',
          action: () => this.requestUpdate(),
        }
      ],
    },
    this.toolbarHelpMenu('Windows', async () => {
      const module = await import('./dialog/about.ts')
      const about = this.spawnDialog(module.AppAbout)
      about.appName = 'Microsoft &reg; Windows'
      about.windowTitle = 'About Windows'
      return about
    })
  ]

  private tableInteractable?: Interactable

  firstUpdated() {
    super.firstUpdated()

    this.tableInteractable = interact('th.divider', {context: this.renderRoot})
      .draggable({
        startAxis: 'x',
        lockAxis: 'x',
        listeners: {
          move: (event: DragEvent) => {
            const divider = event.target as HTMLElement

            const precedingHeader = (divider.tagName.toLowerCase() === 'div'
              ? divider.parentElement!.previousElementSibling
              : divider.previousElementSibling) as HTMLTableCellElement

            if (!precedingHeader) {
              return
            }

            const newWidth = (precedingHeader.offsetWidth + event.dx - TH_PADDING)
            this.columnWidths = new Map(this.columnWidths)
            this.columnWidths.set(precedingHeader.dataset.column as SortColumn, newWidth)
          }
        },
        cursorChecker() {
          return 'col-resize'
        }
      })
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    this.tableInteractable?.unset()
  }

  getMinimumDimensions(): Partial<Dimensions> {
    return {width: 256, height: 256}
  }

  protected async onLoadIcons(path: string): Promise<FolderNode> {
    await super.onLoadIcons(path)
    this.windowIcon = this.folderNode!.metadata?.icon?.small || DEFAULT_WINDOW_ICON
    this.dispatchEvent(windowPropertyChangeEvent({thumbnail: this.windowIcon}))
    return this.folderNode!
  }

  protected getNavigationButtons() {
    return html`
      <button type="button" id="upButton" class="tool-button" ?disabled="${!this.canGoUp()}"
              @click="${this.goUp}">
        <img src="/img/file-explorer/up.png"/>
      </button>
      <div class="divider"></div>
      <button type="button" id="treeView"
              class="tool-button ${this.showSidebar ? 'active' : ''}"
              @click="${() => this.showSidebar = !this.showSidebar}">
        <img src="/img/file-explorer/tree-view.png"/>
        <span>Folders</span>
      </button>
      <div class="divider"></div>
      <div>
        <button type="button" class="tool-button ${this.showViewModeMenu ? 'active' : ''}"
                @click="${() => this.showViewModeMenu = !this.showViewModeMenu}"
                id="viewModeButton">
          <img src="/img/file-explorer/view-mode.png"/>
          <small>&#9662;</small>
        </button>
        <ul class="menu-items ${this.showViewModeMenu ? 'visible' : 'hidden'}"
            @click="${() => this.showViewModeMenu = false}">
          <li class="menu-item radio ${this.viewMode === IconViewMode.Thumbnails ? 'selected' : ''}"
              @click="${() => this.viewMode = IconViewMode.Thumbnails}">
            <span>Thumbnails</span>
          </li>
          <li class="menu-item radio ${this.viewMode === IconViewMode.Icons ? 'selected' : ''}"
              @click="${() => this.viewMode = IconViewMode.Icons}">
            <span>Icons</span>
          </li>
          <li class="menu-item radio ${this.viewMode === IconViewMode.Details ? 'selected' : ''}"
              @click="${() => this.viewMode = IconViewMode.Details}">
            <span>Details</span>
          </li>
        </ul>
      </div>`
  }

  protected getAddressBar() {
    return html`
      <img src="${this.folderNode?.metadata?.icon?.small || DEFAULT_WINDOW_ICON}"/>
      <input type="text" .value="${`${this.folderNode?.path}\\`}" id="pathInput"/>`
  }

  protected getSidebarContent() {
    return html`
      <ul class="tree-view">
        ${until(this.buildFileTree(getSystemFolderName(SystemFolder.Root)))}
      </ul>`
  }

  protected getMainContent() {
    switch (this.viewMode) {
      case IconViewMode.Icons:
        return this.getMainContentIconView(84)
      case IconViewMode.Thumbnails:
        return this.getMainContentIconView(96)
      default:
        return this.getMainContentDetailView()
    }
  }

  protected getStatusBarFields() {
    return html`
      <p class="status-bar-field">${this.folderNode?.links.length} item(s)</p>`
  }

  private async buildFileTree(currentPath: string): Promise<TemplateResult | TemplateResult[]> {
    const folder = await loadFolderNode(currentPath, true)
    const subFolders = getFolderLinkNodes(folder)
    const selected = this.path.replace(/\\$/, '') === folder.path.replace(/\\$/, '')

    const label = html`
      <div class="tree-item-label ${selected ? 'selected' : ''}"
           @click="${() => this.navigate(currentPath)}">
        <img src="${folder.metadata?.icon?.small || DEFAULT_TREE_ICON}"/>
        <span>${folder.metadata?.alias || currentPath.split('\\').pop()}</span>
      </div>`

    if (subFolders.length) {
      return html`
        <li class="tree-item">
          <details
              ?open="${selected || this.treeOpenPaths[currentPath] || this.path.startsWith(`${currentPath}\\`)}"
              @toggle="${(event: ToggleEvent) => this.treeOpenPaths[currentPath] = event.newState === 'open'}">
            <summary class="tree-item">${label}</summary>
            <ul>${subFolders.map(f => until(this.buildFileTree(f.logicalPath)))}</ul>
          </details>
        </li>`
    } else {
      return html`
        <li class="tree-item">${label}</li>`
    }
  }

  private async buildIcon(path: LinkNode): Promise<Win32Icon> {
    const icon = await linkNodeToIcon(path)

    if (path.type === LinkNodeType.Folder) {
      icon.ondblclick = (event) => {
        event.stopPropagation()
        this.navigate(icon.fileLinkNode!.physicalPath)
      }
    }

    icon.cwdSpecPath = this.path
    icon.viewMode = this.viewMode

    icon.onclick = () => {
      this.selectedIcon = icon
      this.toolbar?.requestUpdate()
    }

    icon.icon = {
      small: path.metadata?.icon?.small || icon.icon.small,
      large: this.viewMode === IconViewMode.Thumbnails && /png|jpg|bmp$/.test(getFileExtension(path))
        ? path.physicalPath
        : (path.metadata?.icon?.large || icon.icon.large)
    }

    return icon
  }

  private getMainContentIconView(iconWidth: number) {
    return html`
      <div class="file-icons-wrapper">
        <div style="${styleMap({'--icon-width': `${iconWidth}px`})}" class="file-icons">
          ${this.folderNode
              ? getFolderLinkNodes(this.folderNode).map(linkNode => until(this.buildIcon(linkNode)))
              : nothing}
          ${this.folderNode
              ? getFileLinkNodes(this.folderNode).map(linkNode => until(this.buildIcon(linkNode)))
              : nothing}
        </div>
      </div>
    `
  }

  private getMainContentDetailView() {
    return html`
      <div class="file-details">
        <table>
          <colgroup>
            <col class="${this.sortColumn === SortColumn.Filename ? 'selected' : ''}"/>
            <col class="divider"/>
            <col class="${this.sortColumn === SortColumn.Size ? 'selected' : ''}"/>
            <col class="divider"/>
            <col class="${this.sortColumn === SortColumn.Modified ? 'selected' : ''}"/>
            <col class="divider"/>
            <col/>
          </colgroup>
          <thead>
          <tr>
            <th class="sort asc" data-column="${SortColumn.Filename}"
                style="${styleMap({width: `${this.columnWidths.get(SortColumn.Filename)}px`})}"
                @click="${(event: Event) => this.handleTableHeaderClick(event.target as HTMLTableCellElement)}">
              File Name
            </th>
            <th class="divider draggable">
              <div></div>
            </th>
            <th data-column="${SortColumn.Size}"
                style="${styleMap({width: `${this.columnWidths.get(SortColumn.Size)}px`})}"
                @click="${(event: Event) => this.handleTableHeaderClick(event.target as HTMLTableCellElement)}">
              Size
            </th>
            <th class="divider draggable">
              <div></div>
            </th>
            <th data="column=${SortColumn.Modified}"
                style="${styleMap({width: `${this.columnWidths.get(SortColumn.Modified)}px`})}"
                @click="${(event: Event) => this.handleTableHeaderClick(event.target as HTMLTableCellElement)}">
              Date Modified
            </th>
            <th class="divider draggable">
              <div></div>
            </th>
            <th></th>
          </tr>
          </thead>
          <tbody>
          ${this.folderNode ? getFolderLinkNodes(this.folderNode).map(linkNode => html`
            <tr>
              <td>${until(this.buildIcon(linkNode))}</td>
              <td class="divider"></td>
              <td></td>
              <td class="divider"></td>
              <td>${getFormattedTimestamp(linkNode, this.folderNode)}</td>
              <td class="divider"></td>
              <td></td>
            </tr>
          `) : nothing}
          ${this.folderNode ? getFileLinkNodes(this.folderNode).map(linkNode => html`
            <tr>
              <td>${until(this.buildIcon(linkNode))}</td>
              <td class="divider"></td>
              <td>${getFormattedSize(linkNode)}</td>
              <td class="divider"></td>
              <td>${getFormattedTimestamp(linkNode, this.folderNode)}</td>
              <td class="divider"></td>
              <td></td>
            </tr>
          `) : nothing}
          </tbody>
        </table>
      </div>`
  }

  protected handleClick(event: Event): void {
    super.handleClick(event)

    if (!this.getContainedIcons().some(icon => icon.selected)) {
      const wasNull = this.selectedIcon !== null
      this.selectedIcon = undefined

      if (wasNull) {
        this.toolbar?.requestUpdate()
      }
    }

    const target = event.target as Element

    if (!target.classList.contains('tree-item') && this.selectedTreeItem) {
      if (this.selectedTreeItem === target || this.selectedTreeItem.contains(target)) {
        this.selectedTreeItem.classList.remove('unfocused')
      } else if (target.classList.contains('tree-item')) {
        this.selectedTreeItem.classList.remove('selected')
      } else {
        this.selectedTreeItem.classList.add('unfocused')
      }
    }

    if (!(this.viewModeButton === target || this.viewModeButton.contains(target))) {
      this.showViewModeMenu = false
    }
  }

  private handleMenuSort(sortColumn: SortColumn) {
    if (this.viewMode === IconViewMode.Details) {
      this.handleTableHeaderClick(this.renderRoot.querySelector(`th[data-column=${sortColumn}]`)!)
    } else {
      this.sortAsc = !this.sortAsc
      this.sortColumn = sortColumn
      this.sortFiles()
    }
  }

  private handleTableHeaderClick(target: HTMLTableCellElement) {
    if (target.classList.contains('sort')) {
      if (target.classList.contains('asc')) {
        target.classList.remove('asc')
        target.classList.add('desc')
      } else {
        target.classList.remove('desc')
        target.classList.add('asc')
      }

      this.sortAsc = !this.sortAsc
    } else {
      this.headers?.forEach(th => th.classList.remove('sort'))

      target.classList.add('sort')
      target.classList.add('asc')

      this.sortColumn = target.dataset['column'] as SortColumn
      this.sortAsc = true
    }

    this.sortFiles()
  }

  private sortFiles(): void {
    let sorter: (a: LinkNode, b: LinkNode) => number

    switch (this.sortColumn) {
      case SortColumn.Filename:
        sorter = this.sortAsc
          ? (a: LinkNode, b: LinkNode) => getLinkName(a).localeCompare(getLinkName(b))
          : (a: LinkNode, b: LinkNode) => getLinkName(b).localeCompare(getLinkName(a))

        break
      case SortColumn.Size:
        sorter = this.sortAsc
          ? (a: LinkNode, b: LinkNode) => (a.metadata?.size || 0) - (b.metadata?.size || 0)
          : (a: LinkNode, b: LinkNode) => (b.metadata?.size || 0) - (a.metadata?.size || 0)

        break
      case SortColumn.Modified:
        sorter = this.sortAsc
          ? (a: LinkNode, b: LinkNode) => (a.metadata?.timestamp || 0) - (b.metadata?.timestamp || 0)
          : (a: LinkNode, b: LinkNode) => (b.metadata?.timestamp || 0) - (a.metadata?.timestamp || 0)

        break
      default:
        return
    }

    this.folderNode?.links.sort(sorter)
  }

  private getFallbackContent(text: string): TemplateResult<1> {
    return html`
      <div class="app" @click="${super.handleClick}">
        <win32-toolbar id="toolbar" .toolbarSpec="${this.toolbarSpec}"
                       logo="/img/logo.png"></win32-toolbar>
        <div class="content">
          <div class="navigation">
            <button type="button" class="tool-button" disabled>
              <img src="/img/explorer/back.png"/>
              <span>Back</span>
            </button>
            <button type="button" class="tool-button" disabled>
              <img src="/img/explorer/forward.png"/>
            </button>
            <button type="button" id="upButton" class="tool-button" disabled>
              <img src="/img/file-explorer/up.png"/>
            </button>
            <div class="divider"></div>
            <button type="button" id="treeView" class="tool-button" disabled>
              <img src="/img/file-explorer/tree-view.png"/>
              <span>Folders</span>
            </button>
            <div class="divider"></div>
            <button type="button" class="tool-button" disabled>
              <img src="/img/file-explorer/view-mode.png"/>
              <span>&#9662;</span>
            </button>
          </div>
          <div class="navigation">
            <span class="address">Address</span>
            <div class="address-bar">
              <img src="${DEFAULT_WINDOW_ICON}"/>
              <input type="text" id="pathInput"/>
            </div>
            <button type="button" id="goButton" class="tool-button" disabled>
              <img src="/img/explorer/go.png"/>
              <span>Go</span>
            </button>
          </div>
          <div class="explorer">
            <div id="sidebar" style="${styleMap({width: `${Explorer.sidebarWidth}px`})}">
              <div class="sidebar-header">
                Favorites
                <button type="button" id="closeButton" class="tool-button" disabled>
                  <img src="/img/explorer/x.png"/>
                </button>
              </div>
              ${text}
            </div>
            <div class="explorer-divider"></div>
            ${text}
          </div>
        </div>
        <div class="status-bar">
          <p class="status-bar-field">0 item(s)</p>
        </div>
      </div>`
  }

  render() {
    return this.iconLoaderTask.render({
      pending: () => this.getFallbackContent('Loading...'),
      complete: () => super.render() as TemplateResult<1>,
      error: () => this.getFallbackContent('Error')
    })!
  }
}