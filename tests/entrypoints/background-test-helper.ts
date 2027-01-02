import { fakeBrowser } from "wxt/testing/fake-browser";

export function installBackgroundListeners(): void {
  Object.defineProperty(fakeBrowser.commands, "onCommand", {
    configurable: true,
    value: { addListener() {} },
  });
}
