(() => {
  'use strict';

  /* ========================================================================
     Event Configuration (Africa/Cairo Local Time)
     Friday, January 29, 2027 — 7:00 PM Cairo local time
     ======================================================================== */
  const EVENT_TIMEZONE = 'Africa/Cairo';
  const EVENT_LOCAL = {
    year: 2027,
    month: 1, // January (1-12)
    day: 29,
    hour: 19, // 7:00 PM
    minute: 0,
    second: 0,
  };
  const EVENT_DURATION_MS = 6 * 60 * 60 * 1000; // 6 hours celebratory window
  const MAPS_URL = 'https://maps.app.goo.gl/w9ZxVBVxqwxP6vrG6';
  const SHARE_TEXT =
    'يسعدنا دعوتكم لمشاركتنا فرحتنا بحفل شبكة عبدالله وأسماء يوم الجمعة 29 يناير 2027 الساعة 7 مساءً.';

  /**
   * Computes the exact UTC timestamp (in ms) corresponding to a wall-clock
   * date/time in an IANA timezone (e.g., Africa/Cairo), independent of the
   * visitor's own device timezone or DST rules.
   */
  function getZonedTimeUtcMs(local, timeZone) {
    const fallbackUtcMs = Date.parse('2027-01-29T19:00:00+02:00');
    try {
      const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23',
      });

      const desiredUtcApprox = Date.UTC(
        local.year,
        local.month - 1,
        local.day,
        local.hour,
        local.minute,
        local.second
      );

      // Iteratively refine UTC instant so its wall-clock in Africa/Cairo matches EVENT_LOCAL exactly.
      let guessMs = desiredUtcApprox;
      for (let i = 0; i < 3; i += 1) {
        const parts = formatter.formatToParts(new Date(guessMs));
        const map = {};
        for (const part of parts) {
          if (part.type !== 'literal') {
            map[part.type] = Number(part.value);
          }
        }
        const zonedAsUtc = Date.UTC(
          map.year,
          map.month - 1,
          map.day,
          map.hour === 24 ? 0 : map.hour,
          map.minute,
          map.second
        );
        const diff = desiredUtcApprox - zonedAsUtc;
        if (diff === 0) break;
        guessMs += diff;
      }

      return Number.isFinite(guessMs) ? guessMs : fallbackUtcMs;
    } catch {
      return fallbackUtcMs;
    }
  }

  const TARGET_UTC_MS = getZonedTimeUtcMs(EVENT_LOCAL, EVENT_TIMEZONE);

  /* ========================================================================
     Arabic Pluralization Helpers for Countdown Units
     ======================================================================== */
  function arabicUnitLabel(value, singular, dual, plural3To10) {
    if (value === 1) return singular;
    if (value === 2) return dual;
    if (value >= 3 && value <= 10) return plural3To10;
    return singular;
  }

  function padTwo(num) {
    return String(num).padStart(2, '0');
  }

  /* ========================================================================
     Live Real-Time Countdown
     ======================================================================== */
  const els = {
    grid: document.getElementById('countdownGrid'),
    started: document.getElementById('countdownStarted'),
    startedTitle: document.getElementById('countdownStartedTitle'),
    startedDesc: document.getElementById('countdownStartedDesc'),
    days: document.getElementById('cd-days'),
    hours: document.getElementById('cd-hours'),
    minutes: document.getElementById('cd-minutes'),
    seconds: document.getElementById('cd-seconds'),
    daysLabel: document.getElementById('cd-days-label'),
    hoursLabel: document.getElementById('cd-hours-label'),
    minutesLabel: document.getElementById('cd-minutes-label'),
    secondsLabel: document.getElementById('cd-seconds-label'),
    cairoClockNote: document.getElementById('cairoClockNote'),
    whatsappShareLink: document.getElementById('whatsappShareLink'),
    nativeShareBtn: document.getElementById('nativeShareBtn'),
    copyLinkBtn: document.getElementById('copyLinkBtn'),
    copyLinkLabel: document.getElementById('copyLinkLabel'),
    addToCalendarBtn: document.getElementById('addToCalendarBtn'),
    toast: document.getElementById('toast'),
  };

  function formatCairoNow() {
    try {
      return new Intl.DateTimeFormat('ar-EG', {
        timeZone: EVENT_TIMEZONE,
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      }).format(new Date());
    } catch {
      return '';
    }
  }

  let countdownIntervalId = null;

  function updateCountdown() {
    const nowMs = Date.now();
    const diffMs = TARGET_UTC_MS - nowMs;

    if (els.cairoClockNote) {
      const cairoNow = formatCairoNow();
      if (cairoNow) {
        els.cairoClockNote.textContent = `الوقت الحالي في القاهرة: ${cairoNow}`;
      }
    }

    if (diffMs <= 0) {
      if (els.grid) els.grid.hidden = true;
      if (els.started) els.started.hidden = false;

      if (Math.abs(diffMs) > EVENT_DURATION_MS) {
        if (els.startedTitle) {
          els.startedTitle.textContent = 'الحمد لله الذي بنعمته تتم الصالحات';
        }
        if (els.startedDesc) {
          els.startedDesc.textContent =
            'شكراً من القلب لكل من شاركنا فرحتنا بحفل شبكة عبدالله وأسماء.';
        }
      } else {
        if (els.startedTitle) {
          els.startedTitle.textContent = 'حان موعد الفرحة!';
        }
        if (els.startedDesc) {
          els.startedDesc.textContent =
            'بدأ حفل شبكة عبدالله وأسماء الآن — أهلاً ومرحباً بكم جميعاً لتشاركونا أجمل اللحظات.';
        }
      }

      if (countdownIntervalId !== null) {
        window.clearInterval(countdownIntervalId);
        countdownIntervalId = null;
      }
      return;
    }

    const totalSeconds = Math.floor(diffMs / 1000);
    const days = Math.floor(totalSeconds / 86400);
    const hours = Math.floor((totalSeconds % 86400) / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;

    if (els.days) els.days.textContent = String(days);
    if (els.hours) els.hours.textContent = padTwo(hours);
    if (els.minutes) els.minutes.textContent = padTwo(minutes);
    if (els.seconds) els.seconds.textContent = padTwo(seconds);

    if (els.daysLabel) els.daysLabel.textContent = arabicUnitLabel(days, 'يوم', 'يومان', 'أيام');
    if (els.hoursLabel) els.hoursLabel.textContent = arabicUnitLabel(hours, 'ساعة', 'ساعتان', 'ساعات');
    if (els.minutesLabel) els.minutesLabel.textContent = arabicUnitLabel(minutes, 'دقيقة', 'دقيقتان', 'دقائق');
    if (els.secondsLabel) els.secondsLabel.textContent = arabicUnitLabel(seconds, 'ثانية', 'ثانيتان', 'ثوانٍ');
  }

  updateCountdown();
  countdownIntervalId = window.setInterval(updateCountdown, 1000);

  // Refresh immediately when visitor returns to the tab
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      updateCountdown();
    }
  });

  /* ========================================================================
     Toast Feedback Helper
     ======================================================================== */
  let toastTimer = null;

  function showToast(message) {
    if (!els.toast) return;
    els.toast.textContent = message;
    els.toast.hidden = false;
    window.requestAnimationFrame(() => {
      els.toast.classList.add('is-visible');
    });

    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      els.toast.classList.remove('is-visible');
      window.setTimeout(() => {
        if (!els.toast.classList.contains('is-visible')) {
          els.toast.hidden = true;
        }
      }, 260);
    }, 3200);
  }

  /* ========================================================================
     Sharing (WhatsApp + Web Share API + Reliable Clipboard Fallback)
     ======================================================================== */
  function getInvitationUrl() {
    const { origin, pathname } = window.location;
    if (origin && origin !== 'null' && /^https?:\/\//i.test(origin)) {
      return `${origin}${pathname}`;
    }
    return 'https://abdullah-asmaa-engagement-invitation.vercel.app/';
  }

  function getFullShareMessage() {
    return `${SHARE_TEXT}\n${getInvitationUrl()}`;
  }

  // Keep WhatsApp anchor synced with live production URL
  if (els.whatsappShareLink) {
    const waUrl = `https://wa.me/?text=${encodeURIComponent(getFullShareMessage())}`;
    els.whatsappShareLink.href = waUrl;
  }

  async function copyTextToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fall through to legacy textarea fallback
      }
    }

    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.top = '-9999px';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(textarea);
      return copied;
    } catch {
      return false;
    }
  }

  async function handleCopyFallback(copyOnlyUrl = false) {
    const payload = copyOnlyUrl ? getInvitationUrl() : getFullShareMessage();
    const ok = await copyTextToClipboard(payload);

    if (ok) {
      showToast(
        copyOnlyUrl
          ? 'تم نسخ رابط الدعوة بنجاح!'
          : 'تم نسخ رسالة ورابط الدعوة بنجاح!'
      );
      if (els.copyLinkLabel) {
        const originalText = 'نسخ رابط الدعوة';
        els.copyLinkLabel.textContent = 'تم النسخ ✓';
        window.setTimeout(() => {
          els.copyLinkLabel.textContent = originalText;
        }, 2500);
      }
    } else {
      showToast('تعذر النسخ التلقائي — يرجى نسخ الرابط من شريط العنوان.');
    }
  }

  if (els.nativeShareBtn) {
    els.nativeShareBtn.addEventListener('click', async () => {
      const url = getInvitationUrl();
      if (typeof navigator.share === 'function') {
        try {
          await navigator.share({
            title: 'دعوة حفل شبكة عبدالله وأسماء',
            text: SHARE_TEXT,
            url,
          });
          showToast('تمت مشاركة الدعوة بنجاح!');
          return;
        } catch (err) {
          if (err && err.name === 'AbortError') {
            return; // Visitor cancelled native share sheet
          }
          // Fall through to clipboard fallback on non-abort error
        }
      }

      await handleCopyFallback(false);
    });
  }

  if (els.copyLinkBtn) {
    els.copyLinkBtn.addEventListener('click', async () => {
      await handleCopyFallback(true);
    });
  }

  /* ========================================================================
     Save Event to Calendar (.ics Download)
     ======================================================================== */
  function formatIcsUtc(ms) {
    const d = new Date(ms);
    const yyyy = d.getUTCFullYear();
    const mm = padTwo(d.getUTCMonth() + 1);
    const dd = padTwo(d.getUTCDate());
    const hh = padTwo(d.getUTCHours());
    const mi = padTwo(d.getUTCMinutes());
    const ss = padTwo(d.getUTCSeconds());
    return `${yyyy}${mm}${dd}T${hh}${mi}${ss}Z`;
  }

  if (els.addToCalendarBtn) {
    els.addToCalendarBtn.addEventListener('click', () => {
      const startUtc = formatIcsUtc(TARGET_UTC_MS);
      const endUtc = formatIcsUtc(TARGET_UTC_MS + 4 * 60 * 60 * 1000);
      const stampUtc = formatIcsUtc(Date.now());
      const invitationUrl = getInvitationUrl();

      const icsContent = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Abdullah & Asmaa//Engagement Invitation//AR',
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH',
        'BEGIN:VEVENT',
        `UID:abdullah-asmaa-engagement-20270129@invitation`,
        `DTSTAMP:${stampUtc}`,
        `DTSTART:${startUtc}`,
        `DTEND:${endUtc}`,
        'SUMMARY:حفل شبكة عبدالله وأسماء',
        `DESCRIPTION:${SHARE_TEXT}\\nموقع القاعة: ${MAPS_URL}\\nرابط الدعوة: ${invitationUrl}`,
        `LOCATION:${MAPS_URL}`,
        `URL:${invitationUrl}`,
        'END:VEVENT',
        'END:VCALENDAR',
      ].join('\r\n');

      const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = 'abdullah-asmaa-engagement.ics';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);

      showToast('تم تحميل ملف التقويم لحفظ الموعد!');
    });
  }

  /* ========================================================================
     Subtle Scroll Reveal
     ======================================================================== */
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('js-enhanced');
    const sections = document.querySelectorAll('.section-reveal');
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-inview');
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    sections.forEach((sec) => observer.observe(sec));
  }

  /* ========================================================================
     Lightweight Luxury Gold Ambient Particles (Canvas)
     ======================================================================== */
  const canvas = document.getElementById('goldParticles');
  if (canvas && !prefersReducedMotion) {
    const ctx = canvas.getContext('2d');
    if (ctx) {
      let width = 0;
      let height = 0;
      let particles = [];
      let rafId = null;

      function resizeCanvas() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const count = width < 600 ? 22 : 38;
        particles = Array.from({ length: count }, () => ({
          x: Math.random() * width,
          y: Math.random() * height,
          r: Math.random() * 1.6 + 0.5,
          vx: (Math.random() - 0.5) * 0.16,
          vy: -(Math.random() * 0.25 + 0.08),
          alpha: Math.random() * 0.5 + 0.15,
          phase: Math.random() * Math.PI * 2,
        }));
      }

      function drawParticles() {
        ctx.clearRect(0, 0, width, height);
        for (const p of particles) {
          p.x += p.vx;
          p.y += p.vy;
          p.phase += 0.015;

          if (p.y < -8) {
            p.y = height + 8;
            p.x = Math.random() * width;
          }
          if (p.x < -8) p.x = width + 8;
          if (p.x > width + 8) p.x = -8;

          const twinkle = p.alpha * (0.65 + 0.35 * Math.sin(p.phase));
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(235, 200, 102, ${twinkle.toFixed(3)})`;
          ctx.fill();
        }
        rafId = window.requestAnimationFrame(drawParticles);
      }

      resizeCanvas();
      drawParticles();

      let resizeTimeout = null;
      window.addEventListener('resize', () => {
        if (resizeTimeout) window.clearTimeout(resizeTimeout);
        resizeTimeout = window.setTimeout(resizeCanvas, 200);
      });

      document.addEventListener('visibilitychange', () => {
        if (document.hidden && rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        } else if (!document.hidden && rafId === null) {
          drawParticles();
        }
      });
    }
  }
})();
