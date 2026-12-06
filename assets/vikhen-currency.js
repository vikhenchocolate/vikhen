/**
 * VIKHEN Currency Sync (USD -> UAH)
 * Автоматичний перерахунок цін на сайті за актуальним курсом долара
 * з кешуванням у localStorage та резервним курсом.
 */
(function () {
  'use strict';

  const pricing = window.VikhenPricingConfig;
  const CONFIG = {
    fallbackRate: pricing.rate,              // Резервний курс UAH за 1 USD, якщо API не відповідає
    cacheKey: 'vikhen_usd_rate_v1',  // Ключ кешу в localStorage
    cacheTtlMs: 6 * 60 * 60 * 1000,  // Час життя кешу (6 годин)
    roundStep: pricing.roundStep,                    // Крок округлення гривні (1, 5, 10, 50)
    currencySuffix: ' грн',          // Підпис валюти
    apiUrl: 'https://open.er-api.com/v6/latest/USD'
  };

  const kyivCalendar = new Intl.DateTimeFormat('en', {
    timeZone: 'Europe/Kyiv',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric'
  });
  let currentRate = CONFIG.fallbackRate;
  let weeklyAdjustment = getWeeklyAdjustment();
  let structuredPrices;
  let rateStatus = {source: pricing.priceCurrency === 'UAH' ? 'fixed' : pricing.rateMode === 'manual' ? 'manual' : 'fallback', updatedAt: null};
  let refreshing;

  function getWeeklyAdjustment() {
    const { year, month, day } = Object.fromEntries(
      kyivCalendar.formatToParts(new Date()).map(({ type, value }) => [type, Number(value)])
    );
    const thursday = new Date(Date.UTC(year, month - 1, day));
    const weekday = thursday.getUTCDay() || 7;
    // The Thursday of an ISO week determines its year and week number.
    thursday.setUTCDate(thursday.getUTCDate() + 4 - weekday);
    const yearStart = Date.UTC(thursday.getUTCFullYear(), 0, 1);
    const week = Math.floor((thursday.getTime() - yearStart) / (7 * 86400000)) + 1;
    return pricing.weekly ? (week % 2 === 1 ? 1 : -1) : 0;
  }

  function productPriceToUah(baseUsd, step = CONFIG.roundStep) {
    return window.VikhenPriceMath.price(baseUsd, pricing, currentRate, new Date(), step);
  }

  function roundPrice(amount, step) {
    if (!step || step <= 1) return Math.round(amount);
    return Math.round(amount / step) * step;
  }

  function formatUah(amount) {
    return amount.toLocaleString('uk-UA') + CONFIG.currencySuffix;
  }

  function readCache() {
    try {
      const raw = localStorage.getItem(CONFIG.cacheKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (
        parsed &&
        Number.isFinite(parsed.rate) &&
        parsed.rate > 0 &&
        Number.isFinite(parsed.timestamp) &&
        parsed.timestamp <= Date.now() &&
        Date.now() - parsed.timestamp < CONFIG.cacheTtlMs
      ) {
        return parsed.rate;
      }
    } catch (_) {}
    return null;
  }

  function writeCache(rate) {
    try {
      localStorage.setItem(
        CONFIG.cacheKey,
        JSON.stringify({ rate: rate, timestamp: Date.now() })
      );
    } catch (_) {}
  }

  async function fetchRate(force = false) {
    if (pricing.priceCurrency === 'UAH' || pricing.rateMode === 'manual') return pricing.rate;
    const cachedRate = force ? null : readCache();
    if (cachedRate) {
      let timestamp = null;
      try { timestamp = JSON.parse(localStorage.getItem(CONFIG.cacheKey)).timestamp; } catch (_) {}
      rateStatus = {source:'cached', updatedAt:timestamp};
      return cachedRate;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    try {

      const response = await fetch(CONFIG.apiUrl, { signal: controller.signal });

      if (!response.ok) throw new Error('HTTP ' + response.status);
      const data = await response.json();
      const rate = Number(data && data.rates && data.rates.UAH);

      if (!Number.isFinite(rate) || rate <= 0) {
        throw new Error('Invalid UAH rate');
      }

      rateStatus = {source:'live', updatedAt:Date.now()};
      writeCache(rate);
      return rate;
    } catch (_) {
      const cached = readCache();
      if (cached) {
        let timestamp = null;
        try { timestamp = JSON.parse(localStorage.getItem(CONFIG.cacheKey)).timestamp; } catch (_) {}
        rateStatus = {source:'cached', updatedAt:timestamp};
        return cached;
      }
      rateStatus = {source:'fallback', updatedAt:null};
      return CONFIG.fallbackRate;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  function applyPrices(root = document) {
    const elements = root.querySelectorAll('[data-price-usd]');
    elements.forEach((el) => {
      const key = el.dataset.priceModel;
      const usd = key === 'minimum' ? Math.min(...Object.values(pricing.prices)) : (pricing.prices[key] ?? parseFloat(el.getAttribute('data-price-usd')));
      if (!Number.isFinite(usd)) return;

      const step = parseFloat(el.getAttribute('data-round-step')) || CONFIG.roundStep;
      const uah = productPriceToUah(usd, step);

      el.dataset.priceUah = String(uah);

      if ('value' in el && (el.tagName === 'INPUT' || el.tagName === 'OPTION')) {
        if (el.tagName === 'OPTION') {
          const label = el.getAttribute('data-label');
          if (label) el.textContent = `${label} — ${formatUah(uah)}`;
        } else {
          el.value = String(uah);
        }
      } else {
        el.textContent = formatUah(uah);
      }
    });
  }

  function applyStructuredPrices() {
    if (!structuredPrices) return;
    const { node, data, products, business } = structuredPrices;
    const prices = products.map(({ offer, baseUsd }) => {
      const price = productPriceToUah(baseUsd);
      offer.price = String(price);
      offer.priceCurrency = 'UAH';
      return price;
    });
    if (business && prices.length) {
      business.priceRange = Math.min(...prices) + ' - ' + Math.max(...prices) + ' UAH';
    }
    node.textContent = JSON.stringify(data);
  }

  function notifyPriceChange() {
    document.dispatchEvent(
      new CustomEvent('vikhen:currency-ready', { detail: { rate: currentRate } })
    );
  }

  function refreshWeek() {
    const adjustment = getWeeklyAdjustment();
    if (adjustment === weeklyAdjustment) return;
    weeklyAdjustment = adjustment;
    applyPrices();
    applyStructuredPrices();
    notifyPriceChange();
  }

  // Публічний API для калькулятора, форм замовлення та вебхуків
  window.VikhenCurrency = {
    getRate: () => currentRate,
    getStatus: () => ({...rateStatus}),
    refresh: () => {
      if (refreshing) return refreshing;
      refreshing = fetchRate(true).then(rate => {
        currentRate = rate;
        weeklyAdjustment = getWeeklyAdjustment();
        applyPrices();
        applyStructuredPrices();
        notifyPriceChange();
      }).finally(() => { refreshing = null; });
      return refreshing;
    },
    usdToUah: (usd, step = CONFIG.roundStep) => roundPrice(Number(usd) * currentRate, step),
    formatUah: formatUah,
    productPriceToUah,
    refreshWeek,
    refreshDom: (root) => applyPrices(root || document)
  };

  async function init() {
    const node = document.getElementById('vikhen-structured-data');
    if (node) {
      const data = JSON.parse(node.textContent);
      const products = data['@graph']
        .filter(entry => entry['@type'] === 'Product' && entry.offers?.priceCurrency === 'USD')
        .map((entry, index) => ({ offer: entry.offers, baseUsd: pricing.prices[['Alisa','Mira','Exclusive'][index]] ?? Number(entry.offers.price) }));
      const business = data['@graph'].find(entry => entry['@type'] === 'LocalBusiness');
      structuredPrices = { node, data, products, business };
    }
    weeklyAdjustment = getWeeklyAdjustment();
    document.addEventListener('visibilitychange', refreshWeek);
    setInterval(refreshWeek, 60000);
    // Одразу показуємо ціни за кешем або резервним курсом без затримки рендеру
    const cached = readCache();
    if (cached && pricing.rateMode === 'auto') currentRate = cached;
    applyPrices();
    applyStructuredPrices();

    // Оновлюємо курс із мережі за потреби
    const freshRate = await fetchRate();
    if (freshRate !== currentRate) {
      currentRate = freshRate;
      applyPrices();
      applyStructuredPrices();
    }

    notifyPriceChange();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
