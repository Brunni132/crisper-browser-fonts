// TODO: Add a keyboard shortcut maybe.
let styleElement = undefined

function addCssToPage(head, css) {
    if (!head) return
    if (styleElement) styleElement.remove()
    if (!css) return

    // createElementNS so that it also works in non-HTML documents (ex. SVG files)
    styleElement = document.createElementNS('http://www.w3.org/1999/xhtml', 'style')
    // Dark Reader skips style elements with this class (meant for Stylus user styles), so it won't recolour our text-shadow
    styleElement.classList.add('stylus')
    styleElement.appendChild(document.createTextNode(css))
    head.appendChild(styleElement)
}

function init() {
    // Some documents never get a <head> (ex. SVG files), use the root element instead
    const head = document.head || document.getElementsByTagName('head')[0] || document.documentElement
    function getAndApplyStorage() {
        readSettings(storageContents => addCssToPage(head, getPageWideStyle(storageContents)))
    }

    getAndApplyStorage()
    chrome.storage.onChanged.addListener((changedContents) => {
        getAndApplyStorage()
    })

    // When the extension is disabled, reloaded or uninstalled, chrome.runtime.id disappears: remove our CSS
    const cleanupInterval = setInterval(() => {
        if (!chrome.runtime?.id) {
            clearInterval(cleanupInterval)
            addCssToPage(head, undefined)
        }
    }, 1000)
}

// Cleaner, but needs the whole body to load to be applied
// window.onload = function () {
//     window.onload = undefined
//     init()
// }

// Applies immediately
let interval = setInterval(() => {
    // Stop waiting for the <head> once the document is parsed, it may never come
    if ((document.head || document.readyState !== 'loading') && interval) {
        clearInterval(interval)
        interval = undefined
        init()
    }
}, 20)
