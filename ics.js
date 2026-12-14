/* Builds the calendar file and Google Calendar link from config.json.
   Used by the page and by the publish step in Settings. */
(function (root) {
  function pad(n) { return String(n).padStart(2, '0'); }

  function utcStamp(d) {
    d = new Date(d);
    return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + 'T' +
      pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + pad(d.getUTCSeconds()) + 'Z';
  }

  function esc(s) {
    return String(s || '')
      .replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,')
      .replace(/\r?\n/g, '\\n');
  }

  function byteLen(ch) { return unescape(encodeURIComponent(ch)).length; }

  // RFC 5545: lines longer than 75 octets are folded with CRLF + space
  function fold(line) {
    var out = [], cur = '', len = 0, limit = 75;
    for (var i = 0; i < line.length; i++) {
      var ch = line[i];
      // keep surrogate pairs together
      if (/[\uD800-\uDBFF]/.test(ch) && i + 1 < line.length) { ch += line[++i]; }
      var b = byteLen(ch);
      if (len + b > limit) { out.push(cur); cur = ' '; len = 1; limit = 75; }
      cur += ch; len += b;
    }
    out.push(cur);
    return out.join('\r\n');
  }

  function location(c) {
    return [c.venue, c.address].filter(Boolean).join(', ');
  }

  function description(c, url) {
    var parts = [];
    if (c.message) parts.push(c.message);
    if (c.schedule && c.schedule.length) {
      parts.push('The plan:\n' + c.schedule.map(function (s) {
        return (s.time ? s.time + ' - ' : '') + s.title + (s.note ? ' (' + s.note + ')' : '');
      }).join('\n'));
    }
    if (c.dressCode) parts.push('Dress code: ' + c.dressCode);
    if (url) parts.push(url);
    return parts.join('\n\n');
  }

  function buildICS(c, url) {
    var lines = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Russie Day//Invite//EN',
      'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      'UID:russie-day-' + utcStamp(c.start) + '@russieday',
      'DTSTAMP:' + utcStamp(new Date()),
      'DTSTART:' + utcStamp(c.start),
      'DTEND:' + utcStamp(c.end || c.start),
      'SUMMARY:' + esc(c.title || 'Russie Day'),
      location(c) ? 'LOCATION:' + esc(location(c)) : '',
      'DESCRIPTION:' + esc(description(c, url)),
      url ? 'URL:' + url : '',
      'BEGIN:VALARM', 'ACTION:DISPLAY',
      'DESCRIPTION:' + esc((c.title || 'Russie Day') + ' is tomorrow!'),
      'TRIGGER:-P1D', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'
    ];
    return lines.filter(Boolean).map(fold).join('\r\n') + '\r\n';
  }

  function googleLink(c, url) {
    var q = new URLSearchParams({
      action: 'TEMPLATE',
      text: c.title || 'Russie Day',
      dates: utcStamp(c.start) + '/' + utcStamp(c.end || c.start),
      details: description(c, url),
      location: location(c)
    });
    return 'https://calendar.google.com/calendar/render?' + q.toString();
  }

  var api = { buildICS: buildICS, googleLink: googleLink };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RussieICS = api;
})(this);
