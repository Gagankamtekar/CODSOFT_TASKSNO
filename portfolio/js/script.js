// 1. Mobile menu toggle
const menuToggle = document.querySelector('.menu-toggle');
const navMenu = document.querySelector('.nav-menu');

menuToggle.addEventListener('click', () => {
  const isOpen = navMenu.classList.toggle('open');
  menuToggle.classList.toggle('open', isOpen);
  menuToggle.setAttribute('aria-expanded', isOpen);
});

navMenu.querySelectorAll('.nav-link').forEach((link) => {
  link.addEventListener('click', () => {
    navMenu.classList.remove('open');
    menuToggle.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
  });
});

// 2. Highlight the nav link for the section on screen
const navLinks = document.querySelectorAll('.nav-link');
const sections = document.querySelectorAll('main section[id]');

const navObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        navLinks.forEach((link) => {
          link.classList.toggle('active', link.getAttribute('href') === `#${entry.target.id}`);
        });
      }
    });
  },
  { rootMargin: '-40% 0px -55% 0px' }
);
sections.forEach((section) => navObserver.observe(section));

// 3. Fade elements in and highlight skill chips when they scroll into view
const revealObserver = new IntersectionObserver(
  (entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    });
  },
  { threshold: 0.15 }
);
document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));

// 4. Project filter buttons
const filterButtons = document.querySelectorAll('.filter-btn');
const projectCards = document.querySelectorAll('.project-card');

filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    filterButtons.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');

    const filter = btn.dataset.filter;
    projectCards.forEach((card) => {
      const show = filter === 'all' || card.dataset.category === filter;
      card.classList.toggle('hide', !show);
    });
  });
});

// 5. Contact form validation
const form = document.getElementById('contact-form');
const statusMsg = document.getElementById('form-status');

const rules = {
  name: {
    validate: (v) => v.trim().length >= 2,
    message: 'Please enter your name (at least 2 characters).',
  },
  email: {
    validate: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()),
    message: 'Please enter a valid email address.',
  },
  message: {
    validate: (v) => v.trim().length >= 10,
    message: 'Message must be at least 10 characters.',
  },
};

function validateField(field) {
  const input = form.elements[field];
  const valid = rules[field].validate(input.value);
  input.classList.toggle('invalid', !valid);
  document.getElementById(`${field}-error`).textContent = valid ? '' : rules[field].message;
  return valid;
}

Object.keys(rules).forEach((field) => {
  const input = form.elements[field];
  input.addEventListener('blur', () => validateField(field));
  input.addEventListener('input', () => {
    if (input.classList.contains('invalid')) validateField(field);
  });
});

form.addEventListener('submit', (e) => {
  e.preventDefault();

  const results = Object.keys(rules).map((field) => validateField(field));
  if (results.includes(false)) {
    statusMsg.textContent = 'Please fix the errors above.';
    statusMsg.className = 'form-status error';
    return;
  }

  // No server yet, so this only simulates sending.
  // To send real messages, replace this part with fetch() or a form service such as Formspree.
  statusMsg.textContent = 'Thanks! Your message has been sent.';
  statusMsg.className = 'form-status success';
  form.reset();
  setTimeout(() => {
    statusMsg.textContent = '';
    statusMsg.className = 'form-status';
  }, 4000);
});