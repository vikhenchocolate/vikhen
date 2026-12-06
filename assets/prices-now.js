(() => {
    const currency = window.VikhenCurrency;
    const settings = window.VikhenPricingConfig;
    const math = window.VikhenPriceMath;
    const button = document.getElementById('refresh');
    const discountModel = document.getElementById('discount-model');
    const discountPercent = document.getElementById('discount-percent');
    const presets = document.querySelectorAll('[data-discount]');
    function renderDiscount() {
        const base = currency.productPriceToUah(settings.prices[discountModel.value]);
        const percent = Number(discountPercent.value);
        const valid = discountPercent.value.trim() !== '' && Number.isFinite(percent) &&
            percent >= 0 && percent <= 100 && discountPercent.validity.valid;
        const money = value => value.toLocaleString('uk-UA', {maximumFractionDigits:2}) + ' грн';
        document.getElementById('discount-base').textContent = money(base);
        document.getElementById('discount-error').textContent = valid ? '' : 'Введіть знижку від 0 до 100%.';
        discountPercent.setAttribute('aria-invalid', String(!valid));
        presets.forEach(button => button.setAttribute('aria-pressed', String(valid && Number(button.dataset.discount) === percent)));
        if (!valid) {
            document.getElementById('discount-saving').textContent = '—';
            document.getElementById('discount-total').textContent = '—';
            return;
        }
        const baseCents = Math.round(base * 100);
        const savingCents = Math.round(baseCents * percent / 100);
        document.getElementById('discount-saving').textContent = money(savingCents / 100);
        document.getElementById('discount-total').textContent = money((baseCents - savingCents) / 100);
    }
    discountModel.addEventListener('change', renderDiscount);
    discountPercent.addEventListener('input', renderDiscount);
    presets.forEach(button => button.addEventListener('click', () => {
        discountPercent.value = button.dataset.discount;
        renderDiscount();
    }));
    function render() {
        const now = new Date();
        const week = math.weekInfo(now);
        document.getElementById('week').textContent = 'Тиждень ' + week.week + ' · ' + (week.odd ? 'непарний' : 'парний');
        for (const model of ['Alisa','Mira','Exclusive']) {
            const node = document.getElementById(model);
            node.textContent = currency.productPriceToUah(settings.prices[model]).toLocaleString('uk-UA', {maximumFractionDigits:2});
            const unit = document.createElement('span');
            unit.textContent = '₴';
            node.append(unit);
        }
        renderDiscount();
        const uah = settings.priceCurrency === 'UAH';
        const state = currency.getStatus();
        document.getElementById('rate').textContent = uah ? 'Фіксовані ціни у гривнях'
            : '1 USD = ' + currency.getRate().toLocaleString('uk-UA', {maximumFractionDigits:6}) + ' грн';
        const adjustment = math.weeklyAdjustment(settings.weekly,now);
        document.getElementById('adjustment').textContent = uah ? ''
            : (settings.weekly ? 'Поправка цього тижня ' + (adjustment > 0 ? '+' : '') + adjustment + ' $ · ' : '') + 'Округлення до ' + settings.roundStep + ' грн';
        const messages = {
            fixed:'Суми встановлено вручну.',
            manual:'Застосовано ваш фіксований курс.',
            cached:'Застосовано збережений курс, чинний до 6 годин.',
            live:'Курс отримано з ExchangeRate-API.',
            fallback:'Застосовано резервний курс. Актуальний курс не підтверджений.'
        };
        document.getElementById('status').textContent = messages[state.source];
        document.getElementById('updated').textContent = state.updatedAt
            ? 'Курс отримано ' + new Date(state.updatedAt).toLocaleString('uk-UA',{timeZone:'Europe/Kyiv'})
            : 'Розраховано ' + now.toLocaleString('uk-UA',{timeZone:'Europe/Kyiv'});
    }
    button.addEventListener('click', async () => {
        button.disabled = true;
        button.textContent = 'Оновлення…';
        try { await currency.refresh(); }
        finally {
            render();
            button.disabled = false;
            button.textContent = 'Оновити ціни';
        }
    });
    document.addEventListener('vikhen:currency-ready',render);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
    setInterval(render,60000);
    render();
})();
