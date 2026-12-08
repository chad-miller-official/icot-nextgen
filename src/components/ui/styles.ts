import {css} from "lit";

export const DRAG_STYLE = css`
  .draggable {
    touch-action: none;
    user-select: none;
  }`

export const EXTENDED_UI_STYLE = css`
  button.tool-button {
    align-items: center;
    background: transparent;
    border: 1px solid transparent;
    display: flex;
    gap: 8px;
    justify-content: center;
    margin-top: 1px;
    min-height: 0;
    min-width: 0;
    padding: 1px 4px;

    &:focus {
      outline: none;
    }

    &:not([disabled]) {
      &:hover {
        background: #f3f4f7 none;
        box-shadow: inset 0 -6px 6px -7px rgba(0, 0, 0, 0.4);
        border: 1px solid #cecec3;
        outline: none;
      }
    }

    &.active, &.active:hover {
      background: #ffffff none;
      border: 1px solid #7a98af;
    }

    &.active:hover {
      box-shadow: inset 0 -6px 6px -7px rgba(0, 0, 0, 0.4);
    }

    &:not([disabled]):active, &.active:active {
      background: #E6EAD8 none;
      border: 1px solid #A1A192;
      color: #ffffff;
    }

    &[disabled] > img {
      filter: grayscale(1);
      opacity: 0.5;
    }

    * {
      user-select: none;
    }
  }

  div.divider {
    background-color: #ccc8b6;
    height: 85%;
    margin: 2px;
    width: 1px;
  }

  li.menu {
    list-style-type: none;
    padding: 4px 9px;

    &:hover {
      background-color: #316ac5;
      color: #ffffff;
    }

    &.active {
      background-color: #316ac5;
      color: #ffffff;

      & > .menu-items {
        display: block;
      }
    }
  }

  ul.menu-items {
    background-color: #ffffff;
    border: 1px solid #808080;
    color: #000000;
    display: none;
    filter: drop-shadow(3px 2px 2px #00000070);
    padding: 0;
    position: absolute;
    width: max-content;

    .bold {
      font-weight: bold;
    }

    .menu-item {
      display: flex;
      justify-content: space-between;
      list-style-type: none;
      margin: 1px;
      padding: 4px calc(7px + 1ch);

      &:hover {
        background-color: #316AC5;
        color: #ffffff;
      }

      &.disabled {
        color: #808080;
      }

      &.selected {
        padding-left: 1ch;

        &::before {
          content: url('/img/check.png');
        }

        &.radio::before {
          content: "\\25CF";
        }
      }

      &.menu {
        padding-right: 1ch;

        &::after {
          align-items: center;
          content: "\\25B6";
          display: flex;
          font-size: 6pt;
          margin-left: 4px;
        }

        &:hover > .menu-items {
          display: block;
          left: calc(100% + 5px);
          margin-top: -4px;
        }
      }

      & > span {
        display: flex;
        gap: 4ch;
        justify-content: space-between;
        margin: 0 1ch;
        width: 100%;

        &[data-command]::after {
          content: attr(data-command);
        }

        &[data-icon]::before {
          content: var(--icon);
        }
      }
    }

    .with-icon {
      padding: 2px;

      & > span {
        align-items: center;
        gap: 1ch;
        justify-content: start;
        margin: 0 2px;
      }
    }

    hr {
      color: #808080;
      margin: 0 4px;
    }
  }`

export const OLD_UI_STYLE = css`
  .button-group.old-style {
    align-items: center;
    display: flex;
  }

  button.old-style {
    align-items: center;
    background: #ece9d8;
    border-bottom: 2px solid #716f64;
    border-left: 2px solid #ffffff;
    border-right: 2px solid #716f64;
    border-top: 2px solid #ffffff;
    border-radius: 0;
    display: flex;
    height: 24px;
    justify-content: center;
    min-height: 0;
    min-width: 0;
    padding: 0;
    width: 24px;

    &[disabled] img {
      opacity: 0.3;
    }

    &:focus {
      border-bottom: 2px solid #716f64;
      border-left: 2px solid #ffffff;
      border-right: 2px solid #716f64;
      border-top: 2px solid #ffffff;
      box-shadow: none;
      outline: none;
    }

    &:hover {
      box-shadow: none;
    }

    &:not([disabled]):active {
      border-bottom: 2px solid #ffffff;
      border-left: 2px solid #716f64;
      border-right: 2px solid #ffffff;
      border-top: 2px solid #716f64;

      > * {
        padding: 2px 0 0 2px;
      }
    }

    &.small {
      align-self: start;
      height: fit-content;
      padding: 3px;
      width: fit-content;

      &:not([disabled]):active * {
        padding: 0;
      }
    }
  }

  .embossed {
    &.deep {
      border-bottom: 2px solid #f1efe2;
      border-left: 2px solid #716f64;
      border-right: 2px solid #f1efe2;
      border-top: 2px solid #716f64;
    }

    &.shallow {
      border-bottom: 1px solid #ffffff;
      border-left: 1px solid #aca899;
      border-right: 1px solid #ffffff;
      border-top: 1px solid #aca899;
    }
  }`