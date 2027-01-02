# Disable Ygana on a site

1. Open a page on the site you want to pause.
2. Click the Ygana toolbar button to open the popup. A persistent site row above the **Reading** and **Vocabulary** tabs shows **Current site**, the exact hostname, a switch labelled `Enable Ygana on this site`, its status, and the hint **Applies to this hostname only. Changes update open tabs.** The row stays visible on both tabs. Turn the switch off: the status changes to off, the badge changes to `OFF`, and furigana Ygana added disappears immediately without reloading on every open tab for that exact hostname. Badges and titles on those tabs update to `OFF` too.
3. Reload the page or restart your browser if you want; the site stays disabled. While it is disabled, new content added by the page is not annotated either.
4. Open the popup again and turn the switch on to re-enable the site. The status changes to on, the badge changes to `ON`, every open tab for that hostname is annotated immediately without reloading, and later page changes are annotated too.

On unsupported non-`http`/`https` pages the row shows an explanation instead of the switch, and if the current tab or stored setting cannot be read the row shows **Try again**; a failed save restores the switch and announces that the saved setting is unchanged. The **Reading** and **Vocabulary** tabs stay usable in those states.

The setting applies only to the exact hostname. Disabling `github.com` does not disable `gist.github.com` or another subdomain, and tabs on other hostnames stay unchanged.
