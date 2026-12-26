(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };

  var SAMPLE = [
    'region,January,February,March',
    'North,1240,1310,1180',
    'South,987,1024,1105',
    'East,1512,,1601'
  ].join('\n');

  var state = { rows: null, output: null, fileName: 'data.csv' };

  function toCSV(rows) {
    return '\uFEFF' + rows.map(function (row) {
      return row.map(function (cell) {
        var s = String(cell == null ? '' : cell);
        return /[",\r\n]/.test(s) || /^[+=@]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(',');
    }).join('\r\n') + '\r\n';
  }

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function buildControls() {
    var head = UNPIVOT.headerNames(state.rows);
    var box = $('id-columns');
    box.innerHTML = '';
    head.forEach(function (name, index) {
      var label = document.createElement('label');
      label.className = 'inline';
      var guess = !/^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|\d{4}|q[1-4]|week|month|year)/i.test(name);
      label.innerHTML = '<input type="checkbox" value="' + index + '"' + (guess ? ' checked' : '') + '> ' + escapeHtml(name);
      box.appendChild(label);
    });
  }

  function load(text, name) {
    var rows = UNPIVOT.parseCsv(text);
    if (!rows.length) { alert('That file is empty.'); return; }
    state.rows = rows;
    if (name) state.fileName = name;
    buildControls();
    $('workspace').classList.remove('hidden');
    $('result').classList.remove('hidden');
    render();
    $('workspace').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function render() {
    if (!state.rows) return;
    var ids = Array.prototype.slice.call($('id-columns').querySelectorAll('input:checked'))
      .map(function (input) { return Number(input.value); });
    var out = UNPIVOT.unpivot(state.rows, {
      ids: ids,
      values: 'rest',
      skipBlank: $('skip-blank').checked,
      keyName: $('key-name').value || 'field',
      valueName: $('value-name').value || 'value'
    });

    if (out.reason) {
      $('summary').innerHTML = '<span class="warn">' + escapeHtml(out.reason) + '</span>';
      $('preview').innerHTML = '';
      $('detail').innerHTML = '';
      $('download').disabled = true;
      state.output = null;
      return;
    }

    var summary = '<span class="count">' + out.total + '</span> ' + (out.total === 1 ? 'row' : 'rows') + ' became <span class="count">' + out.melted +
      '</span>, with <span class="count">' + out.ids.length + '</span> column' + (out.ids.length === 1 ? '' : 's') +
      ' kept on every one and <span class="count">' + out.values.length + '</span> melted.';
    if (out.skippedBlank) summary += ' <span class="count">' + out.skippedBlank + '</span> blank ' + (out.skippedBlank === 1 ? 'value was' : 'values were') + ' skipped.';
    $('summary').innerHTML = summary;

    $('detail').innerHTML = out.values.length
      ? '<h3>The columns that became rows</h3><p class="small mono">' + out.values.map(escapeHtml).join(' &middot; ') + '</p>'
      : '';

    var rows = out.rows;
    var html = '<tr>' + rows[0].map(function (name) { return '<th>' + escapeHtml(name) + '</th>'; }).join('') + '</tr>';
    var limit = Math.min(rows.length, 12);
    for (var r = 1; r < limit; r++) {
      html += '<tr>' + rows[r].map(function (cell) { return '<td class="mono">' + escapeHtml(cell) + '</td>'; }).join('') + '</tr>';
    }
    $('preview').innerHTML = html;
    $('more').textContent = rows.length > limit ? 'Showing the first ' + (limit - 1) + ' rows. The download has all of them.' : '';
    state.output = toCSV(rows);
    $('download').disabled = false;
  }

  // Reads a file as text. UTF-8 first, and only when the bytes are not valid UTF-8 does it
  // fall back: Windows-1256 when the high bytes look Arabic, Windows-1252 otherwise.
  // Reads a file as text. The sniffing lives in core.js so it can be tested: UTF-8
  // first, then the UTF-16 byte order marks Excel writes, then the code-page guess.
  function readFileText(file, done) {
    var reader = new FileReader();
    reader.onload = function () {
      var result = UNPIVOT.decodeBytes(new Uint8Array(reader.result));
      done(result.text, result.encoding);
    };
    reader.readAsArrayBuffer(file);
  }

  function showEncoding(encoding) {
    var note = $('encoding-note');
    if (!note) return;
    if (encoding === 'utf-8') {
      note.textContent = '';
      note.classList.add('hidden');
      return;
    }
    note.textContent = 'Read as ' + encoding + '. If the text looks wrong, save the file as CSV UTF-8 and load it again.';
    note.classList.remove('hidden');
  }

  $('drop').addEventListener('click', function () { $('file').click(); });
  $('drop').addEventListener('dragover', function (e) { e.preventDefault(); $('drop').classList.add('hot'); });
  $('drop').addEventListener('dragleave', function () { $('drop').classList.remove('hot'); });
  $('drop').addEventListener('drop', function (e) {
    e.preventDefault();
    $('drop').classList.remove('hot');
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      var file = e.dataTransfer.files[0];
      readFileText(file, function (text, encoding) { showEncoding(encoding); load(text, file.name); });
    }
  });
  $('file').addEventListener('change', function () {
    if (!this.files || !this.files[0]) return;
    var file = this.files[0];
    readFileText(file, function (text, encoding) { showEncoding(encoding); load(text, file.name); });
  });
  $('sample').addEventListener('click', function () { load(SAMPLE, 'sample-months.csv'); });
  $('paste-toggle').addEventListener('click', function () { $('paste-wrap').classList.toggle('hidden'); });
  $('paste-go').addEventListener('click', function () {
    if (!$('paste').value.trim()) return;
    load($('paste').value, 'pasted.csv');
  });
  $('id-columns').addEventListener('change', function () { if (state.rows) render(); });
  ['skip-blank', 'key-name', 'value-name'].forEach(function (id) {
    $(id).addEventListener('change', function () { if (state.rows) render(); });
  });

  $('download').addEventListener('click', function () {
    if (!state.output) return;
    var blob = new Blob([state.output], { type: 'text/csv;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = state.fileName.replace(/\.(csv|txt)$/i, '') + '-long.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  });

  $('reset').addEventListener('click', function () {
    state.rows = null;
    state.output = null;
    $('workspace').classList.add('hidden');
    $('result').classList.add('hidden');
    $('paste').value = '';
    $('file').value = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
})();
