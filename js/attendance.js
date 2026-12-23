(() => {
    'use strict';

    const ru = document.documentElement.lang === 'ru';
    const locale = ru ? 'ru-RU' : 'en-US';
    const t = (r, e) => ru ? r : e;
    const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 });
    const money = amount => currency.format(amount).replace(/\.00$/, '');
    const text = value => String(value).replace(/[&<>"']/g, character => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[character]));
    const names = {
        regular: t('Регулярное посещение', 'Regular attendance'),
        dropin: t('Разовое посещение (Drop-in)', 'Drop-in attendance'),
        camp: t('Каникулы в течение учебного года', 'School-year breaks'),
        saturday: t('Субботы в Тайге', 'Saturdays at Taiga'),
        aftercare: 'Aftercare'
    };
    const formatNames = {
        half: t('Полдня', 'Half day'),
        full: t('Полный день', 'Full day'),
        afternoon: t('Вторая половина дня', 'Afternoon'),
        saturday: t('Суббота', 'Saturday')
    };
    const buttons = {
        regular: t('Записаться в Тайгу', 'Enroll at Taiga'),
        dropin: t('Записаться на разовое посещение', 'Register for drop-in attendance'),
        camp: t('Записаться на каникулы в Тайге', 'Register for school breaks at Taiga'),
        saturday: t('Записаться на субботу в Тайге', 'Register for a Saturday at Taiga')
    };
    const descriptions = {
        regular: t('Регулярное посещение — это возможность стать частью сообщества Тайги, проводить время на природе, заводить друзей и расти в русскоязычной среде. Вы можете выбрать подходящее вашей семье расписание, а за вашим ребёнком будет закреплено постоянное место в группе.', 'Regular attendance is a chance to become part of the Taiga community, spend time outdoors, make friends, and grow in a Russian-speaking environment. Choose a schedule that works for your family, and your child will have a regular place in the group.'),
        dropin: t('Хотите попробовать лесной детский сад, провести день на природе или вам просто нужен детский сад на один день? В Тайгу можно прийти разово, без обязательства регулярного посещения.', 'Want to try forest preschool, spend a day outdoors, or simply need childcare for one day? Come to Taiga for a single day without a commitment to regular attendance.'),
        camp: t('Каникулы — прекрасная возможность провести больше времени на природе! Если ваш детский сад закрыт, у ребёнка каникулы или вы просто хотите разнообразить его привычную неделю, приглашаем вас провести несколько дней в Тайге.', 'School breaks are a wonderful opportunity to spend more time in nature! If your preschool is closed, your child is on break, or you simply want to give their usual week some variety, join us for a few days at Taiga.'),
        saturday: t('Четыре часа на природе, новые друзья, игры, исследования, творчество и общение на русском языке.', 'Four hours outdoors, new friends, games, exploration, creativity, and conversation in Russian.')
    };
    let data;

    const dateObject = iso => new Date(`${iso}T12:00:00Z`);
    const isoDate = date => date.toISOString().slice(0, 10);
    const addDays = (iso, days) => {
        const date = dateObject(iso);
        date.setUTCDate(date.getUTCDate() + days);
        return isoDate(date);
    };
    const weekday = iso => dateObject(iso).getUTCDay();
    const weekStart = iso => addDays(iso, -((weekday(iso) + 6) % 7));
    const calendarDate = (iso, options) => new Intl.DateTimeFormat(locale, {timeZone: 'UTC', ...options}).format(dateObject(iso));
    const dateLabel = iso => calendarDate(iso, {weekday: 'short', month: 'long', day: 'numeric'});
    const monthLabel = month => calendarDate(`${month}-01`, {month: 'long', year: 'numeric'});
    const dayName = day => calendarDate(addDays('2027-01-04', day - 1), {weekday: 'long'});
    const today = () => new Intl.DateTimeFormat('en-CA', {timeZone: data.timeZone, year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date());
    const hourLabel = time => {
        const [hour, minute] = time.split(':').map(Number);
        return `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
    };
    const formatTime = schedule => `${hourLabel(schedule.start)}–${hourLabel(schedule.end)}`;
    const countLabel = count => ru ? `${count} ${count === 1 ? 'день' : count < 5 ? 'дня' : 'дней'}` : `${count} ${count === 1 ? 'day' : 'days'}`;
    const regularUnit = t('/ мес.', '/ mo');
    const formatTitle = key => `${formatNames[key]} · ${formatTime(data.formats[key])}`;
    const availableSchedule = key => data.formats[key].weekdays.map(dayName).join(', ');

    function upcomingSaturdays() {
        const start = today();
        const end = dateObject(start);
        end.setUTCDate(1);
        end.setUTCMonth(end.getUTCMonth() + 3);
        return data.saturdays.dates.filter(item => item.date >= start && item.date < isoDate(end) && item.status !== 'cancelled').sort((a, b) => a.date.localeCompare(b.date));
    }

    function saturdayGroups() {
        return upcomingSaturdays().reduce((groups, item) => {
            const month = item.date.slice(0, 7);
            (groups[month] ||= []).push(item);
            return groups;
        }, {});
    }

    function weekdayAvailable(iso, format) {
        return iso >= today() && data.formats[format].weekdays.includes(weekday(iso)) &&
            !data.closedDates.includes(iso) && data.remainingPlaces[iso]?.[format] !== 0;
    }

    function saturdayAvailable(item) {
        if (item.status === 'cancelled' || item.remainingPlaces === 0) return false;
        const deadline = `${addDays(item.date, -2)}T${data.saturdays.registrationDeadline}`;
        const now = new Intl.DateTimeFormat('sv-SE', {timeZone: data.timeZone, year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hourCycle:'h23'}).format(new Date()).replace(' ', 'T');
        return now <= deadline;
    }

    function rateTable(rows, headers = [t('Формат', 'Format'), t('Стоимость', 'Price')]) {
        return `<table class="attendance-rates"><thead><tr>${headers.map(header => `<th scope="col">${header}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr><th scope="row">${row[0]}</th>${row.slice(1).map(value => `<td>${value}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
    }

    function action(key, label = buttons[key]) {
        const message = `${t('Запрос на посещение Тайги', 'Taiga attendance inquiry')} — ${label}`;
        const style = key === 'regular' && label !== buttons.regular ? 'home-btn-outline' : 'home-btn-primary';
        return `<a class="home-btn ${style}" href="mailto:${data.contactEmail}?subject=${encodeURIComponent(message)}">${label}</a>`;
    }

    function hours(schedule) {
        const minutes = value => {
            const [hour, minute] = value.split(':').map(Number);
            return hour * 60 + minute;
        };
        return (minutes(schedule.end) - minutes(schedule.start)) / 60;
    }

    const dropinPrice = schedule => data.dropinHourlyRate == null ? schedule.dropin : data.dropinHourlyRate * hours(schedule);

    function rateTableForFormat(key, mode) {
        const schedule = data.formats[key];
        const prices = mode === 'regular' ? schedule.regular : schedule.camp.slice(0, schedule.weekdays.length);
        if (!prices) return '';
        const suffix = mode === 'regular' ? ` ${regularUnit}` : '';
        const rows = prices.map((price, index) => [
            `${countLabel(index + 1)}${mode === 'regular' ? t(' в неделю', ' per week') : ''}`,
            `${money(price)}${suffix}`
        ]);
        return `<div class="product-rate-group"><h4>${formatTitle(key)}</h4>${rateTable(rows, [t('Количество дней', 'Number of days'), t('Стоимость', 'Price')])}</div>`;
    }

    function dropinRows(keys) {
        return keys.map(key => [
            `${formatTitle(key)}<br><small>${availableSchedule(key)}</small>`,
            money(dropinPrice(data.formats[key]))
        ]);
    }

    function saturdayRateRows() {
        return data.saturdays.prices.map((price, i) => [
            t(`${i + 1} ${i === 0 ? 'суббота' : 'субботы'}`, `${i + 1} ${i === 0 ? 'Saturday' : 'Saturdays'}`),
            money(price)
        ]);
    }

    function saturdayDateMarkup() {
        const months = Object.entries(saturdayGroups());
        if (!months.length) return `<p>${t('Новые даты будут объявлены позже.', 'New dates will be announced soon.')}</p>`;
        return months.map(([month, items]) => `<div class="saturday-month"><h4>${monthLabel(month)}</h4><div class="saturday-dates">${items.map(item => `<span class="saturday-date">${calendarDate(item.date, {day: 'numeric', month: 'short'})}${!saturdayAvailable(item) ? ` <small>${t('запись закрыта', 'registration closed')}</small>` : ''}</span>`).join('')}</div></div>`).join('');
    }

    function minimumHourlyRate(keys, mode) {
        const prices = keys.flatMap(key => {
            const schedule = data.formats[key];
            const dayHours = hours(schedule);
            if (!schedule.weekdays.length || !dayHours) return [];
            if (mode === 'regular') {
                return (schedule.regular || []).slice(0, schedule.weekdays.length).map((price, i) => price / (4 * (i + 1) * dayHours));
            }
            if (mode === 'camp') {
                return schedule.camp.slice(0, schedule.weekdays.length).map((price, i) => price / ((i + 1) * dayHours));
            }
            return [schedule.dropin / dayHours];
        });
        return prices.length ? Math.min(...prices) : null;
    }

    function hourlyMarkup(amount, qualifier = t('От', 'From')) {
        if (amount == null || !Number.isFinite(amount)) return '';
        return `<span class="product-hourly">${qualifier ? `${qualifier} ` : ''}<strong>${money(amount)}</strong> ${t('/ час', '/ hr')}</span>`;
    }

    function productCard(product) {
        const cover = product.image
            ? `<img class="product-photo" src="program-photos/${product.image}" alt="${text(product.alt)}" loading="lazy" decoding="async">`
            : `<div class="product-photo product-photo-placeholder" aria-label="${t('Фотография готовится', 'Photo coming soon')}"></div>`;
        const hourly = hourlyMarkup(product.hourly, product.qualifier);
        return `<details class="product-card product-${product.key}" id="program-${product.key}">
            <summary class="product-cover" aria-label="${text(product.title)}, ${t('подробнее', 'details')}">
                ${cover}
                <span class="product-cover-copy">
                    <span class="product-heading-row"><span class="product-title">${product.title}</span><span class="product-disclosure-icon" aria-hidden="true"></span></span>
                    <span class="product-subtitle">${product.subtitle}</span>
                    <span class="product-times">${product.times.map(time => `<span>${time}</span>`).join('')}</span>
                    <span class="product-short">${product.short}</span>
                    ${product.previewDates ? `<span class="product-preview-dates">${product.previewDates}</span>` : ''}
                    ${hourly}
                </span>
            </summary>
            <div class="product-details">
                ${product.details}
                <div class="product-actions">${product.action}</div>
                <p class="attendance-rate-note">${t('Заявки принимаются по электронной почте. Наличие мест подтверждается отдельно.', 'Inquiries are accepted by email. Availability is confirmed separately.')}</p>
            </div>
        </details>`;
    }

    function renderPrograms() {
        const root = document.querySelector('#attendance-programs');
        if (!root) return;
        const half = data.formats.half;
        const full = data.formats.full;
        const afternoon = data.formats.afternoon;
        const saturday = data.saturdays;
        const summerCamp = data.summerCamp;
        const twoWeekCampPrice = summerCamp.weeklyPrice * (2 - summerCamp.secondWeekDiscountPercent / 100);
        const summerCampHourly = twoWeekCampPrice / (2 * summerCamp.daysPerWeek * hours(summerCamp));
        const mommy = data.mommyAndMe;
        const weekdayTimes = [formatTime(half), formatTime(full)];
        const saturdayHourly = Math.min(...saturday.prices.map((price, index) => price / ((index + 1) * hours(saturday))));
        const mommyRates = [
            mommy.pricePerSession != null ? [t('Одно занятие', 'One session'), money(mommy.pricePerSession)] : null,
            mommy.cyclePrice != null ? [t('Цикл занятий', 'Full series'), money(mommy.cyclePrice)] : null
        ].filter(Boolean);
        const mommyHourly = mommyRates.length ? Math.min(
            mommy.pricePerSession == null ? Infinity : mommy.pricePerSession / hours(mommy),
            mommy.cyclePrice == null ? Infinity : mommy.cyclePrice / (mommy.dates.length * hours(mommy))
        ) : null;
        const mommyDateList = mommy.dates.map(date => calendarDate(date, {day: 'numeric', month: 'long'})).join(', ');
        const products = [
            {
                key: 'regular',
                image: 'forest-preschool.jpg',
                alt: t('Двое детей бегут по лесной тропе', 'Two children running on a forest path'),
                title: t('Лесной детский сад', 'Forest preschool'),
                subtitle: names.regular,
                times: weekdayTimes,
                short: t('От одного до пяти дней в неделю. Детство на природе, друзья и ежедневные открытия.', 'One to five days per week. Childhood in nature, friends, and everyday discoveries.'),
                hourly: minimumHourlyRate(['half', 'full'], 'regular'),
                details: `<p>${descriptions.regular}</p>
                    <p>${t('Вы выбираете постоянные дни. Оплата производится ежемесячно.', 'Choose recurring weekdays. Tuition is paid monthly.')}</p>
                    <p><strong>${t('Расписание', 'Schedule')}</strong><br>${formatTitle('half')} · ${availableSchedule('half')}<br>${formatTitle('full')} · ${availableSchedule('full')}${full.waitlistWeekdays.length ? ` — ${t('на понедельник формируется группа', 'a Monday group is forming')}` : ''}</p>
                    <h3>${t('Месячные тарифы', 'Monthly tuition')}</h3>
                    ${rateTableForFormat('half', 'regular')}
                    ${rateTableForFormat('full', 'regular')}
                    <p class="attendance-rate-note">${t('Тарифы полного дня на несколько дней в неделю применяются по мере расширения расписания. Почасовая стоимость рассчитана для четырёхнедельного месяца; оплата по месячному тарифу.', 'Multi-day full-day rates apply as the schedule expands. The hourly estimate uses a four-week month; tuition is billed monthly.')}</p>`,
                action: action('regular')
            },
            {
                key: 'dropin',
                image: 'drop-in.jpg',
                alt: t('Дети исследуют заросли папоротника', 'Children exploring ferns in the forest'),
                title: t('Один день в Тайге', 'A day at Taiga'),
                subtitle: names.dropin,
                times: weekdayTimes,
                short: t('Выберите удобный день и присоединитесь к нашим приключениям.', 'Choose a convenient day and join our adventures.'),
                hourly: data.dropinHourlyRate ?? minimumHourlyRate(['half', 'full', 'afternoon'], 'dropin'),
                qualifier: data.dropinHourlyRate == null ? undefined : '',
                details: `<p>${descriptions.dropin}</p>
                    <p>${t('Выберите формат и дату. Посещение возможно при наличии свободных мест. Это полноценный день для ребёнка, в отличие от индивидуальной экскурсии для семьи.', 'Choose a format and date. Attendance is subject to available space. This is a preschool visit for your child, separate from a personal tour for the family.')}</p>
                    <h3>${t('Стоимость за посещение', 'Price per visit')}</h3>
                    ${rateTable(dropinRows(['half', 'full', 'afternoon']))}
                    <p class="attendance-rate-note">${t('Почасовая стоимость приведена для сравнения; оплата за выбранное посещение.', 'Hourly rates are shown for comparison; each visit is priced as a whole.')}</p>`,
                action: action('dropin')
            },
            {
                key: 'saturday',
                image: 'saturday.jpg',
                alt: t('Дети бегут вместе по травяной поляне', 'Children running together across a grassy clearing'),
                title: t('Субботняя Тайга', 'Saturday Taiga'),
                subtitle: t('Программа выходного дня', 'Weekend program'),
                times: [formatTime(saturday)],
                short: t('Лесные приключения, игры и открытия в выходные.', 'Forest adventures, games, and discoveries on weekends.'),
                hourly: saturdayHourly,
                details: `<p>${descriptions.saturday}</p>
                    <p>${t('Приглашаем детей от 2 до 6 лет провести субботу в Golden Gate Park. Встречаемся 2–3 раза в месяц по заранее объявленным датам; можно выбрать одну или несколько суббот в одном месяце.', 'Children ages 2–6 are invited to spend Saturday in Golden Gate Park. We meet 2–3 times per month on announced dates; choose one or several Saturdays within one month.')}</p>
                    <h3>${t('Стоимость суббот', 'Saturday rates')}</h3>
                    ${rateTable(saturdayRateRows(), [t('Посещения в одном месяце', 'Visits in one month'), t('Всего', 'Total')])}
                    <p class="attendance-rate-note">${t('Почасовая стоимость от меньшей пакетной цены за одно посещение.', 'Hourly estimate uses the lowest package price per visit.')}</p>
                    <div class="saturday-calendar"><h3>${t('Ближайшие даты', 'Upcoming dates')}</h3><p class="attendance-rate-note">${t('Предварительное расписание. Даты требуют подтверждения.', 'Provisional schedule. Dates are subject to confirmation.')}</p>${saturdayDateMarkup()}</div>
                    <p class="attendance-condition">${t(`Встреча состоится при наличии минимум ${saturday.minimumPaidParticipants} оплативших участников. Запись до ${hourLabel(saturday.registrationDeadline)} в четверг. При отмене — возврат оплаты или перенос по согласованию.`, `A gathering requires at least ${saturday.minimumPaidParticipants} paid participants. Registration closes Thursday at ${hourLabel(saturday.registrationDeadline)}. If cancelled, payment may be refunded or transferred by agreement.`)}</p>`,
                action: action('saturday')
            },
            {
                key: 'camp',
                image: 'camp.jpg',
                alt: t('Дети вместе с педагогом на занятии в парке', 'Children with a teacher during an activity in the park'),
                title: t('Каникулы в Тайге', 'School breaks at Taiga'),
                subtitle: t('Сезонная программа', 'Seasonal program'),
                times: [formatTime(summerCamp)],
                short: t('Каникулы на природе: исследуем, играем и творим. Гибкий график посещения.', 'School breaks in nature: explore, play, and create. Flexible attendance options.'),
                hourly: summerCampHourly,
                details: `<p>${descriptions.camp}</p>
                    <h3>${t('Летний лагерь', 'Summer camp')}</h3>
                    <p><strong>${formatTime(summerCamp)}</strong></p>
                    ${rateTable([[t('Одна неделя', 'One week'), money(summerCamp.weeklyPrice)], [t('Две недели', 'Two weeks'), money(twoWeekCampPrice)]], [t('Продолжительность', 'Duration'), t('Стоимость', 'Price')])}
                    <p class="attendance-rate-note">${t(`Скидка ${summerCamp.secondWeekDiscountPercent}% на каждую вторую неделю. Почасовая стоимость рассчитана для двух пятидневных недель с учётом скидки.`, `${summerCamp.secondWeekDiscountPercent}% off every second week. Hourly estimate is based on two five-day weeks with the discount.`)}</p>
                    <h3>${t('Каникулы в течение учебного года', 'School-year breaks')}</h3>
                    <p>${t('Вы можете выбрать отдельные дни или записаться на целую неделю. Тариф действует в пределах одной календарной недели. Дни могут идти подряд или быть распределены в этой неделе. Посещение возможно при наличии свободных мест.', 'Choose individual days or a full week. The rates apply within one calendar week. Days can be consecutive or spread across that week, subject to space.')}</p>
                    <h3>${t('Стоимость в пределах одной недели', 'Total cost within one week')}</h3>
                    ${rateTableForFormat('half', 'camp')}
                    ${rateTableForFormat('full', 'camp')}
                    ${rateTableForFormat('afternoon', 'camp')}
                    <p class="attendance-rate-note">${t('Тарифы на полный день и вторую половину дня предварительные и ограничены доступным расписанием. Почасовая стоимость зависит от выбранного пакета.', 'Full-day and afternoon rates are provisional and limited to the currently available schedule. The hourly estimate depends on the selected package.')}</p>`,
                action: action('camp')
            },
            {
                key: 'aftercare',
                image: 'aftercare.jpg',
                alt: t('Дети рассматривают что-то на земле среди веток', 'Children exploring the ground beneath tree branches'),
                title: 'Aftercare',
                subtitle: t('Послеобеденная программа', 'Afternoon program'),
                times: [formatTime(afternoon)],
                short: t('Приходите в Тайгу после обеда! Сейчас по пятницам. Набираем группы на понедельник и другие будние дни.', 'Join us at Taiga in the afternoon! Currently on Fridays. Groups are forming for Mondays and other weekdays.'),
                hourly: afternoon.dropin / hours(afternoon),
                qualifier: '',
                details: `<p>${t('Приглашаем детей после обеда продолжить день на природе: играть, исследовать лес и общаться с друзьями.', 'Join us in the afternoon for time in nature, play, forest exploration, and friends.')}</p>
                    <p><strong>${formatTime(afternoon)}</strong><br>${t('Сейчас по пятницам. Набираем группы на понедельник и другие будние дни.', 'Currently on Fridays. Groups are forming for Mondays and other weekdays.')}</p>
                    <h3>${t('Стоимость', 'Tuition')}</h3>
                    ${rateTable([[t('Разовое посещение', 'Drop-in visit'), money(afternoon.dropin)]])}
                    ${afternoon.regular ? rateTableForFormat('afternoon', 'regular') : `<p>${t('Стоимость регулярного посещения с ежемесячной оплатой уточняется индивидуально.', 'Monthly recurring tuition is available by inquiry.')}</p>`}
                    <h3>${t('Каникулы · в пределах одной недели', 'School breaks · within one week')}</h3>
                    ${rateTableForFormat('afternoon', 'camp')}
                    <p class="attendance-rate-note">${t('Тарифы на каникулы предварительные. Почасовой расчёт для разового посещения.', 'School-break rates are provisional. Hourly estimate based on a drop-in visit.')}</p>`,
                action: action('aftercare', t('Оставить заявку на Aftercare', 'Ask about Aftercare'))
            },
            {
                key: 'mommy',
                image: 'mommy-me.jpg',
                alt: t('Родитель и ребёнок вместе на природе', 'Parent and child together in nature'),
                title: 'Mommy & Me',
                subtitle: t('Для детей от 1 года вместе с родителями', 'For children ages 1+ with a parent'),
                times: [formatTime(mommy)],
                short: t('Первые лесные приключения, игры и открытия вместе с родителями.', 'First forest adventures, games, and discoveries together with a parent.'),
                previewDates: `${t('Набираем группу:', 'Group forming:')} ${mommyDateList}`,
                hourly: mommyHourly,
                qualifier: '',
                details: `<p>${t('Первые встречи в лесу для самых маленьких вместе с родителями. Играем, исследуем природу, знакомимся с другими семьями.', 'First forest meetings for our youngest explorers and their parents. Play, discover nature, and meet other families.')}</p>
                    <p><strong>${formatTime(mommy)}</strong><br>${t('Цикл из четырёх занятий по понедельникам. Предварительные даты:', 'A four-session series on Mondays. Provisional dates:')} ${mommyDateList}.</p>
                    <p>${t('Запись на полный цикл из четырёх занятий.', 'Enrollment is for the full series of four sessions.')}</p>
                    <h3>${t('Стоимость', 'Price')}</h3>
                    ${mommyRates.length ? rateTable(mommyRates) : `<p>${t('Стоимость уточняется. Оставьте заявку, чтобы узнать подробности.', 'Pricing to be confirmed. Contact us for details.')}</p>`}`,
                action: action('mommy', t('Оставить заявку на Mommy & Me', 'Ask about Mommy & Me'))
            }
        ];
        root.innerHTML = products.map(productCard).join('');
    }

    function options(items, selected) {
        return items.map(([value, label]) => `<option value="${text(value)}"${value === selected ? ' selected' : ''}>${text(label)}</option>`).join('');
    }

    function choice(value, label, disabled = false) {
        return `<label class="attendance-choice${disabled ? ' unavailable' : ''}"><input type="checkbox" name="selected-day" value="${text(value)}"${disabled ? ' disabled' : ''}><span>${text(label)}</span></label>`;
    }

    function createPlanner(root, initialType, waitlist = false) {
        root.innerHTML = `<div class="attendance-planner"><div class="planner-fields"><label>${t('Тип посещения', 'Attendance type')}<select data-field="type">${options(Object.entries(names), initialType)}</select></label><label data-format-label>${t('Продолжительность дня', 'Day length')}<select data-field="format"></select></label><label data-period-label hidden><span data-period-title></span><select data-field="period"></select></label></div><fieldset class="planner-dates"><legend></legend><div data-day-options></div></fieldset><p class="planner-message" data-message></p><div class="planner-total" aria-live="polite"><div><span>${t('Общая стоимость', 'Total')}</span><strong data-total>—</strong></div><div><span data-unit-label>${t('За день', 'Per day')}</span><strong data-unit>—</strong></div><div><span>${t('Скидка', 'Savings')}</span><strong data-discount>—</strong></div></div></div>`;
        const type = root.querySelector('[data-field="type"]');
        const format = root.querySelector('[data-field="format"]');
        const period = root.querySelector('[data-field="period"]');
        const days = root.querySelector('[data-day-options]');
        const legend = root.querySelector('legend');
        const message = root.querySelector('[data-message]');
        let selected = [];
        let currentResult = null;
        let isWaitlist = waitlist;

        function refreshFormats() {
            const isSaturday = type.value === 'saturday';
            const isAftercare = type.value === 'aftercare';
            format.closest('label').hidden = isSaturday || isAftercare;
            const formats = isSaturday ? [['saturday', formatNames.saturday]] : isAftercare ? [['afternoon', formatTitle('afternoon')]] : Object.keys(data.formats).map(key => [key, formatTitle(key)]);
            format.innerHTML = options(formats, isWaitlist ? 'full' : 'half');
            refreshPeriods();
        }

        function refreshPeriods() {
            const key = type.value;
            const showPeriod = key !== 'regular';
            root.querySelector('[data-period-label]').hidden = !showPeriod;
            if (key === 'saturday') {
                root.querySelector('[data-period-title]').textContent = t('Месяц', 'Month');
                period.innerHTML = options(Object.keys(saturdayGroups()).map(month => [month, monthLabel(month)]));
            } else if (showPeriod) {
                root.querySelector('[data-period-title]').textContent = t('Календарная неделя', 'Calendar week');
                const start = weekStart(today());
                const current = period.value;
                const weeks = Array.from({length: 10}, (_, index) => {
                    const monday = addDays(start, index * 7);
                    return [monday, `${calendarDate(monday, {day: 'numeric', month: 'short'})} – ${calendarDate(addDays(monday, 6), {day: 'numeric', month: 'short'})}`];
                });
                const nextWeek = weeks.find(([monday]) => Array.from({length: 5}, (_, index) => addDays(monday, index)).some(iso => weekdayAvailable(iso, format.value)));
                period.innerHTML = options(weeks, weeks.some(([monday]) => monday === current) ? current : nextWeek?.[0]);
            }
            refreshDays();
        }

        function refreshDays() {
            selected = [];
            const key = type.value;
            const chosenFormat = format.value;
            if (key === 'regular') {
                legend.textContent = t('Дни недели', 'Weekdays');
                const schedule = data.formats[chosenFormat];
                days.innerHTML = schedule.weekdays.map(day => choice(String(day), dayName(day))).join('') + schedule.waitlistWeekdays.map(day => choice(`waitlist-${day}`, `${dayName(day)} · ${t('группа ещё не открыта', 'group not yet open')}`)).join('');
                if (isWaitlist && schedule.waitlistWeekdays.length) {
                    const first = days.querySelector(`[value="waitlist-${schedule.waitlistWeekdays[0]}"]`);
                    first.checked = true;
                    selected = [first.value];
                }
            } else if (key === 'saturday') {
                legend.textContent = t('Выберите даты в этом месяце', 'Choose dates in this month');
                days.innerHTML = (saturdayGroups()[period.value] || []).map(item => choice(item.date, dateLabel(item.date), !saturdayAvailable(item))).join('');
            } else {
                legend.textContent = ['dropin', 'aftercare'].includes(key) ? t('Выберите одну дату', 'Choose one date') : t('Выберите дни в пределах недели', 'Choose days within the week');
                days.innerHTML = Array.from({length: 5}, (_, index) => addDays(period.value, index)).filter(iso => weekdayAvailable(iso, chosenFormat)).map(iso => choice(iso, dateLabel(iso))).join('');
            }
            if (!days.innerHTML) days.innerHTML = `<p>${t('Нет дат для выбора в этот период.', 'No dates are offered during this period.')}</p>`;
            updateTotal();
        }

        function updateTotal() {
            const key = type.value;
            const chosenFormat = format.value;
            const n = selected.length;
            const waiting = selected.some(day => day.startsWith('waitlist-'));
            let total = null;
            let unit = null;
            let discount = null;
            let notice = t('Даты выбраны для расчёта. Наличие мест подтверждается администратором.', 'Dates are selected for estimation. Space is confirmed by the school.');
            if (n && !waiting) {
                if (key === 'regular') {
                    const rates = data.formats[chosenFormat].regular;
                    total = rates?.[n - 1] ?? null;
                    if (total !== null) { unit = total / (4 * n); discount = rates[0] * n - total; }
                    else notice = t('Стоимость регулярного посещения этого формата уточняется индивидуально.', 'Regular tuition for this schedule is confirmed individually.');
                } else if (key === 'saturday') {
                    total = data.saturdays.prices[n - 1]; unit = total / n; discount = data.saturdays.prices[0] * n - total;
                    notice = t('Даты предварительные. Окончательное подтверждение после проверки мест и минимального числа участников.', 'Dates are provisional. Final confirmation depends on available space and minimum enrollment.');
                } else {
                    const schedule = data.formats[chosenFormat];
                    total = key === 'dropin' ? dropinPrice(schedule) : key === 'aftercare' ? schedule.dropin : schedule.camp[n - 1];
                    unit = total / n;
                    discount = key === 'camp' ? schedule.dropin * n - total : 0;
                }
            } else if (waiting) notice = t('Группа на выбранный день ещё формируется. Вы можете сообщить нам о своём интересе по электронной почте.', 'A group is still forming for the selected day. Email us if you are interested.');
            else notice = t('Выберите дни или даты для расчёта.', 'Select days or dates to calculate the price.');
            message.textContent = notice;
            root.querySelector('[data-total]').textContent = total != null ? `${money(total)}${key === 'regular' ? ` ${regularUnit}` : ''}` : '—';
            root.querySelector('[data-unit]').textContent = unit != null ? money(unit) : '—';
            root.querySelector('[data-unit-label]').textContent = key === 'regular' ? t('За день (расчёт на 4 недели)', 'Per day (4-week estimate)') : t('За день', 'Per day');
            root.querySelector('[data-discount]').textContent = discount != null ? money(discount) : '—';
            currentResult = n ? {type: key, format: chosenFormat, days: [...selected], total, waiting} : null;
            root.dispatchEvent(new CustomEvent('plannerchange', {detail: currentResult}));
        }

        type.addEventListener('change', () => { isWaitlist = false; refreshFormats(); });
        format.addEventListener('change', () => { isWaitlist = false; refreshPeriods(); });
        period.addEventListener('change', refreshDays);
        days.addEventListener('change', event => {
            const target = event.target;
            if (target.type !== 'checkbox') return;
            const inputs = [...days.querySelectorAll('input')];
            if (target.checked && (['dropin', 'aftercare'].includes(type.value) || target.value.startsWith('waitlist-'))) inputs.filter(input => input !== target).forEach(input => input.checked = false);
            if (target.checked && !target.value.startsWith('waitlist-')) inputs.filter(input => input.value.startsWith('waitlist-')).forEach(input => input.checked = false);
            isWaitlist = target.checked && target.value.startsWith('waitlist-');
            selected = inputs.filter(input => input.checked).map(input => input.value);
            updateTotal();
        });
        refreshFormats();
        return {getResult: () => currentResult};
    }


    async function init() {
        try {
            const response = await fetch('data/attendance.json', {cache: 'no-cache'});
            if (!response.ok) throw new Error('Attendance data unavailable');
            data = await response.json();
            renderPrograms();
            const calculator = document.querySelector('#attendance-calculator-form');
            if (calculator) {
                createPlanner(calculator, 'regular');
            }
        } catch (error) {
            document.querySelectorAll('#attendance-formats, #attendance-programs').forEach(root => {
                root.innerHTML = `<p>${t('Не удалось загрузить актуальные тарифы. Пожалуйста, свяжитесь с нами для уточнения стоимости и записи.', 'Current rates could not be loaded. Please contact us for tuition and enrollment details.')}</p>`;
            });
            console.error(error);
        }
    }

    init();
})();
