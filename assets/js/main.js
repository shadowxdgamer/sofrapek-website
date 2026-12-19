(function () {
  'use strict';

  function initMobileMenu() {
    var toggle = document.getElementById('mobile-menu-toggle');
    var drawer = document.getElementById('mobile-nav-drawer');
    if (!toggle || !drawer) return;

    function setOpen(isOpen) {
      if (isOpen) {
        drawer.removeAttribute('hidden');
        toggle.setAttribute('aria-expanded', 'true');
      } else {
        drawer.setAttribute('hidden', '');
        toggle.setAttribute('aria-expanded', 'false');
      }
    }

    toggle.addEventListener('click', function () {
      var isHidden = drawer.hasAttribute('hidden');
      setOpen(isHidden);
    });

    drawer.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        setOpen(false);
      });
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !drawer.hasAttribute('hidden')) {
        setOpen(false);
        toggle.focus();
      }
    });
  }

  function initLanguageDropdown() {
    var button = document.getElementById('lang-menu-button');
    var dropdown = document.getElementById('lang-menu-dropdown');
    if (!button || !dropdown) return;

    function setOpen(isOpen) {
      if (isOpen) {
        dropdown.removeAttribute('hidden');
        button.setAttribute('aria-expanded', 'true');
      } else {
        dropdown.setAttribute('hidden', '');
        button.setAttribute('aria-expanded', 'false');
      }
    }

    button.addEventListener('click', function (event) {
      event.stopPropagation();
      var isHidden = dropdown.hasAttribute('hidden');
      setOpen(isHidden);
    });

    document.addEventListener('click', function (event) {
      if (dropdown.hasAttribute('hidden')) return;
      if (dropdown.contains(event.target) || button.contains(event.target)) return;
      setOpen(false);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && !dropdown.hasAttribute('hidden')) {
        setOpen(false);
        button.focus();
      }
    });
  }

  function initDomainQuoteLinks() {
    var domainSelect = document.getElementById('domain-select');
    var links = document.querySelectorAll('.domain-quote-link');
    if (!domainSelect || !links.length) return;

    var contactSection = document.getElementById('contact');
    var prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    links.forEach(function (link) {
      link.addEventListener('click', function (event) {
        var value = link.getAttribute('data-domain-select');
        if (!value) return;

        var hasMatchingOption = Array.prototype.some.call(
          domainSelect.options,
          function (option) {
            return option.value === value;
          }
        );
        if (!hasMatchingOption) return;

        event.preventDefault();
        domainSelect.value = value;

        if (contactSection) {
          contactSection.scrollIntoView({
            behavior: prefersReducedMotion ? 'auto' : 'smooth',
            block: 'start',
          });
        }

        window.setTimeout(function () {
          domainSelect.focus({ preventScroll: true });
        }, prefersReducedMotion ? 0 : 450);
      });
    });
  }

  function initQuoteForm() {
    var form = document.getElementById('quote-form');
    if (!form) return;

    var statusBox = document.getElementById('form-status');
    var statusIcon = document.getElementById('form-status-icon');
    var statusMessage = document.getElementById('form-status-message');
    var submitButton = form.querySelector('button[type="submit"]');
    var submitLabel = submitButton ? submitButton.querySelector('[data-submit-label]') : null;

    if (!statusBox || !statusIcon || !statusMessage || !submitButton) return;

    var defaultLabelText = submitLabel ? submitLabel.textContent : submitButton.textContent;
    var messages = {
      loading: form.getAttribute('data-msg-loading') || 'Sending...',
      success: form.getAttribute('data-msg-success') || 'Your request has been sent.',
      error: form.getAttribute('data-msg-error') || 'Unable to send your request. Please try again.',
      networkError: form.getAttribute('data-msg-network-error') || 'Network error. Please try again.',
      missingKey: form.getAttribute('data-msg-missing-key') || 'Form configuration is incomplete.',
    };

    var SUCCESS_CLASSES = ['border-steel-blue', 'bg-light-secondary-container/40', 'text-light-on-surface'];
    var ERROR_CLASSES = ['border-light-error', 'bg-light-error/10', 'text-light-error'];

    function showStatus(type, text) {
      statusBox.classList.remove.apply(statusBox.classList, SUCCESS_CLASSES.concat(ERROR_CLASSES));
      statusIcon.classList.remove('text-steel-blue', 'text-light-error');

      if (type === 'success') {
        statusBox.classList.add.apply(statusBox.classList, SUCCESS_CLASSES);
        statusIcon.classList.add('text-steel-blue');
        statusIcon.textContent = 'check_circle';
      } else {
        statusBox.classList.add.apply(statusBox.classList, ERROR_CLASSES);
        statusIcon.classList.add('text-light-error');
        statusIcon.textContent = 'error';
      }

      statusMessage.textContent = text;
      statusBox.removeAttribute('hidden');
    }

    function setSubmitting(isSubmitting) {
      submitButton.disabled = isSubmitting;
      submitButton.setAttribute('aria-busy', isSubmitting ? 'true' : 'false');
      submitButton.classList.toggle('opacity-70', isSubmitting);
      submitButton.classList.toggle('cursor-not-allowed', isSubmitting);

      if (submitLabel) {
        submitLabel.textContent = isSubmitting ? messages.loading : defaultLabelText;
      } else {
        submitButton.textContent = isSubmitting ? messages.loading : defaultLabelText;
      }
    }

    form.addEventListener('submit', function (event) {
      event.preventDefault();

      var botcheckInput = form.querySelector('input[name="botcheck"]');
      if (botcheckInput && botcheckInput.checked) return;

      var accessKeyInput = form.querySelector('input[name="access_key"]');
      var accessKey = accessKeyInput ? accessKeyInput.value.trim() : '';
      if (!accessKey || accessKey === 'YOUR_WEB3FORMS_ACCESS_KEY') {
        showStatus('error', messages.missingKey);
        return;
      }

      var formData = new FormData(form);
      var payload = {};
      formData.forEach(function (value, key) {
        if (key === 'botcheck') return;
        payload[key] = value;
      });

      setSubmitting(true);
      statusBox.setAttribute('hidden', '');

      fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
      })
        .then(function (response) {
          return response.json().then(function (data) {
            return { ok: response.ok, data: data };
          });
        })
        .then(function (result) {
          if (result.ok && result.data && result.data.success) {
            showStatus('success', messages.success);
            form.reset();
            return;
          }
          showStatus('error', messages.error);
        })
        .catch(function () {
          showStatus('error', messages.networkError);
        })
        .finally(function () {
          setSubmitting(false);
        });
    });
  }

  function init() {
    initMobileMenu();
    initLanguageDropdown();
    initDomainQuoteLinks();
    initQuoteForm();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
