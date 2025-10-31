import fetch from 'node-fetch';

const API_BASE = 'http://localhost:5173/ingest';
const SOURCES = [
	'2f9f02f6-6880-45c7-ab6b-6d58cd212976',
	'95d79256-7664-4bc7-bb3c-b8f2264fe6a2',
	'de8b1f6a-111c-4f8b-b879-12e90f7806a6',
	'2a0d3204-d637-436e-852a-679b1ccec2ec'
];

const EVENT_TYPES = {
	normal: [
		'Login',
		'Logout',
		'Session Created',
		'Session Ended',
		'API Request',
		'API Response',
		'Heartbeat'
	],
	suspicious: [
		'Invalid Credentials',
		'Forced Logout',
		'Session Mismatch',
		'Permission Denied',
		'Access Attempt'
	],
	critical: ['System Error', 'Token Expired']
};

const USER_AGENTS = {
	browsers: [
		'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
		'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
		'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
		'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0',
		'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Safari/605.1.15'
	],
	mobile: [
		'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1',
		'Mozilla/5.0 (Linux; Android 13; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
		'Mozilla/5.0 (iPad; CPU OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1'
	],
	api: ['curl/8.2.1', 'PostmanRuntime/7.39.0', 'axios/1.6.2', 'python-requests/2.31.0'],
	suspicious: [
		'python-requests/2.25.0',
		'Go-http-client/1.1',
		'Mozilla/4.0 (compatible; MSIE 6.0; Windows NT 5.1)',
		'Scrapy/2.11.0'
	]
};

const LEGITIMATE_USERS = [
	{ email: 'alice.johnson@company.com', ip: '192.168.1.100', sessionId: 'sess_alice_stable' },
	{ email: 'bob.smith@company.com', ip: '192.168.1.101', sessionId: 'sess_bob_stable' },
	{ email: 'carol.white@company.com', ip: '192.168.1.102', sessionId: 'sess_carol_stable' },
	{ email: 'david.brown@company.com', ip: '192.168.1.103', sessionId: 'sess_david_stable' },
	{ email: 'emma.davis@company.com', ip: '192.168.1.104', sessionId: 'sess_emma_stable' }
];

const ATTACKER_IPS = ['45.142.212.61', '185.220.101.32', '91.219.237.244', '194.26.192.64'];

// Realistic IP ranges
function generateLegitimateIP() {
	const ranges = ['192.168.1', '10.0.0', '172.16.0'];
	const range = ranges[Math.floor(Math.random() * ranges.length)];
	return `${range}.${Math.floor(Math.random() * 255)}`;
}

function generateSuspiciousIP() {
	return ATTACKER_IPS[Math.floor(Math.random() * ATTACKER_IPS.length)];
}

function randomChoice(arr) {
	return arr[Math.floor(Math.random() * arr.length)];
}

function generateSessionId() {
	return `sess_${Math.random().toString(36).substring(2, 15)}`;
}

function generateDeviceId() {
	return `device_${Math.random().toString(36).substring(2, 10)}`;
}

// === NORMAL ACTIVITY PATTERNS ===

async function simulateNormalUserActivity(source) {
	const user = randomChoice(LEGITIMATE_USERS);
	const userAgent = randomChoice([...USER_AGENTS.browsers, ...USER_AGENTS.mobile]);

	// Normal login
	await sendEvent(source, {
		eventName: 'User Login',
		eventType: 'Login',
		ipAddress: user.ip,
		ownerEmail: user.email,
		userAgent,
		sessionId: user.sessionId,
		deviceId: generateDeviceId()
	});

	// Session created
	await delay(500);
	await sendEvent(source, {
		eventName: 'Session Initialized',
		eventType: 'Session Created',
		ipAddress: user.ip,
		ownerEmail: user.email,
		userAgent,
		sessionId: user.sessionId,
		deviceId: generateDeviceId()
	});

	// Some API requests
	const apiCalls = Math.floor(Math.random() * 5) + 2;
	for (let i = 0; i < apiCalls; i++) {
		await delay(Math.random() * 2000 + 500);
		await sendEvent(source, {
			eventName: 'API Call',
			eventType: 'API Request',
			ipAddress: user.ip,
			ownerEmail: user.email,
			userAgent,
			sessionId: user.sessionId,
			deviceId: generateDeviceId()
		});
	}

	// Heartbeat
	await delay(1000);
	await sendEvent(source, {
		eventName: 'Keep Alive',
		eventType: 'Heartbeat',
		ipAddress: user.ip,
		ownerEmail: user.email,
		userAgent,
		sessionId: user.sessionId,
		deviceId: generateDeviceId()
	});
}

// === ATTACK PATTERNS ===

// Pattern 1: Brute Force Attack
async function simulateBruteForce(source) {
	const attackerIP = generateSuspiciousIP();
	const targetEmails = [
		'admin@company.com',
		'root@company.com',
		'alice.johnson@company.com',
		'support@company.com'
	];

	console.log(`🔴 [ATTACK] Brute Force from ${attackerIP}`);

	for (let i = 0; i < 8; i++) {
		await sendEvent(source, {
			eventName: 'Failed Login Attempt',
			eventType: 'Invalid Credentials',
			ipAddress: attackerIP,
			ownerEmail: randomChoice(targetEmails),
			userAgent: randomChoice(USER_AGENTS.suspicious),
			sessionId: generateSessionId(),
			deviceId: generateDeviceId()
		});
		await delay(Math.random() * 1000 + 200); // Rapid attempts
	}
}

// Pattern 2: Session Hijacking
async function simulateSessionHijacking(source) {
	const victim = randomChoice(LEGITIMATE_USERS);
	const attackerIP = generateSuspiciousIP();

	console.log(`🔴 [ATTACK] Session Hijacking - Victim: ${victim.email}`);

	// Legitimate user activity
	await sendEvent(source, {
		eventName: 'User Login',
		eventType: 'Login',
		ipAddress: victim.ip,
		ownerEmail: victim.email,
		userAgent: randomChoice(USER_AGENTS.browsers),
		sessionId: victim.sessionId,
		deviceId: generateDeviceId()
	});

	await delay(2000);

	// Attacker uses stolen session from different IP
	await sendEvent(source, {
		eventName: 'Suspicious API Call',
		eventType: 'API Request',
		ipAddress: attackerIP,
		ownerEmail: victim.email,
		userAgent: randomChoice(USER_AGENTS.suspicious),
		sessionId: victim.sessionId, // Same session!
		deviceId: generateDeviceId()
	});

	await delay(1000);

	// More suspicious activity
	await sendEvent(source, {
		eventName: 'Unauthorized Access',
		eventType: 'Permission Denied',
		ipAddress: attackerIP,
		ownerEmail: victim.email,
		userAgent: randomChoice(USER_AGENTS.suspicious),
		sessionId: victim.sessionId,
		deviceId: generateDeviceId()
	});
}

// Pattern 3: Credential Stuffing
async function simulateCredentialStuffing(source) {
	const attackerIP = generateSuspiciousIP();
	const targetAccounts = [
		'user1@company.com',
		'user2@company.com',
		'user3@company.com',
		'user4@company.com',
		'user5@company.com',
		'admin@company.com',
		'support@company.com'
	];

	console.log(`🔴 [ATTACK] Credential Stuffing from ${attackerIP}`);

	for (let i = 0; i < 10; i++) {
		await sendEvent(source, {
			eventName: 'Login Attempt',
			eventType: i % 3 === 0 ? 'Invalid Credentials' : 'Login',
			ipAddress: attackerIP,
			ownerEmail: randomChoice(targetAccounts),
			userAgent: randomChoice(USER_AGENTS.api),
			sessionId: generateSessionId(),
			deviceId: generateDeviceId()
		});
		await delay(Math.random() * 500 + 100); // Very fast
	}
}

// Pattern 4: Impossible Travel
async function simulateImpossibleTravel(source) {
	const user = randomChoice(LEGITIMATE_USERS);
	const distantIP = '203.45.67.89'; // Simulate distant location

	console.log(`🔴 [ATTACK] Impossible Travel - User: ${user.email}`);

	// Login from legitimate location
	await sendEvent(source, {
		eventName: 'User Login',
		eventType: 'Login',
		ipAddress: user.ip,
		ownerEmail: user.email,
		userAgent: randomChoice(USER_AGENTS.browsers),
		sessionId: generateSessionId(),
		deviceId: generateDeviceId()
	});

	await delay(30000); // 30 seconds later (impossible to travel)

	// Login from distant location
	await sendEvent(source, {
		eventName: 'Suspicious Login',
		eventType: 'Login',
		ipAddress: distantIP,
		ownerEmail: user.email,
		userAgent: randomChoice(USER_AGENTS.mobile),
		sessionId: generateSessionId(),
		deviceId: generateDeviceId()
	});
}

// Pattern 5: Automated Bot Activity
async function simulateBotActivity(source) {
	const botIP = generateSuspiciousIP();
	const sessionId = generateSessionId();

	console.log(`🔴 [ATTACK] Bot Activity from ${botIP}`);

	// Rapid fire requests
	for (let i = 0; i < 25; i++) {
		await sendEvent(source, {
			eventName: 'Automated Request',
			eventType: 'API Request',
			ipAddress: botIP,
			ownerEmail: null,
			userAgent: randomChoice(USER_AGENTS.suspicious),
			sessionId,
			deviceId: generateDeviceId()
		});
		await delay(Math.random() * 200 + 50); // Very rapid
	}
}

// Pattern 6: After Hours Suspicious Activity
async function simulateAfterHoursActivity(source) {
	const user = randomChoice(LEGITIMATE_USERS);
	const suspiciousIP = generateSuspiciousIP();

	console.log(`🔴 [ATTACK] After Hours Activity - User: ${user.email}`);

	for (let i = 0; i < 6; i++) {
		await sendEvent(source, {
			eventName: 'Off Hours Access',
			eventType: Math.random() > 0.5 ? 'API Request' : 'Access Attempt',
			ipAddress: suspiciousIP,
			ownerEmail: user.email,
			userAgent: randomChoice(USER_AGENTS.api),
			sessionId: generateSessionId(),
			deviceId: generateDeviceId()
		});
		await delay(Math.random() * 3000 + 1000);
	}
}

// === HELPER FUNCTIONS ===

async function sendEvent(source, payload) {
	try {
		const res = await fetch(`${API_BASE}/${source}`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(payload)
		});
		
		const status = res.status === 200 ? '✅' : '❌';
		const emoji = EVENT_TYPES.suspicious.includes(payload.eventType) ? '🔴' : '🟢';
		
		console.log(
			`${emoji} ${status} [${source.substring(0, 8)}...] ${payload.eventType} - ${payload.ownerEmail || 'N/A'} - ${payload.ipAddress}`
		);
	} catch (err) {
		console.error('❌ Failed to send event:', err.message);
	}
}

function delay(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

// === SIMULATION ORCHESTRATOR ===

async function runRealisticSimulation() {
	console.log('🚀 Starting Realistic Security Event Simulator...\n');
	console.log('Legend:');
	console.log('🟢 = Normal Activity');
	console.log('🔴 = Suspicious/Attack Activity\n');
	console.log('================================================\n');

	while (true) {
		const source = randomChoice(SOURCES);
		const roll = Math.random();

		try {
			if (roll < 0.6) {
				// 60% normal activity
				await simulateNormalUserActivity(source);
				await delay(Math.random() * 3000 + 2000);
			} else if (roll < 0.70) {
				// 10% brute force
				await simulateBruteForce(source);
				await delay(5000);
			} else if (roll < 0.78) {
				// 8% credential stuffing
				await simulateCredentialStuffing(source);
				await delay(5000);
			} else if (roll < 0.85) {
				// 7% session hijacking
				await simulateSessionHijacking(source);
				await delay(5000);
			} else if (roll < 0.90) {
				// 5% bot activity
				await simulateBotActivity(source);
				await delay(5000);
			} else if (roll < 0.95) {
				// 5% impossible travel
				await simulateImpossibleTravel(source);
				await delay(5000);
			} else {
				// 5% after hours activity
				await simulateAfterHoursActivity(source);
				await delay(5000);
			}
		} catch (err) {
			console.error('❌ Error in simulation:', err.message);
		}

		// Random delay between scenarios
		await delay(Math.random() * 2000 + 1000);
	}
}

// === QUICK TEST MODE ===

async function runQuickTest() {
	console.log('🧪 Running Quick Test - All Attack Patterns...\n');
	
	const source = SOURCES[0];
	
	console.log('Testing Normal Activity...');
	await simulateNormalUserActivity(source);
	await delay(2000);
	
	console.log('\nTesting Brute Force...');
	await simulateBruteForce(source);
	await delay(2000);
	
	console.log('\nTesting Credential Stuffing...');
	await simulateCredentialStuffing(source);
	await delay(2000);
	
	console.log('\nTesting Session Hijacking...');
	await simulateSessionHijacking(source);
	await delay(2000);
	
	console.log('\nTesting Bot Activity...');
	await simulateBotActivity(source);
	await delay(2000);
	
	console.log('\nTesting Impossible Travel...');
	await simulateImpossibleTravel(source);
	await delay(2000);
	
	console.log('\nTesting After Hours Activity...');
	await simulateAfterHoursActivity(source);
	
	console.log('\n✅ Quick test complete!');
}

// === ENTRY POINT ===

const args = process.argv.slice(2);

if (args.includes('--test')) {
	runQuickTest();
} else {
	runRealisticSimulation();
}