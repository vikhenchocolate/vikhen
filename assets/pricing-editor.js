(() => {
    const config = window.VikhenPricingConfig;
    const form = document.getElementById('settings');
    const mode = document.getElementById('priceCurrency');
    const models = ['Alisa', 'Mira', 'Exclusive'];
    const labels = {Alisa:'Alisa', Mira:'Mira', Exclusive:'Ексклюзивна'};
    const drafts = {};
    let previousMode = config.priceCurrency || 'USD';
    mode.value = previousMode;
    for (const key of [...models, 'rateMode', 'rate', 'roundStep', 'weekly']) {
        const field = document.getElementById(key);
        if (key === 'weekly') field.checked = config.weekly;
        else field.value = config.prices[key] ?? config[key];
    }
    function read() {
        return {
            priceCurrency: mode.value,
            prices: Object.fromEntries(models.map(key => [key, Number(document.getElementById(key).value)])),
            rateMode: document.getElementById('rateMode').value,
            rate: Number(document.getElementById('rate').value),
            roundStep: Number(document.getElementById('roundStep').value),
            weekly: document.getElementById('weekly').checked
        };
    }
    function preview() {
        const settings = read();
        const uah = settings.priceCurrency === 'UAH';
        const conversion = document.getElementById('conversion');
        conversion.hidden = uah;
        conversion.disabled = uah;
        document.querySelectorAll('.price-unit').forEach(el => el.textContent = uah ? 'грн' : 'USD');
        for (const key of models) {
            document.getElementById(key).setCustomValidity(!uah && settings.weekly && settings.prices[key] <= 1
                ? 'Для поправки ціна має перевищувати $1.' : '');
        }
        const live = window.VikhenRatePanel?.getRate();
        const useLive = settings.rateMode === 'auto' && Number.isFinite(live);
        const rate = useLive ? live : settings.rate;
        const math = window.VikhenPriceMath;
        const now = new Date();
        const week = math.weekInfo(now);
        document.getElementById('currentWeek').textContent =
            'Зараз ' + week.week + '-й тиждень ' + week.year + ' року — ' +
            (week.odd ? 'непарний' : 'парний') + ' (час Києва).';
        const results = document.getElementById('priceResults');
        results.replaceChildren();
        const format = value => value.toLocaleString('uk-UA', {maximumFractionDigits:2}) + ' грн';
        for (const key of models) {
            const amount = settings.prices[key];
            const valid = amount > 0 && Number.isFinite(amount) &&
                (uah || (Number.isFinite(rate) && rate > 0 && (!settings.weekly || amount > 1)));
            const row = document.createElement('tr');
            const name = document.createElement('th');
            name.scope = 'row';
            name.textContent = labels[key];
            row.append(name);
            for (const odd of [false, true, week.odd]) {
                const cell = document.createElement('td');
                cell.textContent = valid ? format(math.priceForWeek(amount,settings,rate,odd)) : '—';
                row.append(cell);
            }
            results.append(row);
        }
        const adjustment = math.weeklyAdjustment(settings.weekly,now);
        document.getElementById('calculationNote').textContent = uah
            ? 'Фіксовані гривневі ціни однакові щотижня.'
            : 'Курс ' + rate + ' грн/$ (' + (useLive ? 'автоматичний' : settings.rateMode === 'manual' ? 'ручний' : 'резервний') + '). ' +
                (settings.weekly ? 'Парний тиждень −1 $, непарний +1 $. Зараз ' + (adjustment > 0 ? '+' : '') + adjustment + ' $. ' : 'Щотижнева поправка вимкнена. ') +
                'Округлення до ' + settings.roundStep + ' грн.';

    }
    mode.addEventListener('change', () => {
        drafts[previousMode] = Object.fromEntries(models.map(key => [key, document.getElementById(key).value]));
        const next = drafts[mode.value];
        for (const key of models) document.getElementById(key).value = next ? next[key] : '';
        previousMode = mode.value;
        document.getElementById('status').textContent = next ? '' : 'Введіть бажані ціни для кожної моделі.';
        preview();
    });
    setInterval(preview, 60000);
    document.addEventListener('visibilitychange', preview);
    document.addEventListener('vikhen:rate-panel-updated', preview);
    form.addEventListener('change', preview);
    form.addEventListener('input', preview);
    form.addEventListener('submit', event => {
        event.preventDefault();
        preview();
        if (!form.reportValidity()) return;
        const settings = read();
        // Retain valid conversion defaults when saving manual UAH prices.
        if (mode.value === 'UAH') {
            if (!Number.isFinite(settings.rate) || settings.rate <= 0) settings.rate = config.rate;
        }
        const url = URL.createObjectURL(new Blob(['window.VikhenPricingConfig = ' + JSON.stringify(settings, null, 2) + ';' + String.fromCharCode(10)], {type:'text/javascript'}));
        const link = document.createElement('a');
        link.href = url;
        link.download = 'pricing-config.js';
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
        document.getElementById('status').textContent = 'Замініть pricing-config.js у папці assets сайту та конструктора. Для сайту завантажте файл на хостинг.';
    });
    preview();
})();
