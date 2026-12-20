const DEFAULT_OPTIONS = {
    type: 'shadow',
    color: '0',
    strength: '1.00',
    stroke: '0',
    // Separate shadow parameters used when the system is in dark mode (the type is shared by both modes)
    dark: {
        color: '192',
        strength: '0.80',
        stroke: '0',
    },
}

function makeStroke(width, color, alpha) {
    return `0px 0px ${width}px rgba(${color},${color},${color},${alpha})`
}

function getModifiedStyle({ type, color, strength, stroke }) {
    // const css = '* {-webkit-font-smoothing: none !important}'
    // const css = '* {-webkit-font-smoothing: none !important; text-rendering: optimizeSpeed;}'
    // const css = '* {text-shadow: 0px 0px 0.0px rgba(80,80,80,1) !important}'
    // const css = '* {text-shadow: 0px 0px 0.0px rgba(0,0,0,1) !important}'
    switch (type) {
        case 'jagged':
            return '-webkit-font-smoothing: none !important'
        case 'shadow': {
            // Optional outline around each glyph, mixed with the shadow
            const textStroke = stroke > 0 ? `; -webkit-text-stroke: ${parseFloat(stroke).toFixed(2)}px rgba(${color},${color},${color},1) !important` : ''
            if (strength >= 1.53) {
                const a = parseFloat((strength - 1.5) * 2).toFixed(2)
                return `text-shadow: ${makeStroke(0, color, 1)}, ${makeStroke(0, color, 1)}, ${makeStroke(0, color, a)} !important${textStroke}`
            } else if (strength >= 1.23) {
                const a = parseFloat((strength - 1) * 2).toFixed(2)
                return `text-shadow: ${makeStroke(0, color, 1)}, ${makeStroke(0, color, a)} !important${textStroke}`
            } else if (strength >= 1.03) {
                const width = parseFloat(strength - 1).toFixed(2)
                return `text-shadow: ${makeStroke(width, color, 1)} !important${textStroke}`
            } else {
                const a = parseFloat(strength).toFixed(2)
                return `text-shadow: ${makeStroke(0, color, a)} !important${textStroke}`
            }
        }
    }
    return undefined
}

// Parameters for the given mode ('light' or 'dark'): the type is shared, the rest is per mode
function getModeParams(settings, mode) {
    return mode === 'dark' ? { ...settings.dark, type: settings.type } : settings
}

function getPageWideStyle(settings) {
    const lightCss = getModifiedStyle(getModeParams(settings, 'light'))
    const darkCss = getModifiedStyle(getModeParams(settings, 'dark'))
    let css = ''
    if (lightCss) css += `@media (prefers-color-scheme: light) {* {${lightCss}}}\n`
    if (darkCss) css += `@media (prefers-color-scheme: dark) {* {${darkCss}}}\n`
    return css || undefined
}

function readSettings(cb) {
    chrome.storage.local.get(DEFAULT_OPTIONS, cb)
}