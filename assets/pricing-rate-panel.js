(() => {
    'use strict';
    const endpoint = 'https://open.er-api.com/v6/latest/USD';
    const cacheKey = 'vikhen_usd_rate_v1';
    const ttl = 6 * 60 * 60 * 1000;
    const rateLabel = document.getElementById('liveRate');
    const dateLabel = document.getElementById('rateDate');
    const status = document.getElementById('rateState');
    const button = document.getElementById('refreshRate');
    const rateMode = document.getElementById('rateMode');
    const manualRate = document.getElementById('rate');
    let latest = null;
    const format = value => value.toLocaleString('uk-UA', {minimumFractionDigits: 2, maximumFractionDigits: 8});
    const date = value => new Date(value).toLocaleString('uk-UA', {timeZone: 'Europe/Kyiv'});

    function valid(record) {
        return record && Number.isFinite(record.rate) && record.rate > 0 &&
            Number.isFinite(record.timestamp) && record.timestamp <= Date.now() &&
            Date.now() - record.timestamp < ttl;
    }

    function showEffective() {
        if (document.getElementById('priceCurrency').value === 'UAH') {
            document.getElementById('effectiveRate').textContent = 'Ціни задані вручну у гривнях. Курс показано для довідки.';
            return;
        }
        const manual = rateMode.value === 'manual';
        const useLive = !manual && valid(latest);
        const rate = useLive ? latest.rate : Number(manualRate.value);
        const label = manual ? 'Фіксований курс' : useLive ? 'Автоматичний курс' : 'Резервний курс';
        document.getElementById('effectiveRate').textContent = Number.isFinite(rate) && rate > 0
            ? label + ' для розрахунку — ' + format(rate) + ' грн за $1.'
            : 'Введіть коректний фіксований або резервний курс.';
    }

    window.VikhenRatePanel = {getRate: () => valid(latest) ? latest.rate : null};
    function showRate() {
        if (latest) {
            rateLabel.textContent = '1 USD = ' + format(latest.rate) + ' грн';
            dateLabel.textContent = latest.sourceUpdated
                ? 'Дані джерела станом на ' + date(latest.sourceUpdated)
                : 'Курс отримано ' + date(latest.timestamp);
        }
        showEffective();
        document.dispatchEvent(new Event("vikhen:rate-panel-updated"));
    }

    async function refresh() {
        if (button.disabled) return;
        button.disabled = true;
        status.textContent = 'Отримую свіжі дані…';
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5000);
        try {
            const response = await fetch(endpoint, {signal: controller.signal, cache: 'no-store'});
            if (!response.ok) throw new Error('Rate request failed');
            const data = await response.json();
            const rate = Number(data.rates?.UAH);
            if (!Number.isFinite(rate) || rate <= 0) throw new Error('Invalid rate');
            latest = {rate, timestamp: Date.now()};
            if (Number.isFinite(data.time_last_update_unix) && data.time_last_update_unix > 0) {
                latest.sourceUpdated = data.time_last_update_unix * 1000;
            }
            try { localStorage.setItem(cacheKey, JSON.stringify(latest)); } catch (_) {}
            status.textContent = 'Перевірено ' + date(latest.timestamp) + '.';
        } catch (_) {
            if (!latest) {
                rateLabel.textContent = 'Курс недоступний';
                dateLabel.textContent = '';
            }
            status.textContent = valid(latest)
                ? 'Оновлення недоступне. Показано збережений курс.'
                : 'Не вдалося отримати свіжий курс. Спробуйте оновити пізніше.';
        } finally {
            clearTimeout(timeout);
            button.disabled = false;
            showRate();
        }
    }

    try {
        const cached = JSON.parse(localStorage.getItem(cacheKey));
        if (valid(cached)) latest = cached;
    } catch (_) {}
    document.getElementById('priceCurrency').addEventListener('change', showEffective);
    rateMode.addEventListener('change', showEffective);
    manualRate.addEventListener('input', showEffective);
    button.addEventListener('click', refresh);
    showRate();
    refresh();
})();
