'use strict';
'require baseclass';
'require rpc';

var callFan = rpc.declare({
	object: 'luci.fan',
	method: 'getStatus',
	expect: {}
});

function t(v) { return (v == null) ? '-' : v + '°C'; }

return baseclass.extend({
	title: '风扇与温度',

	load: function() {
		return callFan().catch(function() { return {}; });
	},

	render: function(f) {
		f = f || {};

		var row = function(label, value) {
			return E('tr', { 'class': 'tr' }, [
				E('td', { 'class': 'td left', 'width': '33%' }, [ label ]),
				E('td', { 'class': 'td left' }, [ value ])
			]);
		};

		return E('div', {}, [
			E('table', { 'class': 'table' }, [
				row('风扇转速', (f.fan_rpm == null ? '-' : f.fan_rpm + ' RPM')),
				row('PWM / 占空比', (f.fan_pwm == null ? '-' : f.fan_pwm + ' / ' + f.fan_percentage + '%')),
				row('模式', (f.fan_mode_desc || '-') + (f.uci_preset ? '（' + f.uci_preset + '）' : '')),
				row('CPU / 板', t(f.temp_cpu) + ' / ' + t(f.temp_board)),
				row('WiFi 2.4 / 5 / 6G', t(f.wifi_24g) + ' / ' + t(f.wifi_5g) + ' / ' + t(f.wifi_6g))
			]),
			E('p', { 'style': 'margin-top:8px' }, [
				E('a', { 'href': L.url('admin/system/fan') }, [ '风扇设置 →' ])
			])
		]);
	}
});
