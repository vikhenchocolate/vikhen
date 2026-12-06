(() => {
    function weekInfo(now = new Date()) {
        const calendar = new Intl.DateTimeFormat('en', {
            timeZone:'Europe/Kyiv', year:'numeric', month:'numeric', day:'numeric'
        });
        const {year, month, day} = Object.fromEntries(
            calendar.formatToParts(now).map(({type,value}) => [type,Number(value)])
        );
        const thursday = new Date(Date.UTC(year,month-1,day));
        thursday.setUTCDate(thursday.getUTCDate()+4-(thursday.getUTCDay() || 7));
        const weekYear = thursday.getUTCFullYear();
        const week = Math.floor((thursday.getTime()-Date.UTC(weekYear,0,1))/(7*86400000))+1;
        return {week, year:weekYear, odd:week % 2 === 1};
    }
    function weeklyAdjustment(enabled, now = new Date()) {
        return enabled ? (weekInfo(now).odd ? 1 : -1) : 0;
    }
    function priceForWeek(amount, settings, rate, odd, step = settings.roundStep) {
        if (!(amount > 0)) return 0;
        if (settings.priceCurrency === 'UAH') return Math.round(Number(amount)*100)/100;
        const adjustment = settings.weekly ? (odd ? 1 : -1) : 0;
        const value = (Number(amount)+adjustment)*rate;
        return step > 1 ? Math.round(value/step)*step : Math.round(value);
    }
    function price(amount, settings, rate, now = new Date(), step = settings.roundStep) {
        return priceForWeek(amount,settings,rate,weekInfo(now).odd,step);
    }
    window.VikhenPriceMath = {weekInfo,weeklyAdjustment,priceForWeek,price};
})();
