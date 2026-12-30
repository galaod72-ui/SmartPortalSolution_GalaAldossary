document.getElementById('csv').addEventListener('click', function () {
  var rows = Array.from(document.querySelectorAll('#tbl tr')).map(function (row) {
    return Array.from(row.cells)
      .map(function (cell) {
        var text = cell.textContent.replace(/\s+/g, ' ').trim().replace(/"/g, '""');
        return '"' + text + '"';
      })
      .join(',');
  });
  var blob = new Blob(['\ufeff' + rows.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  var url = URL.createObjectURL(blob);
  var link = document.createElement('a');
  link.href = url;
  link.download = 'qiyas-departments-kpis.csv';
  link.click();
  URL.revokeObjectURL(url);
});
