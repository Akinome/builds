'use strict';
'require view';
'require rpc';
'require poll';

var callApps = rpc.declare({
	object: 'appflow',
	method: 'apps',
	params: [ 'limit', 'sort' ],
	expect: { apps: [] }
});

var callFan = rpc.declare({
	object: 'luci.fan',
	method: 'getStatus',
	expect: {}
});

var callDDNS = rpc.declare({
	object: 'luci.ddns',
	method: 'get_services_status',
	expect: {}
});

var STYLE = [
	'.sumpanel-row{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;',
	'padding:7px 0;border-bottom:1px solid rgba(128,128,128,.18)}',
	'.sumpanel-row:last-child{border-bottom:none}',
	'.sumpanel-key{flex:1 1 130px;min-width:110px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
	'.sumpanel-val{flex:0 0 auto;white-space:nowrap}',
	'.sumpanel-sub{flex:1 1 100%;font-size:90%;opacity:.72}',
	'.sumpanel-link{margin-top:10px;display:inline-block}'
].join('');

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

function row(key, val, sub) {
	var kids = [
		E('span', { 'class': 'sumpanel-key' }, [ key ]),
		E('span', { 'class': 'sumpanel-val' }, [ val ])
	];
	if (sub)
		kids.push(E('span', { 'class': 'sumpanel-sub' }, [ sub ]));
	return E('div', { 'class': 'sumpanel-row' }, kids);
}

return view.extend({
	load: function() {
		return Promise.all([
			callApps(12, 'rate').then(function(a) { return a || []; })
				.catch(function() { return []; }),
			callFan().catch(function() { return {}; }),
			callDDNS().catch(function() { return {}; })
		]);
	},

	renderApps: function(apps) {
		var list = (apps || []).map(function(a) {
			return row(
				esc(a.name),
				fmtRate(a.rate_down) + ' ↓  ' + fmtRate(a.rate_up) + ' ↑',
				fmtBytes(a.bytes_total) + ' 累计 · ' + a.flows + ' 连接'
			);
		});

		if (!list.length)
			list.push(row('暂无流量', ''));

		return E('div', {}, list);
	},

	renderFan: function(f) {
		var t = function(v) { return (v == null) ? '-' : v + '°C'; };
		return E('div', {}, [
			row('风扇转速', (f.fan_rpm == null ? '-' : f.fan_rpm + ' RPM')),
			row('PWM / 占空比', (f.fan_pwm == null ? '-' : f.fan_pwm + ' / ' + f.fan_percentage + '%')),
			row('模式', (f.fan_mode_desc || '-') + (f.uci_preset ? '（' + f.uci_preset + '）' : '')),
			row('CPU / 板', t(f.temp_cpu) + ' / ' + t(f.temp_board)),
			row('WiFi 2.4 / 5 / 6G', t(f.wifi_24g) + ' / ' + t(f.wifi_5g) + ' / ' + t(f.wifi_6g))
		]);
	},

	renderDDNS: function(svc) {
		var names = Object.keys(svc || {});
		var list = names.map(function(n) {
			var s = svc[n] || {};
			return row(
				esc(n),
				esc(s.ip || '-'),
				'上次 ' + esc(s.last_update || '-') +
				' · 下次检查 ' + esc(s.next_check || s.next_update || '-')
			);
		});

		if (!list.length)
			list.push(row('没有启用中的 DDNS 服务', ''));

		return E('div', {}, list);
	},

	section: function(title, body, link, linkText) {
		return E('div', { 'class': 'cbi-section' }, [
			E('h3', {}, [ title ]),
			body,
			link ? E('a', { 'class': 'sumpanel-link', 'href': link }, [ linkText ]) : ''
		]);
	},

	render: function(res) {
		var self = this;
		var apps = res[0] || [], fan = res[1] || {}, ddns = res[2] || {};

		this.appsBox = this.renderApps(apps);
		this.fanBox = this.renderFan(fan);
		this.ddnsBox = this.renderDDNS(ddns);

		poll.add(function() {
			return Promise.all([
				callApps(12, 'rate').then(function(a) { return a || []; })
					.catch(function() { return []; }),
				callFan().catch(function() { return {}; }),
				callDDNS().catch(function() { return {}; })
			]).then(function(r) {
				self.appsBox.replaceWith(self.appsBox = self.renderApps(r[0]));
				self.fanBox.replaceWith(self.fanBox = self.renderFan(r[1]));
				self.ddnsBox.replaceWith(self.ddnsBox = self.renderDDNS(r[2]));
			});
		}, 5);

		return E('div', {}, [
			E('style', {}, [ STYLE ]),
			E('h2', {}, [ '综合面板' ]),
			this.section('应用流量（近 30 秒速率）', this.appsBox,
				L.url('admin/appflow'), '完整应用流量页 →'),
			this.section('风扇与温度', this.fanBox,
				L.url('admin/system/fan'), '风扇设置 →'),
			this.section('DDNS 状态', this.ddnsBox,
				L.url('admin/services/ddns'), 'DDNS 设置 →')
		]);
	},

	handleSaveApply: null,
	handleSave: null,
	handleReset: null
});
