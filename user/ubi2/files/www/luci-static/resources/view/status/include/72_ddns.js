'use strict';
'require baseclass';
'require rpc';
'require uci';

var callDDNS = rpc.declare({
	object: 'luci.ddns',
	method: 'get_services_status',
	expect: {}
});

return baseclass.extend({
	title: 'DDNS 状态',

	load: function() {
		return Promise.all([
			callDDNS().catch(function() { return {}; }),
			uci.load('ddns').catch(function() {})
		]);
	},

	render: function(data) {
		var services = (data && data[0]) || {};
		var names = Object.keys(services);

		var rows = names.map(function(n) {
			var s = services[n] || {};
			return E('tr', { 'class': 'tr' }, [
				E('td', { 'class': 'td left', 'data-title': '服务' }, [ n ]),
				E('td', { 'class': 'td left', 'data-title': '域名' },
					[ uci.get('ddns', n, 'lookup_host') || '-' ]),
				E('td', { 'class': 'td', 'data-title': 'IP' }, [ s.ip || 'No Data' ]),
				E('td', { 'class': 'td', 'data-title': '上次更新' }, [ s.last_update || 'Unknown' ]),
				E('td', { 'class': 'td', 'data-title': '下次检查' },
					[ s.next_check || s.next_update || 'Unknown' ])
			]);
		});

		if (!rows.length)
			rows.push(E('tr', { 'class': 'tr placeholder' }, [
				E('td', { 'class': 'td', 'colspan': 5 }, [ '没有启用中的 DDNS 服务' ])
			]));

		return E('div', {}, [
			E('table', { 'class': 'table' }, [
				E('thead', {}, [
					E('tr', { 'class': 'tr table-titles' }, [
						E('th', { 'class': 'th left' }, [ '服务' ]),
						E('th', { 'class': 'th left' }, [ '域名' ]),
						E('th', { 'class': 'th' }, [ 'IP' ]),
						E('th', { 'class': 'th' }, [ '上次更新' ]),
						E('th', { 'class': 'th' }, [ '下次检查' ])
					])
				]),
				E('tbody', {}, rows)
			]),
			E('p', { 'style': 'margin-top:8px' }, [
				E('a', { 'href': L.url('admin/services/ddns') }, [ 'DDNS 设置 →' ])
			])
		]);
	}
});
