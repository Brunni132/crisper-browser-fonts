window.onload = function() {
    window.onload = undefined
    let settings = undefined
    // Which set of parameters the UI edits: 'light' or 'dark'. Starts with the current system mode.
    let mode = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
    const elements = {
        mode: {
            light: document.getElementById('mode-light'),
            dark: document.getElementById('mode-dark'),
        },
        type: {
            off: document.getElementById('type-off'),
            jagged: document.getElementById('type-jagged'),
            shadow: document.getElementById('type-shadow'),
        },
        color: {
            0: document.getElementById('color-0'),
            80: document.getElementById('color-80'),
            128: document.getElementById('color-128'),
            192: document.getElementById('color-192'),
            255: document.getElementById('color-255'),
        },
        strength: {
            slider: document.getElementById('strength'),
            display: document.getElementById('strength-value'),
        },
        stroke: {
            slider: document.getElementById('stroke'),
            display: document.getElementById('stroke-value'),
        },
        shadowOptions: {
            container: document.getElementById('type-shadow-options'),
        },
        sampleText: {
            container: document.getElementById('sample-text'),
            size: document.getElementById('sample-text-size'),
            sizeDisplay: document.getElementById('sample-text-size-value'),
        },
    }

    // The parameters currently being edited (type is shared by both modes)
    function current() {
        return getModeParams(settings, mode)
    }

    function set(name, value) {
        if (name === 'type' || mode === 'light') settings[name] = value
        else settings.dark[name] = value
        chrome.storage.local.set(settings)
        updateUi()
    }

    function updateUi() {
        const params = current()
        Object.keys(elements.mode).forEach(k => elements.mode[k].checked = mode === k)
        Object.keys(elements.type).forEach(k => elements.type[k].checked = params.type === k)
        Object.keys(elements.color).forEach(k => elements.color[k].checked = params.color === k)
        elements.strength.slider.value = params.strength
        elements.strength.display.textContent = parseFloat(params.strength).toFixed(1);
        elements.stroke.slider.value = params.stroke
        elements.stroke.display.textContent = parseFloat(params.stroke).toFixed(2);
        elements.shadowOptions.container.style.display = params.type === 'shadow' ? 'block' : 'none';
        elements.sampleText.container.className = `sample-text sample-${mode}`;
        elements.sampleText.container.style = `${getModifiedStyle(params)}; font-size: ${elements.sampleText.size.value}%;`;
        elements.sampleText.sizeDisplay.textContent = elements.sampleText.size.value.toString() + '%';
    }

    // This hack is to force Chrome to redraw the sample text container, else it might remain in black/white rendering because of the hardware accelerated CSS properties (blur, etc.)
    setInterval(() => {
        const backgroundColor = window.getComputedStyle(elements.sampleText.container, null).getPropertyValue('background-color')
        if (elements.sampleText.container.style.backgroundColor) {
            elements.sampleText.container.style.backgroundColor = '';
        } else {
            elements.sampleText.container.style.backgroundColor = backgroundColor;
        }
    }, 1000);

    readSettings(storageContents => {
        settings = storageContents;
        updateUi();

        // Focus on the current selected type by default
        Object.keys(elements.type).forEach(k => {
            if (settings.type === k) {
                elements.type[k].focus()
            }
        })

        Object.keys(elements.mode).forEach(k => {
            elements.mode[k].oninput = () => {
                mode = k
                updateUi()
            }
        })

        Object.keys(elements.type).forEach(k => {
            elements.type[k].oninput = () => set('type', k)
        })

        Object.keys(elements.color).forEach(k => {
            elements.color[k].oninput = () => set('color', k)
        })

        elements.strength.slider.oninput = (e) => set('strength', e.target.value);
        elements.stroke.slider.oninput = (e) => set('stroke', e.target.value);
        elements.sampleText.size.oninput = () => updateUi();
    })
}
