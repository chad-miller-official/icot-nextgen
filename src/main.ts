import {LAUNCHED_EVENT, launchEvent} from "./lib/events.ts"
import {initDb, LinkNodeType} from "./lib/fs.ts"

function handleLaunchedEvent() {
  const desktop = document.querySelector('#desktop')!

  desktop.dispatchEvent(
    launchEvent(async () => {
        const module = await import('./components/apps/media-player.ts')
        const mediaPlayer = new module.MediaPlayer()

        mediaPlayer.fileLinkNode = {
          type: LinkNodeType.File,
          physicalPath: '/fs/my-videos/Ammad Bakari - Maybe I Dont Get It.mp4',
          logicalPath: 'C:\\Users\\Chad\\My Videos\\Ammad Bakari - Maybe I Dont Get It.mp4'
        }

        mediaPlayer.windowTitle = "Media Player - Ammad Bakari - Maybe I Don't Get It.mp4 (stopped)"
        mediaPlayer.autoplay = false
        return mediaPlayer
      },
      {
        location: {
          x: 350,
          y: 220,
        },
        size: {
          width: 640,
          height: 600,
        },
      })
  )

  desktop.removeEventListener(LAUNCHED_EVENT, handleLaunchedEvent)
}

document.addEventListener('DOMContentLoaded', async () => {
  Promise.all([
    initDb(),
    new Promise<void>(resolve => setTimeout(() => resolve(), 2000))
  ]).then(() => {
    const splash = document.querySelector('#splash') as HTMLDivElement
    splash.classList.add('hidden')
  })

  const desktop = document.querySelector('#desktop')!
  desktop.addEventListener(LAUNCHED_EVENT, handleLaunchedEvent)

  desktop.dispatchEvent(
    launchEvent(async () => {
        const module = await import('./components/apps/notepad.ts')
        const notepad = new module.Notepad()

        notepad.fileLinkNode = {
          type: LinkNodeType.File,
          physicalPath: '/fs/my-documents/Welcome to my zone.txt',
          logicalPath: 'C:\\Users\\Chad\\My Documents\\Welcome to my zone.txt',
        }

        notepad.windowTitle = 'Notepad - Welcome to my zone'
        return notepad
      },
      {
        location: {
          x: 150,
          y: 25,
        },
        size: {
          width: 750,
          height: 675,
        },
      })
  )
})