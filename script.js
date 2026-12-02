(() => {
  'use strict';

  const root = document.documentElement;
  const motionEnabled = new URLSearchParams(location.search).get('animacoes') !== '0';
  const canReveal = motionEnabled && 'IntersectionObserver' in window;

  // Defina o estado inicial antes de o navegador desenhar o conteúdo.
  root.classList.add('nav-starting');
  root.classList.add(motionEnabled ? 'motion-enabled' : 'motion-disabled');
  root.classList.toggle('motion-pending', canReveal);
  document.addEventListener('DOMContentLoaded', async () => {
    try {
      initializeContactAndMenu();
      root.classList.remove('nav-starting');

      if (!canReveal) return;
      if (document.fonts) {
        // Limite a espera para exibir a página mesmo em uma conexão lenta.
        await Promise.race([
          Promise.allSettled([
            document.fonts.load('400 48px Newsreader'),
            document.fonts.load('italic 400 48px Newsreader'),
            document.fonts.load('400 16px Manrope'),
          ]),
          new Promise(resolve => setTimeout(resolve, 900)),
        ]);
      }
      initializeMotion();
    } finally {
      root.classList.remove('nav-starting', 'motion-pending');
    }
  }, { once: true });

  function initializeContactAndMenu() {
    // Destino único em [data-contact-destination] no HTML, disponível sem JavaScript.
    // Confirmar o número candidato do briefing antes da publicação.
    const contact = Object.freeze({
      whatsapp: document.querySelector('[data-contact-destination]').href,
      message: 'Olá! Gostaria de saber como funciona a avaliação estética e quais horários estão disponíveis.',
    });
    const whatsappUrl = `${contact.whatsapp}?text=${encodeURIComponent(contact.message)}`;
    document.querySelectorAll('[data-whatsapp]').forEach(link => {
      link.href = whatsappUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    });

    const menuToggle = document.querySelector('.menu-toggle');
    const menu = document.querySelector('.main-nav');
    const mobile = window.matchMedia('(max-width: 900px)');
    const setMenuOpen = open => {
      menuToggle.setAttribute('aria-expanded', String(open));
      menu.classList.toggle('is-open', open);
    };
    menuToggle.hidden = false;
    root.classList.add('nav-ready');
    menuToggle.addEventListener('click', () => {
      setMenuOpen(menuToggle.getAttribute('aria-expanded') !== 'true');
    });
    menu.addEventListener('click', event => {
      const link = event.target.closest('a');
      if (!link || !mobile.matches) return;
      setMenuOpen(false);
      const target = link.hash && document.querySelector(link.hash);
      if (target) target.focus({ preventScroll: true });
      else menuToggle.focus({ preventScroll: true });
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') {
        setMenuOpen(false);
        menuToggle.focus();
      }
    });
    document.addEventListener('click', event => {
      if (!event.target.closest('.site-header')) setMenuOpen(false);
    });
    mobile.addEventListener('change', () => setMenuOpen(false));
  }

  function initializeMotion() {
    document.querySelectorAll('[data-reveal-sequence]').forEach(group => {
      Array.from(group.children).forEach((element, index) => {
        element.classList.add('reveal');
        element.style.setProperty('--reveal-delay', `${Math.min(index * 80, 240)}ms`);
      });
    });

    // As letras ocupam seu espaço desde o início, preservando as quebras do título.
    // Leitores de tela recebem a frase completa uma única vez.
    document.querySelectorAll('[data-typewriter]').forEach(element => {
      const accessibleText = document.createElement('span');
      accessibleText.className = 'sr-only';
      accessibleText.textContent = element.textContent;
      const visualText = document.createElement('span');
      visualText.setAttribute('aria-hidden', 'true');
      visualText.append(...element.childNodes);
      const walker = document.createTreeWalker(visualText, NodeFilter.SHOW_TEXT);
      const textNodes = [];
      while (walker.nextNode()) textNodes.push(walker.currentNode);
      let letterIndex = 0;
      textNodes.forEach(textNode => {
        const fragment = document.createDocumentFragment();
        Array.from(textNode.textContent).forEach(character => {
          const letter = document.createElement('span');
          letter.className = 'typewriter-letter';
          letter.textContent = character;
          letter.style.setProperty('--letter-delay', `${letterIndex * 55}ms`);
          fragment.append(letter);
          letterIndex += 1;
        });
        textNode.replaceWith(fragment);
      });
      element.append(accessibleText, visualText);
    });

    const elements = Array.from(document.querySelectorAll('.reveal'));
    const lightLines = Array.from(document.querySelectorAll('.light-line'));
    const reveal = (element, immediate = false) => {
      element.classList.add('is-revealed');
      if (immediate) element.classList.add('reveal-instant');
      element.querySelectorAll('[data-typewriter]').forEach(text => {
        text.classList.add(immediate ? 'is-written' : 'is-writing');
      });
      observer.unobserve(element);
    };
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        // O traço acende ao entrar na tela, inclusive quando se chega por âncora.
        if (entry.target.classList.contains('light-line')) {
          entry.target.classList.add('is-lit');
          observer.unobserve(entry.target);
          return;
        }
        reveal(entry.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });

    // Foco e âncoras revelam o destino imediatamente, inclusive fora da tela.
    const revealDestination = target => {
      if (!target) return;
      elements.filter(element => element.contains(target) || target.contains(element))
        .forEach(element => reveal(element, true));
    };
    document.addEventListener('focusin', event => revealDestination(event.target));
    document.addEventListener('click', event => {
      const link = event.target.closest('a');
      if (link?.getAttribute('href')?.startsWith('#')) {
        revealDestination(document.getElementById(link.hash.slice(1)));
      }
    });
    window.addEventListener('hashchange', () => {
      revealDestination(document.getElementById(location.hash.slice(1)));
    });
    elements.forEach(element => observer.observe(element));
    lightLines.forEach(element => observer.observe(element));
    if (location.hash && location.hash !== '#inicio') {
      revealDestination(document.getElementById(location.hash.slice(1)));
    }
    // Só ocultamos os blocos depois que observadores e alternativas estão prontos.
    root.classList.add('motion-ready');
  }
})();
