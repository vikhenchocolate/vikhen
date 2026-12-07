console.log("Скрипт VIKHEN ініціалізується...");

// Базові ціни картин у доларах США
const PRICES_USD = {
    "Картина з рамкою 'Alisa'": window.VikhenPricingConfig.prices.Alisa,
    "Картина з рамкою 'Mira'": window.VikhenPricingConfig.prices.Mira,
    "Картина ексклюзивна": window.VikhenPricingConfig.prices.Exclusive
};

document.addEventListener('DOMContentLoaded', function() {
    console.log("DOM повністю завантажено.");
    
    const form = document.getElementById('productionForm');
    const addBtn = document.getElementById('add-product-btn');
    const container = document.getElementById('productsContainer');
    const messageDiv = document.getElementById('formMessage');
    
    if (!form) {
        console.error("Помилка: елемент #productionForm не знайдено на сторінці!");
        return;
    }

    const currency = window.VikhenCurrency;
    let isSubmitting = false;
    const fittingDrafts = new WeakMap();

    function getItemPrice(type) {
        return currency.productPriceToUah(PRICES_USD[type] ?? 0);
    }

    // Перевірка, чи заповнені всі обов'язкові поля в конкретному блоці
    function isBlockValid(block) {
        if (!block) return true;
        const type = block.querySelector('.product-type')?.value;
        const color = block.querySelector('.product-color')?.value;
        const flavor = block.querySelector('.product-flavor')?.value;
        return Boolean(type && color && flavor);
    }

    // Функція зміни кольору та стану кнопки "Додати картину"
    function updateAddButtonState() {
        if (!addBtn) return;
        const blocks = container.querySelectorAll('.product-selection');
        const lastBlock = blocks[blocks.length - 1];
        
        if (isBlockValid(lastBlock)) {
            addBtn.disabled = false;
            addBtn.style.backgroundColor = ''; 
            addBtn.style.color = '';
            addBtn.style.cursor = 'pointer';
            addBtn.style.opacity = '1';
        } else {
            addBtn.disabled = true;
            addBtn.style.backgroundColor = '#d3d3d3'; 
            addBtn.style.color = '#7a7a7a';
            addBtn.style.cursor = 'not-allowed';
            addBtn.style.opacity = '0.7';
        }
    }
    
    window.updateAddButtonState = updateAddButtonState;

    // Функція підрахунку загальної суми
    function calculateTotal() {
        let total = 0;
        const productBlocks = document.querySelectorAll('#productsContainer .product-selection');
        
        productBlocks.forEach(block => {
            const type = block.querySelector('.product-type')?.value;
            total += getItemPrice(type);
        });

        const totalDisplay = document.getElementById('totalPriceValue');
        if (totalDisplay) {
            totalDisplay.innerText = currency.formatUah(total);
        }
        
        return total;
    }

    window.calculateTotal = calculateTotal;
    document.addEventListener('vikhen:currency-ready', calculateTotal);

    // Оновлення суми та стану кнопки при зміні полів
    if (container) {
        container.addEventListener('change', function() {
            const blocks = container.querySelectorAll('.product-selection');
            const lastBlock = blocks[blocks.length - 1];
            if (isBlockValid(lastBlock) && messageDiv && messageDiv.innerText.includes('обов’язкові поля')) {
                messageDiv.style.display = 'none';
            }
            calculateTotal();
            updateAddButtonState();
        });
    }

    // Динамічне додавання нової картини
    if (addBtn && container) {
        addBtn.addEventListener('click', function(e) {
            e.preventDefault();
            
            const blocks = container.querySelectorAll('.product-selection');
            const lastBlock = blocks[blocks.length - 1];
            
            if (lastBlock && !isBlockValid(lastBlock)) {
                if (messageDiv) {
                    messageDiv.style.display = 'block';
                    messageDiv.style.color = 'red';
                    messageDiv.innerText = 'Будь ласка, заповніть обов’язкові поля поточної картини (тип, колір та смак шоколаду), перш ніж додавати наступну!';
                }
                
                const emptySelect = Array.from(lastBlock.querySelectorAll('select[required]')).find(select => !select.value);
                if (emptySelect) {
                    emptySelect.reportValidity();
                    emptySelect.focus();
                }
                return;
            }
            
            if (messageDiv) {
                messageDiv.style.display = 'none';
            }

            appendProduct();
            calculateTotal();
            updateAddButtonState();
        });
    }

    function appendProduct() {
        const itemCount = container.querySelectorAll('.product-selection').length + 1;

        const newItem = document.createElement('div');
        newItem.className = 'product-selection';
        newItem.setAttribute('data-item', itemCount);
        
        newItem.innerHTML = `
            <div class="second-item-header">
                <h4>Картина №${itemCount}</h4>
                <button type="button" class="btn-remove" onclick="removeProductBlock(this)">✖ Видалити</button>
            </div>
            <select class="product-type" aria-label="Тип картини" required>
                <option value="" disabled selected>Оберіть картину *</option>
                <option value="Картина з рамкою 'Alisa'">Картина з рамкою 'Alisa'</option>
                <option value="Картина з рамкою 'Mira'">Картина з рамкою 'Mira'</option>
                <option value="Картина ексклюзивна">Ексклюзивна картина</option>
            </select>
            <select class="product-color" aria-label="Колір рамки" required>
                <option value="" disabled selected>Оберіть колір рамки *</option>
                <option value="Золотий">Золотий</option>
                <option value="Срібний">Срібний</option>
                <option value="Бронзовий">Бронзовий</option>
                <option value="Фіолетовий">Фіолетовий</option>
                <option value="Аквамарин">Аквамарин</option>
                <option value="Рожевий">Рожевий</option>
                <option value="Зелений">Зелена</option>
                <option value="Синій">Синій</option>
            </select>
            <select class="product-flavor" aria-label="Вид шоколаду" required>
                <option value="" disabled selected>Оберіть шоколад *</option>
                <option value="Молочний">Молочний</option>
                <option value="Чорний">Чорний</option>
            </select>
            <input type="text" class="product-inscription" aria-label="Напис на картині" placeholder="Додати напис (необов'язково)">
            <div style="margin-top: 4px;">
                <label style="font-size: 13px; color: var(--muted); display: block; margin-bottom: 4px;">Фото для картини (необов'язково)</label>
                <input type="file" class="product-photo" aria-label="Фото для картини" accept="image/*">
            </div>
        `;

        container.appendChild(newItem);
        return newItem;
    }

    const gallery = document.getElementById('frame-gallery');
    if (gallery?.showModal) {
        const viewer = gallery.querySelector('iframe');
        const notice = gallery.querySelector('.gallery-notice');
        const typeByFamily = {
            Alisa: "Картина з рамкою 'Alisa'",
            Mira: "Картина з рамкою 'Mira'",
            Exclusive: 'Картина ексклюзивна'
        };
        const colors = ['Золотий', 'Срібний', 'Бронзовий', 'Фіолетовий',
            'Аквамарин', 'Рожевий', 'Зелений', 'Синій'];
        const localFile = location.protocol === 'file:';
        let opener;
        let appliedBlock;
        let fittingPort;

        viewer.addEventListener('load', () => {
            if (!gallery.open || !viewer.hasAttribute('src')) return;
            fittingPort?.close();
            const channel = new MessageChannel();
            fittingPort = channel.port1;
            fittingPort.onmessage = event => applyFitting(event.data);
            viewer.contentWindow.postMessage({ type: 'vikhen-fitting-connect' },
                localFile ? '*' : location.origin, [channel.port2]);
        });

        for (const link of document.querySelectorAll('.frame-gallery-link')) {
            link.addEventListener('click', event => {
                if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
                event.preventDefault();
                if (isSubmitting || gallery.open) return;
                opener = link;
                const url = new URL(link.href);
                url.searchParams.set('fitting', '4');
                viewer.src = url.href;
                notice.open = true;
                gallery.showModal();
            });
        }

        gallery.addEventListener('close', () => {
            fittingPort?.close();
            fittingPort = null;
            viewer.removeAttribute('src');
            if (appliedBlock) {
                appliedBlock.scrollIntoView({ block: 'center' });
                appliedBlock.querySelector('.product-flavor').focus({ preventScroll: true });
                appliedBlock = null;
            } else {
                opener?.focus();
            }
        });

        function applyFitting(message) {
            if (!gallery.open || !fittingPort || message?.type !== 'vikhen-fitting-apply') return;
            const { family, frame, name, mimeType, photoBytes, previewBytes } = message;
            if (!Object.hasOwn(typeByFamily, family) || !Number.isInteger(frame) || !colors[frame]
                || typeof name !== 'string' || typeof mimeType !== 'string'
                || !(photoBytes instanceof ArrayBuffer) || !photoBytes.byteLength
                || !(previewBytes instanceof ArrayBuffer) || !previewBytes.byteLength) {
                fittingPort.postMessage({ accepted: false });
                return;
            }
            const file = new File([photoBytes], name, { type: mimeType });
            const preview = new Blob([previewBytes], { type: 'image/png' });

            const emptyBlock = Array.from(container.querySelectorAll('.product-selection')).find(block =>
                !fittingDrafts.has(block) && Array.from(block.querySelectorAll('input, select')).every(field => !field.value)
            );
            const block = emptyBlock ?? appendProduct();
            block.querySelector('.product-type').value = typeByFamily[family];
            block.querySelector('.product-color').value = colors[frame];

            const fitting = document.createElement('div');
            fitting.className = 'product-fitting';
            const label = document.createElement('span');
            label.textContent = 'Фото з примірки: ' + file.name;
            const image = document.createElement('img');
            image.alt = 'Макет із примірки фото';
            const url = URL.createObjectURL(preview);
            image.src = url;
            const remove = document.createElement('button');
            remove.type = 'button';
            remove.className = 'btn-remove product-fitting-remove';
            remove.textContent = 'Прибрати фото з примірки';
            fitting.append(label, image, remove);
            block.querySelector('.product-photo').parentElement.after(fitting);
            fittingDrafts.set(block, { file, preview, url, fitting, image });
            remove.addEventListener('click', () => {
                clearFitting(block);
                block.querySelector('.product-photo').focus();
            });

            calculateTotal();
            updateAddButtonState();
            messageDiv.style.display = 'block';
            messageDiv.style.color = 'green';
            messageDiv.textContent = 'Фото й рамку додано до заявки. Оберіть шоколад і заповніть контактні дані.';
            fittingPort.postMessage({ accepted: true });
            appliedBlock = block;
            gallery.close();
        }
    }

    function clearFitting(block) {
        const draft = fittingDrafts.get(block);
        if (draft.preview) URL.revokeObjectURL(draft.url);
        draft.fitting.remove();
        fittingDrafts.delete(block);
    }

    container.addEventListener('change', event => {
        const block = event.target.closest('.product-selection');
        const draft = fittingDrafts.get(block);
        if (!draft) return;
        if (event.target.matches('.product-photo')) {
            clearFitting(block);
        } else if (draft.preview && event.target.matches('.product-type,.product-color')) {
            URL.revokeObjectURL(draft.url);
            draft.image.remove();
            draft.preview = null;
        }
    });

    // Release preview URLs after removing a product or resetting a submitted order.
    new MutationObserver(records => {
        for (const record of records) {
            for (const node of record.removedNodes) {
                const draft = fittingDrafts.get(node);
                if (draft?.preview) URL.revokeObjectURL(draft.url);
                fittingDrafts.delete(node);
            }
        }
    }).observe(container, { childList: true });


    function createMissingPhoto() {
        const canvas = document.createElement('canvas');
        canvas.width = 640;
        canvas.height = 360;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#29231e';
        ctx.font = 'bold 42px Arial, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('НЕ ЗАВАНТАЖЕНО', canvas.width / 2, canvas.height / 2);
        return new Promise((resolve, reject) => {
            canvas.toBlob(image => {
                if (image?.type === 'image/jpeg') resolve(image);
                else reject(new Error('Could not generate the missing photo attachment'));
            }, 'image/jpeg');
        });
    }

    // Обробка відправки форми
    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        e.stopPropagation();

        if (isSubmitting) return;

        const submitBtn = document.getElementById('submitBtn');
        const name = document.getElementById('clientName').value.trim();
        const rawPhone = document.getElementById('clientPhone').value.trim();
        const commentInput = document.getElementById('clientComment');
        const comment = commentInput ? commentInput.value.trim() : '';

        if (!name || !/^\d{9}$/.test(rawPhone)) {
            if (messageDiv) {
                messageDiv.style.display = 'block';
                messageDiv.style.color = 'red';
                messageDiv.innerText = 'Введіть ім’я та повний номер телефону (9 цифр після +380)!';
            }
            return;
        }

        const productBlocks = document.querySelectorAll('#productsContainer .product-selection');
        let isValid = true;

        productBlocks.forEach((block) => {
            if (!isBlockValid(block)) {
                isValid = false;
            }
        });

        if (!isValid) {
            if (messageDiv) {
                messageDiv.style.display = 'block';
                messageDiv.style.color = 'red';
                messageDiv.innerText = 'Будь ласка, заповніть усі обов’язкові поля для всіх доданих картин (картина, колір та смак шоколаду)!';
            }
            return;
        }

        isSubmitting = true;
        if (submitBtn) {
            submitBtn.innerText = 'Відправка...';
            submitBtn.disabled = true;
        }

        const fullPhone = '+380' + rawPhone;
        currency.refreshWeek();
        const finalPrice = calculateTotal(); 

        const formData = new FormData();
        formData.append('name', name);
        formData.append('phone', fullPhone);
        formData.append('comment', comment || 'Без коментаря');
        formData.append('date', new Date().toLocaleString('uk-UA'));
        formData.append('totalPrice', `${finalPrice}`);
        formData.append('totalPriceFormatted', currency.formatUah(finalPrice));

        const items = Array.from(productBlocks, (block, index) => {
            const number = index + 1;
            const type = block.querySelector('.product-type').value;
            const color = block.querySelector('.product-color').value;
            const flavor = block.querySelector('.product-flavor').value;
            const inscription = block.querySelector('.product-inscription').value.trim() || 'Без напису';
            const itemPriceNum = PRICES_USD[type] ? getItemPrice(type) : null;
            const price = itemPriceNum !== null ? `${itemPriceNum}` : 'Ціна не вказана';
            const priceFormatted = itemPriceNum !== null ? currency.formatUah(itemPriceNum) : 'Ціна не вказана';
            const fitting = fittingDrafts.get(block);
            const photoFile = block.querySelector('.product-photo').files[0] ?? fitting?.file;

            const photoPlaceholder = !photoFile && productBlocks.length > 1;
            const photo = photoFile ? `Картина_${number}_${photoFile.name}`
                : photoPlaceholder ? `Картина_${number}_не-завантажено.jpg` : null;
            const preview = fitting?.preview ? `Макет_картини_${number}.png` : null;

            return { number, type, color, flavor, inscription, price, priceFormatted, photo, preview, photoPlaceholder,
                photoFile, previewFile: fitting?.preview };
        });

        try {
            const placeholder = items.some(item => item.photoPlaceholder) ? await createMissingPhoto() : null;
            for (const item of items) {
                if (item.photo) formData.append('photos', item.photoFile ?? placeholder, item.photo);
                if (item.preview) formData.append('photos', item.previewFile, item.preview);
            }
        } catch {
            if (messageDiv) {
                messageDiv.style.display = 'block';
                messageDiv.style.color = 'red';
                messageDiv.innerText = 'Не вдалося підготувати вкладення. Спробуйте надіслати заявку ще раз.';
            }
            if (submitBtn) {
                submitBtn.innerText = 'Залишити заявку';
                submitBtn.disabled = false;
            }
            isSubmitting = false;
            return;
        }

        const summary = items.map(item =>
            `${item.number}) ${item.type} | Колір: ${item.color} | Шоколад: ${item.flavor} | Напис: ${item.inscription} | Ціна: ${item.priceFormatted} | Фото: ${item.photoPlaceholder ? 'НЕ ЗАВАНТАЖЕНО' : item.photo ? 'додано' : 'не додано'}`
        );
        formData.append('product', summary.join('\n'));
        formData.append('quantity', items.length);
        const itemDetails = items.map(({ photoFile, previewFile, ...details }) => details);
        formData.append('items', JSON.stringify(itemDetails));

        const webhookUrl = 'https://hook.eu1.make.com/733szm3zjuokrop5n3z1p7on7tr9a947';

        fetch(webhookUrl, {
            method: 'POST',
            body: formData
        })
        .then(response => {
            if (response.ok) {
                if (messageDiv) {
                    messageDiv.style.display = 'block';
                    messageDiv.style.color = 'green';
                    messageDiv.innerText = 'Заявку успішно відправлено!';
                }
                form.reset();
                if (typeof window.gtag === "function") {
                    window.gtag('event', 'conversion', {'send_to': 'AW-18406383658/SbKQCKfHh-ocEKrA7MhE'});
                }
                
                if (container) {
                    container.innerHTML = `
                        <div class="product-selection" data-item="1">
                            <div class="second-item-header">
                                <h4>Картина №1</h4>
                            </div>
                            <select class="product-type" aria-label="Тип картини" required>
                                <option value="" disabled selected>Оберіть картину *</option>
                                <option value="Картина з рамкою 'Alisa'">Картина з рамкою 'Alisa'</option>
                                <option value="Картина з рамкою 'Mira'">Картина з рамкою 'Mira'</option>
                                <option value="Картина ексклюзивна">Ексклюзивна картина</option>
                            </select>
                            <select class="product-color" aria-label="Колір рамки" required>
                                <option value="" disabled selected>Оберіть колір рамки *</option>
                                <option value="Золотий">Золотий</option>
                                <option value="Срібний">Срібний</option>
                                <option value="Бронзовий">Бронзовий</option>
                                <option value="Фіолетовий">Фіолетовий</option>
                                <option value="Аквамарин">Аквамарин</option>
                                <option value="Рожевий">Рожевий</option>
                                <option value="Зелений">Зелена</option>
                                <option value="Синій">Синій</option>
                            </select>
                            <select class="product-flavor" aria-label="Вид шоколаду" required>
                                <option value="" disabled selected>Оберіть шоколад *</option>
                                <option value="Молочний">Молочний</option>
                                <option value="Чорний">Чорний</option>
                            </select>
                            <input type="text" class="product-inscription" aria-label="Напис на картині" placeholder="Додати напис (необов'язково)">
                            <div style="margin-top: 4px;">
                                <label style="font-size: 13px; color: var(--muted); display: block; margin-bottom: 4px;">Фото для картини (необов'язково)</label>
                                <input type="file" class="product-photo" aria-label="Фото для картини" accept="image/*">
                            </div>
                        </div>
                    `;
                }
                calculateTotal();
                updateAddButtonState();
            } else {
                throw new Error('Помилка сервера');
            }
        })
        .catch(error => {
            console.error('Помилка Webhook:', error);
            if (messageDiv) {
                messageDiv.style.display = 'block';
                messageDiv.style.color = 'red';
                messageDiv.innerText = 'Помилка відправки. Спробуйте пізніше або зв’яжіться в Telegram.';
            }
        })
        .finally(() => {
            setTimeout(() => {
                if (submitBtn) {
                    submitBtn.innerText = 'Залишити заявку';
                    submitBtn.disabled = false;
                }
                isSubmitting = false;
            }, 3000);
        });
    });

    calculateTotal();
    updateAddButtonState(); 
});

window.removeProductBlock = function(button) {
    const block = button.closest('.product-selection');
    if (block) {
        block.remove();
        reindexProducts();
        if (typeof window.calculateTotal === 'function') window.calculateTotal();
        if (typeof window.updateAddButtonState === 'function') window.updateAddButtonState();
    }
};

function reindexProducts() {
    const blocks = document.querySelectorAll('#productsContainer .product-selection');
    blocks.forEach((block, index) => {
        const num = index + 1;
        block.setAttribute('data-item', num);
        const header = block.querySelector('.second-item-header h4');
        if (header) {
            header.innerText = `Картина №${num}`;
        }
    });
}
