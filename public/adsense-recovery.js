// @ts-nocheck — Google-provided snippet, kept verbatim from the AdSense dashboard.
/* Google AdSense ad blocking recovery (from the tag Google provides, kept as a
   same-origin file so the strict CSP needs no inline-script exception).
   Paired with the async fundingchoicesmessages.google.com script in <head>. */
(function () {
  function signalGooglefcPresent() {
    if (!window.frames['googlefcPresent']) {
      if (document.body) {
        const iframe = document.createElement('iframe');
        iframe.style =
          'width: 0; height: 0; border: none; z-index: -1000; left: -1000px; top: -1000px;';
        iframe.style.display = 'none';
        iframe.name = 'googlefcPresent';
        document.body.appendChild(iframe);
      } else {
        setTimeout(signalGooglefcPresent, 0);
      }
    }
  }
  signalGooglefcPresent();
})();
