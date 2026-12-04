import {type Launch, launchEvent} from "./events.ts";
import type {Win32App} from "../components/app.ts";
import {WindowRestriction} from "../components/window.ts";
import type {Win32Alert} from "../components/apps/dialog/alert.ts";

export enum SystemSound {
  Click = '/audio/click.wav',
  Ding = '/audio/ding.wav',
  Error = '/audio/error.wav',
}

export function playSound(sound: SystemSound) {
  return new Audio(sound).play()
}

async function getAlertDialog(alerter: Win32App, title: string, message: string): Promise<Win32Alert> {
  const module = await import('../components/apps/dialog/alert.ts')
  const alert = alerter.spawnDialog(module.Win32Alert)
  alert.message = message
  alert.windowTitle = title
  return alert
}

function getAlertDialogLaunchArgs(message: string): Partial<Launch> {
  return {
    size: {width: Math.min(message.length * 5, 500)},
    location: 'center',
    disallowFlags: WindowRestriction.DisallowAll,
  }
}

export function alertDialog(alerter: Win32App, title: string, message: string) {
  playSound(SystemSound.Error).then(() => {
    alerter.dispatchEvent(
      launchEvent(
        () => new Promise(resolve => resolve(getAlertDialog(alerter, title, message))),
        getAlertDialogLaunchArgs(message)
      )
    )
  })
}

export function warnDialog(alerter: Win32App, title: string, message: string, args: Partial<Win32Alert> = {}) {
  alerter.dispatchEvent(
    launchEvent(async () => {
        const alert = await getAlertDialog(alerter, title, message)
        alert.alertGraphic = '/img/warn.ico'
        alert.silenceId = args.silenceId
        return alert
      },
      getAlertDialogLaunchArgs(message)
    )
  )
}