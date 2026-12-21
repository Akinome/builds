'use strict';
'require baseclass';
'require rpc';

var callApps = rpc.declare({
	object: 'appflow',
	method: 'apps',
	params: [ 'limit', 'sort' ],
	expect: { apps: [] }
});

function fmtRate(b) {
	b = Number(b) || 0;
	if (b < 1024) return b + ' B/s';
	if (b < 1048576) return (b / 1024).toFixed(1) + ' KB/s';
	return (b / 1048576).toFixed(2) + ' MB/s';
}

function fmtBytes(b) {
	b = Number(b) || 0;
	if (b < 1024) return b + ' B';
	if (b < 1048576) return (b / 1024).toFixed(1) + ' KB';
	if (b < 1073741824) return (b / 1048576).toFixed(1) + ' MB';
	return (b / 1073741824).toFixed(2) + ' GB';
}

function esc(s) {
	return String(s == null ? '' : s)
		.replace(/&/g, '&amp;').replace(/</g, '&lt;')
		.replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

return baseclass.extend({
	title: '应用流量（近 30 秒）',

	load: function() {
		return callApps(10, 'rate').then(function(a) { return a || []; })
			.catch(function() { return []; });
	},

	render: function(apps) {
		var rows = (apps || []).map(function(a) {
			return E('tr', { 'class': 'tr' }, [
				E('td', { 'class': 'td left', 'data-title': '应用' }, [ esc(a.name) ]),
				E('td', { 'class': 'td', 'data-title': '下行' }, [ fmtRate(a.rate_down) ]),
				E('td', { 'class': 'td', 'data-title': '上行' }, [ fmtRate(a.rate_up) ]),
				E('td', { 'class': 'td', 'data-title': '累计' }, [ fmtBytes(a.bytes_total) ]),
				E('td', { 'class': 'td', 'data-title': '连接' }, [ String(a.flows) ])
			]);
		});

		if (!rows.length)
			rows.push(E('tr', { 'class': 'tr placeholder' }, [
				E('td', { 'class': 'td', 'colspan': 5 }, [ '暂无流量' ])
			]));

		return E('div', {}, [
			E('table', { 'class': 'table' }, [
				E('thead', {}, [
					E('tr', { 'class': 'tr table-titles' }, [
						E('th', { 'class': 'th left' }, [ '应用' ]),
						E('th', { 'class': 'th' }, [ '下行' ]),
						E('th', { 'class': 'th' }, [ '上行' ]),
						E('th', { 'class': 'th' }, [ '累计' ]),
						E('th', { 'class': 'th' }, [ '连接' ])
					])
				]),
				E('tbody', {}, rows)
			]),
			E('p', { 'style': 'margin-top:8px' }, [
				E('a', { 'href': L.url('admin/appflow') }, [ '完整应用流量页 →' ])
			])
		]);
	}
});
