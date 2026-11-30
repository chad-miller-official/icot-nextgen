# Is Chad On Tour Dot Com

## What it is

This is my personal home page.

## How this whole thing works

From bottom to top:

### Desktop

The Desktop is the core component. It is the single component within which everything lives.

The Desktop has two `slots`:

* One for Icons
* One for Windows

The Desktop also contains logic to handle mouse clicks and manipulate Icons and Windows according to what is being
clicked. This is useful for, say, telling a Window to lose focus when another Window is clicked, or telling an Icon to
de-highlight if another Icon is clicked.

### Icon

Icons can live in one of two places: the Desktop, or in a Window.

An Icon is a component that contains the following information:

* A graphic
* A title
* A path to a file
* An initializer function for an instance of an Application

When an Icon is double-clicked, this triggers a `launch` event. The Desktop handles this event and
does the following:

1. Create a Window.
2. Initialize the Icon's target Application.
3. Attach the Application to the Window (see section: Window for more information)
4. Attach the Window to the Desktop's slot for Windows

### Window

A Window is NOT an Application. A Window is a component that contains an instance of an Application.

A Window consists of a title bar and a slot for an Application.

Windows also contain logic to handle resizing, maximizing, minimizing, etc.

### File System

The following is a brief overview of the data types modeling the website's underlying file store.

#### FsRecord

Upon first visit, the site populates the browser's IndexedDB with structures called `FsRecord`s.

An `FsRecord` contains the following data:

* The path to the folder
* The relative URL to a JSON file on the server containing metadata for the files in the folder (see: `FolderNode`
  below)
* An array of paths to nested folders represented as partial FsRecords (just the path and metadata)
* Metadata

_**The FsRecord type is for kernel use only and should never need to be touched by the user.**_

#### FolderNode

When the UI needs to render the contents of a folder, for example in the File Explorer, it calls the `loadFolderNode()`
function exported by `lib/fs`. This function fetches the `FsRecord` associated with a provided path from IndexedDB and
returns a `FolderNode`, which contains the following data:

* The path to the folder
* An array of LinkNodes (see subsection below) representing the subfolders and files in the folder
* Metadata

The latter two data types are modeled via `LinkNode` data types.

#### LinkNode

A `LinkNode` is analogous to Unix's beloved `inode`. It contains the following data:

* The type of the `LinkNode`: either a `folder` or a `file`.
* The physical path to the file that the `LinkNode` represents on the server
  * If the `LinkNode`'s type is `file`, then this is the URL to actual file itself.
  * If the `LinkNode`'s type is `folder`, then this is the URL to a JSON file describing the contents of the folder.
* The logical path to the file that the `LinkNode` represents, which is what the user sees and interacts with
* Metadata

#### File metadata

Valid metadata keys are:

* `alias` - string - An alternate name for the file or folder, for UI purposes
* `icon` - object - A specific set of icons to use when rendering the file or folder:
  * `icon.small` - A small thumbnail version of the icon to use, for example, in the File Explorer address bar
  * `icon.large` - A large version of the icon to use, for example, on the desktop
* `timestamp` - number - A Unix timestamp specifying the last-modified date of the file or folder

### Application

An Application is a component that contains three sub-components:

1. A Toolbar
2. The primary application content
3. A Status Bar

The Toolbar and Status Bar are optional. The primary application content is not.

#### Full-screen applications

If an Application is launched with `fullscreen: true` in its launch options, then it is launched with no encapsulating
window, and is inserted into the Desktop's `fullscreen` slot. All other behavior remains the same.

## Kernel space vs user space

The Desktop, Icon, and Window components comprise "kernel space". They form the basis of the "operating system".

The Application, however, lives in "user space". This is the primary gateway with which to add functionality to the
website.

The Application has a robust API for defining your own applications and how they behave.

## Defining an application

1. All applications must extend the base `Win32App` class.

```typescript

@customElement('hello-world')
class HelloWorld extends Win32App {
  // ...
}
```

2. In its `render()` method: begin with a `div` with `app` as its class. Give it the default click handler.

```typescript

@customElement('hello-world')
class HelloWorld extends Win32App {
  render() {
    return html`
      <div class="app" @click="${this.handleClick}">
      </div>`
  }
}
```

3. (OPTIONAL) If the app should have a toolbar, put a `win32-toolbar` at the top with `toolbar` as its `id`. Don't
   forget to give it a `.toolbarSpec` property.

```typescript

@customElement('hello-world')
class HelloWorld extends Win32App {
  private toolbarSpec: ToolbarSpec[] = [
    {
      ... // see: components/toolbar.ts for type definitions
    }
  ]

  render() {
    return html`
      <div class="app" @click="${this.handleClick}">
        <win32-toolbar id="toolbar" .toolbarSpec="${this.toolbarSpec}"></win32-toolbar>
      </div>`
  }
}
```

4. Define the content. Give it `content` as its class.

```typescript

@customElement('hello-world')
class HelloWorld extends Win32App {
  private toolbarSpec: ToolbarSpec[] = [
    {
      ... // see: components/toolbar.ts for type definitions
    }
  ]

  render() {
    return html`
      <div class="app" @click="${this.handleClick}">
        <win32-toolbar id="toolbar" .toolbarSpec="${this.toolbarSpec}"></win32-toolbar>
        <div class="content">
          <h1>Hello, world!</h1>
        </div>
      </div>`
  }
}
```

5. (OPTIONAL) Give it a status
   bar [as specified in the docs for XP.css](https://botoxparty.github.io/XP.css/#status-bar).

```typescript

@customElement('hello-world')
class HelloWorld extends Win32App {
  private toolbarSpec: ToolbarSpec[] = [
    {
      ... // see: components/toolbar.ts for type definitions
    }
  ]

  render() {
    return html`
      <div class="app" @click="${this.handleClick}">
        <win32-toolbar id="toolbar" .toolbarSpec="${this.toolbarSpec}"></win32-toolbar>
        <div class="content">
          <h1>Hello, world!</h1>
        </div>
        <div class="status-bar">
          <p class="status-bar-field">Hi!</p>
        </div>
      </div>`
  }
}
```

That's it!