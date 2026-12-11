// Throwaway stub of the KM40 API for a database-free visual check.
// Synthetic data only. Run: node tools/stub-api.mjs  (listens on 127.0.0.1:8080),
// then: npm --prefix web run build && (cd web && npx vite preview), which proxies /api here.
import http from 'node:http';

const ELS = [
	['temp', '°C', 1, 'avg', 8, 7],
	['dewpoint', '°C', 1, 'avg', 2, 3],
	['humidity', '%', 0, 'avg', 70, 15],
	['wind', 'kt', 0, 'avg', 8, 4],
	['gust', 'kt', 0, 'max', 16, 5],
	['winddir', '°', 0, 'circular', 245, 30],
	['visibility', 'mi', 1, 'min', 9, 1],
	['ceiling', 'ft', 0, 'min', 4500, 1500],
	['sky', '%', 0, 'avg', 50, 30],
	['altimeter', 'inHg', 2, 'avg', 30.12, 0.08]
];

function series([key, unit, precision, agg, mid, amp], from, to, n) {
	const f = Date.parse(from), t = Date.parse(to);
	const step = (t - f) / n;
	const long = t - f > 2 * 86400e3;
	const points = [];
	for (let i = 0; i < n; i++) {
		const at = f + i * step;
		const day = Math.sin((at / 86400e3) * 2 * Math.PI);
		const season = Math.sin((at / (365 * 86400e3)) * 2 * Math.PI);
		let v = mid + amp * (long ? 0.6 * season : 0.8 * day) + (Math.random() - 0.5) * amp * 0.1;
		if (key === 'winddir') v = (v + 360) % 360;
		if (key === 'sky' || key === 'humidity') v = Math.max(0, Math.min(100, v));
		const spread = long ? amp * 0.9 : amp * 0.08;
		const p = { t: new Date(at).toISOString(), v };
		if (agg !== 'circular') {
			p.lo = v - spread * Math.random();
			p.hi = v + spread * Math.random();
		}
		points.push(p);
	}
	const vals = points.map((p) => p.v);
	const out = {
		element: key, unit, precision, aggregate: agg, points, hasData: true,
		min: Math.min(...points.map((p) => p.lo ?? p.v)), max: Math.max(...points.map((p) => p.hi ?? p.v)),
		minAt: points[0].t, maxAt: points[n - 1].t,
		recordHigh: mid + amp * 2, recordLow: mid - amp * 2, hasRecord: agg !== 'circular',
		recordHighDate: '2016-12-10', recordLowDate: '2013-12-09',
		prevailing: agg === 'circular' ? 247.5 : null, prevailingShare: agg === 'circular' ? 0.31 : 0,
		today: null
	};
	if (agg !== 'circular') {
		const now = new Date();
		out.today = {
			low: mid - amp * 0.7, high: mid + amp * 0.6,
			lowAt: new Date(now.getTime() - 9 * 3600e3).toISOString(),
			highAt: new Date(now.getTime() - 2 * 3600e3).toISOString()
		};
	}
	return out;
}

const current = {
	tempC: 9.4, dewpointC: 3.3, humidity: 66, windDir: 245, windKt: 8, gustKt: null,
	visibilitySM: 10, sky: 'BKN045', skyCoverPct: 75, ceilingFt: 4500, weather: '-RA',
	altimeterInHg: 30.12, precipIn: 0.04
};
const obs = () => ({
	observedAt: new Date(Date.now() - 12 * 60e3).toISOString(), ageMinutes: 12,
	raw: 'KM40 101935Z AUTO 25007KT 10SM -RA BKN045 09/03 A3012 RMK AO2 P0004', current
});

http.createServer((req, res) => {
	const u = new URL(req.url, 'http://x');
	const to = u.searchParams.get('to') || new Date().toISOString();
	const from = u.searchParams.get('from') || new Date(Date.parse(to) - 86400e3).toISOString();
	const n = Math.min(240, +(u.searchParams.get('points') || 96));
	let body;
	if (u.pathname === '/api/summary') {
		body = { station: { id: 'KM40' }, ...obs(), from, to, elements: ELS.map((e) => series(e, from, to, n)) };
	} else if (u.pathname === '/api/series') {
		const e = ELS.find((x) => x[0] === u.searchParams.get('element'));
		if (!e) { res.writeHead(400); return res.end('unknown element'); }
		body = series(e, from, to, n);
	} else if (u.pathname === '/api/latest') {
		body = obs();
	} else { res.writeHead(404); return res.end(); }
	res.writeHead(200, { 'content-type': 'application/json' });
	res.end(JSON.stringify(body));
}).listen(8080, '127.0.0.1', () => console.log('stub on 127.0.0.1:8080'));
