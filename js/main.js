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
        socialLinks.append(document.documentElement.lang === 'ru' ? 'Мы в соцсетях: ' : 'Follow us: ');
        const profiles = [
            ['Instagram', 'https://www.instagram.com/taiga.sghool.sf/'],
            ['Facebook', 'https://www.facebook.com/profile.php?id=61577484653024']
        ];
        profiles.forEach(([label, url], index) => {
            if (index) socialLinks.append(' · ');
            const link = document.createElement('a');
            link.href = url;
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.textContent = label;
            socialLinks.append(link);
        });
        footer.append(socialLinks);
    }
});
