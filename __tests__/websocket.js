import { WebSocket } from 'ws';
import http from 'http';
import { startup } from '../src/server/websocket.js';

test('survives a client sending a malformed frame', async () => {
	const app = {};
	const server = http.createServer();
	startup(server, app, async () => ({ authenticated: false, authorized: false }));
	await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));

	const socket = await new Promise((resolve, reject) => {
		const request = http.request({ host: '127.0.0.1', port: server.address().port, path: '/stream', headers: {
			Connection: 'Upgrade',
			Upgrade: 'websocket',
			'Sec-WebSocket-Version': '13',
			'Sec-WebSocket-Key': 'dGhlIHNhbXBsZSBub25jZQ==',
		}});
		request.on('upgrade', (response, socket) => resolve(socket));
		request.on('error', reject);
		request.end();
	});
	const closed = new Promise(resolve => socket.on('close', resolve));
	socket.on('error', () => {});
	socket.on('data', () => {});
	// An unmasked text frame, which clients aren't allowed to send
	socket.write(Buffer.from([0x81, 0x01, 0x61]));
	await closed;

	expect(server.listening).toBe(true);
	await new Promise(resolve => server.close(resolve));
});

test('refuses a large message from a client', async () => {
	const server = http.createServer();
	startup(server, {}, async () => ({ authenticated: true, authorized: true }));
	await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));

	const ws = new WebSocket(`ws://127.0.0.1:${server.address().port}/stream`);
	ws.on('open', () => ws.send('a'.repeat(2000)));
	const code = await new Promise(resolve => ws.on('close', resolve));

	expect(code).toBe(1009);
	await new Promise(resolve => server.close(resolve));
});
