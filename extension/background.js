// A click on the icon opens the panel, and lets it read that one page. Nothing runs before a click.
chrome.action.onClicked.addListener(tab => { chrome.sidePanel.open({ tabId: tab.id }); chrome.runtime.sendMessage({ clicked: tab.id }).catch(() => {}); });
