import {launchEvent} from "./lib/events.ts";
import {initDb, LinkNodeType} from "./lib/fs.ts";

document.addEventListener('DOMContentLoaded', async () => {
  Promise.all([
    initDb(),
    new Promise<void>(resolve => setTimeout(() => resolve(), 2000))
  ]).then(() => {
    const splash = document.querySelector('#splash') as HTMLDivElement
    splash.classList.add('hidden')
  })

  import('./components/apps/notepad.ts').then(module => {
    document.querySelector('#desktop')!.dispatchEvent(
      launchEvent(
        () => {
          const notepad = new module.Notepad()

          notepad.fileLinkNode = {
            type: LinkNodeType.File,
            physicalPath: '/fs/plaintext/Welcome to my zone.txt',
            logicalPath: 'C:\\Users\\Chad\\My Documents\\Welcome to my zone.txt',
          }

          notepad.windowTitle = 'Notepad - Welcome to my zone'
          return new Promise(resolve => resolve(notepad))
        },
        {
          location: {
            x: 260,
            y: 60
          },
          size: {
            width: 550,
            height: 500,
          },
        },
      ),
    )
  })
})