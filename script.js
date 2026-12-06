const menuToggle = document.querySelector('.menu-toggle');
const navLinks = document.querySelector('.nav-links');

menuToggle.addEventListener('click', function() {
    const isOpen = navLinks.classList.toggle('active');
    
    menuToggle.setAttribute('aria-expanded', isOpen);
    
    const icon = menuToggle.querySelector('i');
    
    icon.classList.toggle('fa-bars', !isOpen);
    icon.classList.toggle('fa-xmark', isOpen);
});
navLinks.querySelectorAll('a').forEach(function(link) {
    link.addEventListener('click', function() {
        navLinks.classList.remove('active');

        menuToggle.setAttribute('aria-expanded', 'false');

        const icon = menuToggle.querySelector('i');
        icon.classList.remove('fa-xmark');
        icon.classList.add('fa-bars');
    });
});