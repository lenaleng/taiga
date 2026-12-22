document.addEventListener('DOMContentLoaded', () => {
    const mobileMenu = document.querySelector('.menu-toggle');
    const navUl = document.querySelector('nav > ul');
    
    if (mobileMenu && navUl) {
        mobileMenu.addEventListener('click', () => {
            mobileMenu.classList.toggle('is-active');
            navUl.classList.toggle('active');
        });
    }

    const dropdownLinks = document.querySelectorAll('nav > ul > li > a');
    dropdownLinks.forEach(link => {
        if (link.nextElementSibling && link.nextElementSibling.tagName === 'UL') {
            link.addEventListener('click', (e) => {
                if (window.innerWidth <= 768) {
                    e.preventDefault();
                    link.parentElement.classList.toggle('active');
                }
            });
        }
    });

    const footer = document.querySelector('.footer-content');
    if (footer) {
        const socialLinks = document.createElement('p');
        socialLinks.className = 'footer-socials';
        const profiles = [
            ['Instagram', 'https://www.instagram.com/taiga.school.sf/', '<rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/>'],
            ['Facebook', 'https://www.facebook.com/profile.php?id=61577484653024', '<circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M13.6 22v-8.1h2.7l.4-3.1h-3.1v-2c0-.9.3-1.5 1.6-1.5h1.7V4.5c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3v2.1H7.5v3.1h2.7V22z" fill="var(--primary-color)"/>']
        ];
        profiles.forEach(([label, url, icon]) => {
            const link = document.createElement('a');
            link.href = url;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.setAttribute('aria-label', label);
            link.title = label;
            link.innerHTML = `<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" focusable="false">${icon}</svg>`;
            socialLinks.append(link);
        });
        footer.append(socialLinks);
    }
});
