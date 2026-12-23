(() => {
    const picker = document.querySelector('.camp-week-picker');
    if (!picker) return;
    const ru = document.documentElement.lang === 'ru';
    const count = picker.querySelector('[data-camp-week-count]');
    const choices = [...picker.querySelectorAll('input[name="camp-week"]')];
    const selectedWeeks = document.querySelector('[data-camp-selected]');
    const registration = document.querySelector('[data-camp-register]');

    function updateSelection() {
        const selected = choices.filter(choice => choice.checked).map(choice => choice.value.replace(/\*$/, ''));
        const weeks = selected.join(', ');
        count.textContent = `${ru ? 'Выбрано' : 'Selected'}: ${selected.length}`;
        selectedWeeks.hidden = selected.length === 0;
        selectedWeeks.textContent = `${ru ? 'Выбранные недели' : 'Selected weeks'}: ${weeks}`;
        const subject = ru ? 'Заявка на летний лагерь Тайга 2027' : 'Taiga summer camp 2027 inquiry';
        const body = ru
            ? `Здравствуйте! Хочу записать ребёнка в летний лагерь Тайга 2027.\n\nЖелаемые недели: ${weeks}\nВозраст ребёнка: \nВремя посещения: `
            : `Hello! I would like to register my child for Taiga summer camp 2027.\n\nPreferred weeks: ${weeks}\nChild’s age: \nAttendance hours: `;
        registration.href = `mailto:info@taiga-school.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    }

    picker.addEventListener('change', updateSelection);
    updateSelection();
})();
