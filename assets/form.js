/* Contact form: sends to Web3Forms (free static-site form service) without reloading the page.
   If no access key has been set yet, or the service can't be reached, it falls back to
   opening the visitor's email app with the details filled in (mailto). Works without JS too:
   the form then does a normal POST to Web3Forms and redirects to thanks.html. */
(function () {
  var yr = document.getElementById('yr');
  if (yr) yr.textContent = new Date().getFullYear();

  var form = document.getElementById('contact-form');
  if (!form) return;
  var status = document.getElementById('form-status');
  var FALLBACK_EMAIL = 'hello@bridgeps.info'; // TODO: confirm before launch

  function say(msg, kind) { status.textContent = msg; status.className = 'form-status ' + (kind || ''); }

  function mailtoFallback(data) {
    var lines = [
      'Name: ' + (data.get('name') || ''),
      'Business: ' + (data.get('business') || ''),
      'Email: ' + (data.get('email') || ''),
      'Phone: ' + (data.get('phone') || ''),
      'Service area: ' + (data.get('service_area') || ''),
      'Best time: ' + (data.get('best_time') || ''),
      'Service: ' + (data.get('service') || ''),
      'SMS consent: ' + (data.get('sms_consent') || 'no'),
      '', (data.get('message') || '')
    ];
    var subj = data.get('subject') || ('Inquiry from bridgeps.info: ' + (data.get('business') || ''));
    window.location.href = 'mailto:' + FALLBACK_EMAIL +
      '?subject=' + encodeURIComponent(subj) +
      '&body=' + encodeURIComponent(lines.join('\n'));
    say('Your email app should open with your request filled in. Just press send. If it does not, email ' + FALLBACK_EMAIL + '.', 'ok');
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var required = form.querySelectorAll('[required]');
    for (var i = 0; i < required.length; i++) {
      if (!required[i].value.trim() || (required[i].type === 'email' && !/^\S+@\S+\.\S+$/.test(required[i].value))) {
        required[i].focus();
        say('Please fill in ' + (required[i].labels && required[i].labels[0] ? required[i].labels[0].textContent.trim() : 'the required fields') + '.', 'err');
        return;
      }
    }
    var smsBox = form.querySelector('.sms-consent input[type=checkbox]');
    var smsHidden = form.querySelector('input[type=hidden][name=sms_consent]');
    if (smsBox && smsHidden) smsHidden.value = smsBox.checked ? 'yes' : 'no';
    var data = new FormData(form);
    if (data.get('botcheck')) return; // spam bot
    var key = data.get('access_key') || '';
    if (key.indexOf('REPLACE_WITH') === 0) { mailtoFallback(data); return; }

    var btn = form.querySelector('button[type=submit]');
    btn.disabled = true; say('Sending…');
    data.delete('redirect');
    fetch(form.action, { method: 'POST', body: data, headers: { Accept: 'application/json' } })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (j && j.success) {
          form.reset(); say('Thanks! Your request was sent. Garrett will reach out within one business day.', 'ok');
          var ty = document.getElementById('thank-you');
          if (ty) { form.hidden = true; ty.hidden = false; ty.focus(); }
          if (history.replaceState) history.replaceState(null, '', '#thank-you');
          if (form.getAttribute('data-thankyou')) { setTimeout(function(){ window.location.href = form.getAttribute('data-thankyou'); }, 300); }
          // Google Ads conversion: fires only if a gtag + send_to are configured on the page
          if (typeof window.gtag === 'function' && window.BP_ADS_SEND_TO) window.gtag('event', 'conversion', { send_to: window.BP_ADS_SEND_TO });
          if (typeof window.gtag === 'function') window.gtag('event', 'generate_lead', { form: 'callback' });
        }
        else { mailtoFallback(data); }
      })
      .catch(function () { mailtoFallback(data); })
      .then(function () { btn.disabled = false; });
  });
})();
