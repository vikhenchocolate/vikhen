(() => {
    const container = document.getElementById('productsContainer');
    const dialog = document.getElementById('order-editor');
    if (!container || !dialog) return;

    const editor = dialog.querySelector('iframe');
    const drafts = new WeakMap();
    const typeByFamily = {
        Alisa: "Картина з рамкою 'Alisa'",
        Mira: "Картина з рамкою 'Mira'",
        Exclusive: 'Картина ексклюзивна'
    };
    const colorValues = ['Золотий', 'Срібний', 'Бронзовий', 'Фіолетовий',
        'Аквамарин', 'Рожевий', 'Зелений', 'Синій'];
    const localFile = location.protocol === 'file:';
    const targetOrigin = localFile ? '*' : location.origin;
    const isEditorOrigin = origin => localFile
        ? origin === 'null' || origin === 'file://'
        : origin === location.origin;
    let active = null;

    window.VikhenOrderEditor = { getDraft: block => drafts.get(block) };
    const field = (block, name) => block.querySelector('.product-' + name);

    function updatePreview(block, draft) {
        const image = field(block, 'layout-preview');
        if (image.hasAttribute('src')) URL.revokeObjectURL(image.src);
        if (draft?.preview) image.src = URL.createObjectURL(draft.preview);
        else image.removeAttribute('src');
        image.hidden = !draft?.preview;
        field(block, 'layout-open').textContent = draft?.preview ? 'Редагувати макет' : 'Створити макет';
    }

    container.addEventListener('click', event => {
        const button = event.target.closest('.product-layout-open');
        if (!button) return;
        const block = button.closest('.product-selection');
        const draft = drafts.get(block);
        const model = field(block, 'type').value;
        const family = Object.keys(typeByFamily).find(key => typeByFamily[key] === model) ?? 'Alisa';
        const frame = Math.max(0, colorValues.indexOf(field(block, 'color').value));
        active = { block, button, initial: {
            settings: { ...draft?.settings, family, frame },
            file: field(block, 'photo').files[0] ?? draft?.file,
            caption: field(block, 'inscription').value
        }};
        dialog.showModal();
        editor.src = 'VIKHEN%20mod.html?mode=order';
    });

    container.addEventListener('input', event => {
        if (!event.target.matches('.product-type,.product-color,.product-photo,.product-inscription')) return;
        const block = event.target.closest('.product-selection');
        const draft = drafts.get(block);
        if (!draft) return;
        if (event.target.matches('.product-photo')) {
            draft.file = null;
            draft.settings = null;
        }
        draft.preview = null;
        updatePreview(block, draft);
    });

    // Release preview URLs when an item is removed or a submitted form is reset.
    new MutationObserver(records => {
        for (const record of records) {
            for (const node of record.removedNodes) {
                if (node instanceof Element && node.matches('.product-selection')) updatePreview(node, null);
            }
        }
    }).observe(container, { childList: true });

    dialog.querySelector('.order-editor-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
        const button = active?.button;
        active = null;
        editor.removeAttribute('src');
        button?.focus();
    });

    window.addEventListener('message', event => {
        if (!active || !dialog.open || event.source !== editor.contentWindow || !isEditorOrigin(event.origin)) return;
        const message = event.data;
        if (message?.type === 'vikhen-editor-ready') {
            editor.contentWindow.postMessage({ type: 'vikhen-order-init', ...active.initial }, targetOrigin);
            return;
        }
        if (message?.type === 'vikhen-editor-close') {
            dialog.close();
            return;
        }
        if (message?.type !== 'vikhen-editor-apply' || !active.block.isConnected) return;
        const { settings, file, caption, preview } = message;
        if (!Object.hasOwn(typeByFamily, settings?.family) || !colorValues[settings.frame]
            || !(file instanceof File) || !(preview instanceof Blob) || preview.type !== 'image/png'
            || typeof caption !== 'string') return;
        const { block } = active;
        field(block, 'type').value = typeByFamily[settings.family];
        field(block, 'color').value = colorValues[settings.frame];
        field(block, 'inscription').value = caption;
        field(block, 'photo').value = '';
        drafts.set(block, { settings, file, preview });
        updatePreview(block, drafts.get(block));
        field(block, 'type').dispatchEvent(new Event('change', { bubbles: true }));
        dialog.close();
    });
})();
