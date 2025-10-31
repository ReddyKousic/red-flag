<script lang="ts">
	import type { PageProps } from './$types';
	import { page } from '$app/state';
	import { Check, Copy, TriangleAlert, AlertTriangle, Shield } from '@lucide/svelte';

	type EventRecord = {
		id: string;
		eventName: string;
		eventType: string;
		ownerEmail?: string | null;
		ipAddress?: string | null;
		sessionId?: string | null;
		userAgent?: string | null;
		deviceId?: string | null;
		createdAt: string | Date;
	};

	type Detection = {
		id: string;
		reason: string;
		confidence: 'Low' | 'Medium' | 'High' | 'Critical';
		category: 'Authentication' | 'Session' | 'Network' | 'Behavioral' | 'System';
		timestamp: Date;
	};

	let { data }: PageProps = $props();

	let copied = $state(false);
	const ingestUrl = `${page.url.origin}/ingest/${data.sourceDetails.uuid}`;

	async function copyUrl() {
		try {
			await navigator.clipboard.writeText(ingestUrl);
			copied = true;
			setTimeout(() => (copied = false), 2000);
		} catch (err) {
			console.error('Failed to copy:', err);
		}
	}

	function getUniqueIPs(events: EventRecord[]): number {
		const ips = new Set(events.map((e) => e.ipAddress).filter(Boolean));
		return ips.size;
	}

	function getUniqueSessions(events: EventRecord[]): number {
		const sessions = new Set(events.map((e) => e.sessionId).filter(Boolean));
		return sessions.size;
	}

	function formatTimestamp(timestamp: Date | string | null | undefined): string {
		if (!timestamp) return '—';
		try {
			const date = new Date(timestamp);
			return date.toLocaleString('en-IN', {
				year: 'numeric',
				month: 'short',
				day: '2-digit',
				hour: '2-digit',
				minute: '2-digit',
				second: '2-digit',
				hour12: true
			});
		} catch {
			return String(timestamp);
		}
	}

	// --- Enhanced Realistic Detection ---
	function detectSuspicious(events: EventRecord[]): Detection[] {
		const results: Detection[] = [];
		const ipMap = new Map<string, EventRecord[]>();
		const sessionMap = new Map<string, EventRecord[]>();
		const userEventTimeline = new Map<string, EventRecord[]>();
		const ipGeoMap = new Map<string, Set<string>>();

		// Organize data
		for (const e of events) {
			const eventDate = new Date(e.createdAt);
			
			if (e.ipAddress) {
				if (!ipMap.has(e.ipAddress)) ipMap.set(e.ipAddress, []);
				ipMap.get(e.ipAddress)!.push(e);
			}
			
			if (e.sessionId) {
				if (!sessionMap.has(e.sessionId)) sessionMap.set(e.sessionId, []);
				sessionMap.get(e.sessionId)!.push(e);
			}
			
			if (e.ownerEmail) {
				if (!userEventTimeline.has(e.ownerEmail)) userEventTimeline.set(e.ownerEmail, []);
				userEventTimeline.get(e.ownerEmail)!.push(e);
			}

			// Critical event types - immediate flagging
			if (['Invalid Credentials', 'Forced Logout', 'Session Mismatch', 'Permission Denied'].includes(e.eventType)) {
				results.push({
					id: e.id,
					reason: `Critical security event: ${e.eventType}`,
					confidence: 'Critical',
					category: 'Authentication',
					timestamp: eventDate
				});
			}
		}

		// Rule 1: Multiple failed login attempts from same IP (Brute Force)
		for (const [ip, group] of ipMap.entries()) {
			const failedLogins = group.filter(e => 
				e.eventType === 'Invalid Credentials' || e.eventName.toLowerCase().includes('fail')
			);
			
			if (failedLogins.length >= 3) {
				const timeWindow = 300000; // 5 minutes
				const sortedFails = failedLogins.sort((a, b) => 
					new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
				);
				
				for (let i = 0; i < sortedFails.length - 2; i++) {
					const timeDiff = new Date(sortedFails[i + 2].createdAt).getTime() - 
									new Date(sortedFails[i].createdAt).getTime();
					
					if (timeDiff <= timeWindow) {
						sortedFails.slice(i, i + 3).forEach(e =>
							results.push({
								id: e.id,
								reason: `Potential brute force: ${failedLogins.length} failed attempts from IP ${ip}`,
								confidence: 'High',
								category: 'Authentication',
								timestamp: new Date(e.createdAt)
							})
						);
						break;
					}
				}
			}
		}

		// Rule 2: Session hijacking - Same session, different IPs
		for (const [session, group] of sessionMap.entries()) {
			const uniqueIPs = new Set(group.map(e => e.ipAddress).filter(Boolean));
			
			if (uniqueIPs.size > 1) {
				group.forEach(e =>
					results.push({
						id: e.id,
						reason: `Possible session hijacking: Session ${session.substring(0, 8)}... used from ${uniqueIPs.size} different IPs`,
						confidence: 'High',
						category: 'Session',
						timestamp: new Date(e.createdAt)
					})
				);
			}
		}

		// Rule 3: Impossible travel - Same user, different locations in short time
		for (const [user, timeline] of userEventTimeline.entries()) {
			const sorted = timeline.sort((a, b) => 
				new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
			);
			
			for (let i = 0; i < sorted.length - 1; i++) {
				const current = sorted[i];
				const next = sorted[i + 1];
				
				if (current.ipAddress && next.ipAddress && current.ipAddress !== next.ipAddress) {
					const timeDiff = (new Date(next.createdAt).getTime() - 
									new Date(current.createdAt).getTime()) / 1000 / 60; // minutes
					
					// If IP changed within 5 minutes (unrealistic for legitimate user)
					if (timeDiff < 5) {
						[current, next].forEach(e =>
							results.push({
								id: e.id,
								reason: `Impossible travel: ${user} accessed from different IPs within ${timeDiff.toFixed(1)} minutes`,
								confidence: 'High',
								category: 'Network',
								timestamp: new Date(e.createdAt)
							})
						);
					}
				}
			}
		}

		// Rule 4: Distributed credential stuffing - Same IP, multiple users
		for (const [ip, group] of ipMap.entries()) {
			const uniqueUsers = new Set(group.map(e => e.ownerEmail).filter(Boolean));
			const failedAttempts = group.filter(e => 
				e.eventType === 'Invalid Credentials' || e.eventType === 'Permission Denied'
			);
			
			if (uniqueUsers.size >= 5 || (uniqueUsers.size >= 3 && failedAttempts.length >= 5)) {
				group.forEach(e =>
					results.push({
						id: e.id,
						reason: `Credential stuffing pattern: IP ${ip} attempted access to ${uniqueUsers.size} different accounts`,
						confidence: 'Critical',
						category: 'Authentication',
						timestamp: new Date(e.createdAt)
					})
				);
			}
		}

		// Rule 5: Rapid fire API requests (potential bot/scraper)
		for (const [session, group] of sessionMap.entries()) {
			if (group.length >= 20) {
				const timespan = (new Date(group[group.length - 1].createdAt).getTime() - 
								new Date(group[0].createdAt).getTime()) / 1000 / 60; // minutes
				
				const requestRate = group.length / Math.max(timespan, 1);
				
				if (requestRate > 10) { // More than 10 requests per minute
					group.slice(0, 5).forEach(e => // Flag first 5 events
						results.push({
							id: e.id,
							reason: `Automated activity detected: ${requestRate.toFixed(1)} requests/min from session ${session.substring(0, 8)}...`,
							confidence: 'Medium',
							category: 'Behavioral',
							timestamp: new Date(e.createdAt)
						})
					);
				}
			}
		}

		// Rule 6: Unusual activity patterns - User agent switching
		for (const [session, group] of sessionMap.entries()) {
			const userAgents = new Set(group.map(e => e.userAgent).filter(Boolean));
			
			if (userAgents.size > 2) {
				group.forEach(e =>
					results.push({
						id: e.id,
						reason: `Session anomaly: Multiple user agents (${userAgents.size}) detected in single session`,
						confidence: 'Medium',
						category: 'Session',
						timestamp: new Date(e.createdAt)
					})
				);
			}
		}

		// Rule 7: After-hours activity (potential compromise)
		const businessHours = { start: 9, end: 18 };
		for (const event of events) {
			const eventDate = new Date(event.createdAt);
			const hour = eventDate.getHours();
			const isWeekend = eventDate.getDay() === 0 || eventDate.getDay() === 6;
			
			if ((hour < businessHours.start || hour >= businessHours.end || isWeekend) && 
				['API Request', 'Access Attempt'].includes(event.eventType)) {
				
				const userEvents = userEventTimeline.get(event.ownerEmail || '') || [];
				const afterHoursCount = userEvents.filter(e => {
					const h = new Date(e.createdAt).getHours();
					const isWE = new Date(e.createdAt).getDay() === 0 || new Date(e.createdAt).getDay() === 6;
					return (h < businessHours.start || h >= businessHours.end || isWE);
				}).length;
				
				if (afterHoursCount >= 5) {
					results.push({
						id: event.id,
						reason: `Unusual timing: ${afterHoursCount} activities outside business hours`,
						confidence: 'Low',
						category: 'Behavioral',
						timestamp: eventDate
					});
				}
			}
		}

		return results;
	}

	const detections = detectSuspicious(data.sourceEvents as EventRecord[]);
	const suspiciousIds = new Set(detections.map((d) => d.id));
	const suspiciousEvents = (data.sourceEvents as EventRecord[]).filter((e) =>
		suspiciousIds.has(e.id)
	);

	// Group detections by category
	const detectionsByCategory = detections.reduce((acc, d) => {
		if (!acc[d.category]) acc[d.category] = [];
		acc[d.category].push(d);
		return acc;
	}, {} as Record<string, Detection[]>);

	const categoryColors = {
		Authentication: 'bg-red-50 border-red-200 text-red-700',
		Session: 'bg-orange-50 border-orange-200 text-orange-700',
		Network: 'bg-yellow-50 border-yellow-200 text-yellow-700',
		Behavioral: 'bg-blue-50 border-blue-200 text-blue-700',
		System: 'bg-purple-50 border-purple-200 text-purple-700'
	};

	const confidenceBadgeColors = {
		Critical: 'bg-red-600 text-white',
		High: 'bg-orange-600 text-white',
		Medium: 'bg-yellow-600 text-white',
		Low: 'bg-blue-600 text-white'
	};
</script>

<!-- Header -->
<div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
	<h1 class="text-2xl font-semibold tracking-tight text-gray-900">
		Sources: {data.sourceDetails.name}
	</h1>

	<div class="flex items-center gap-2">
		<input
			type="text"
			class="input input-sm w-[280px] truncate border-0 bg-gray-100 font-mono text-xs sm:w-[340px]"
			value={ingestUrl}
			readonly
		/>

		<button class="btn btn-ghost btn-sm flex items-center gap-1" onclick={copyUrl}>
			{#if copied}
				<Check size={16} class="text-green-600" />
			{:else}
				<Copy size={16} />
			{/if}
		</button>
	</div>
</div>

<!-- Security Status Banner -->
{#if suspiciousEvents.length > 0}
	<div class="mt-4 rounded-lg border-l-4 border-red-500 bg-red-50 p-4">
		<div class="flex items-start gap-3">
			<AlertTriangle size={24} class="text-red-600 flex-shrink-0" />
			<div>
				<h3 class="font-semibold text-red-900">Security Alert</h3>
				<p class="mt-1 text-sm text-red-700">
					{suspiciousEvents.length} suspicious {suspiciousEvents.length === 1 ? 'event' : 'events'} detected. 
					Immediate review recommended.
				</p>
			</div>
		</div>
	</div>
{:else if data.sourceEvents.length > 0}
	<div class="mt-4 rounded-lg border-l-4 border-green-500 bg-green-50 p-4">
		<div class="flex items-start gap-3">
			<Shield size={24} class="text-green-600 flex-shrink-0" />
			<div>
				<h3 class="font-semibold text-green-900">All Clear</h3>
				<p class="mt-1 text-sm text-green-700">
					No suspicious activity detected. All events appear normal.
				</p>
			</div>
		</div>
	</div>
{/if}

<!-- Events Table -->
<div class="mt-6 max-h-[480px] overflow-y-auto rounded-xl border border-gray-200 bg-white shadow-sm">
	<table class="table w-full text-sm">
		<thead class="sticky top-0 z-10 bg-gray-100 text-gray-700">
			<tr>
				<th class="px-4 py-3 text-left font-semibold">Event ID</th>
				<th class="px-4 py-3 text-left font-semibold">Type</th>
				<th class="px-4 py-3 text-left font-semibold">Owner Email</th>
				<th class="px-4 py-3 text-left font-semibold">IP Address</th>
				<th class="px-4 py-3 text-left font-semibold">Session ID</th>
				<th class="px-4 py-3 text-left font-semibold">Time</th>
			</tr>
		</thead>

		<tbody>
			{#if data.sourceEvents.length > 0}
				{#each data.sourceEvents as event (event.id)}
					<tr
						class={`border-t transition-colors ${
							suspiciousIds.has(event.id) 
								? 'bg-red-50 hover:bg-red-100' 
								: 'hover:bg-gray-50'
						}`}
					>
						<td class="max-w-40 truncate px-4 py-3 font-mono text-xs font-medium">
							<div class="flex items-center gap-2">
								{event.id.substring(0, 8)}...
								{#if suspiciousIds.has(event.id)}
									<TriangleAlert size={16} class="text-red-600 flex-shrink-0" />
								{/if}
							</div>
						</td>
						<td class="px-4 py-3">
							<span class={`inline-block rounded px-2 py-1 text-xs font-medium ${
								['Invalid Credentials', 'Forced Logout', 'Permission Denied'].includes(event.eventType)
									? 'bg-red-100 text-red-700'
									: 'bg-gray-100 text-gray-700'
							}`}>
								{event.eventType}
							</span>
						</td>
						<td class="px-4 py-3 text-gray-700">{event.ownerEmail || '—'}</td>
						<td class="px-4 py-3 font-mono text-xs text-gray-600">{event.ipAddress || '—'}</td>
						<td class="px-4 py-3 font-mono text-xs text-gray-600">
							{event.sessionId ? event.sessionId.substring(0, 12) + '...' : '—'}
						</td>
						<td class="px-4 py-3 text-gray-500 text-xs">{formatTimestamp(event.createdAt)}</td>
					</tr>
				{/each}
			{:else}
				<tr>
					<td colspan="6" class="py-8 text-center text-gray-500">
						No events recorded yet. Start ingesting data to see activity here.
					</td>
				</tr>
			{/if}
		</tbody>
	</table>
</div>

<!-- Detection & Analysis -->
<div class="mt-8 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
	<h2 class="mb-4 flex items-center gap-2 text-xl font-semibold text-gray-900">
		<Shield size={24} />
		Security Analysis
	</h2>

	{#if data.sourceEvents.length > 0}
		<!-- Metrics Grid -->
		<div class="grid grid-cols-1 gap-4 text-sm sm:grid-cols-4">
			<div class="rounded-lg border border-gray-200 bg-gradient-to-br from-blue-50 to-white p-4">
				<p class="text-xs font-medium text-gray-600 uppercase tracking-wide">Total Events</p>
				<p class="mt-2 text-3xl font-bold text-gray-900">{data.sourceEvents.length}</p>
			</div>

			<div class="rounded-lg border border-gray-200 bg-gradient-to-br from-purple-50 to-white p-4">
				<p class="text-xs font-medium text-gray-600 uppercase tracking-wide">Unique IPs</p>
				<p class="mt-2 text-3xl font-bold text-gray-900">{getUniqueIPs(data.sourceEvents as EventRecord[])}</p>
			</div>

			<div class="rounded-lg border border-gray-200 bg-gradient-to-br from-green-50 to-white p-4">
				<p class="text-xs font-medium text-gray-600 uppercase tracking-wide">Active Sessions</p>
				<p class="mt-2 text-3xl font-bold text-gray-900">{getUniqueSessions(data.sourceEvents as EventRecord[])}</p>
			</div>

			<div class="rounded-lg border border-gray-200 bg-gradient-to-br from-red-50 to-white p-4">
				<p class="text-xs font-medium text-gray-600 uppercase tracking-wide">Threats Detected</p>
				<p class="mt-2 text-3xl font-bold text-red-600">{suspiciousEvents.length}</p>
			</div>
		</div>

		{#if suspiciousEvents.length > 0}
			<!-- Detection Details -->
			<div class="mt-6">
				<h3 class="mb-4 flex items-center gap-2 text-lg font-semibold text-gray-900">
					<AlertTriangle size={20} class="text-red-600" />
					Threat Intelligence
				</h3>

				<!-- Group by Category -->
				{#each Object.entries(detectionsByCategory) as [category, categoryDetections]}
					<div class="mb-4">
						<h4 class="mb-2 text-sm font-semibold text-gray-700 uppercase tracking-wide">
							{category} ({categoryDetections.length})
						</h4>
						<div class="space-y-2">
							{#each categoryDetections as detection}
								<div class={`rounded-lg border p-3 ${categoryColors[detection.category]}`}>
									<div class="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
										<div class="flex-1">
											<div class="flex items-center gap-2 mb-1">
												<span class={`inline-block rounded px-2 py-0.5 text-xs font-bold ${confidenceBadgeColors[detection.confidence]}`}>
													{detection.confidence}
												</span>
												<span class="text-xs text-gray-600 font-mono">
													{formatTimestamp(detection.timestamp)}
												</span>
											</div>
											<p class="text-sm font-medium">{detection.reason}</p>
											<p class="mt-1 text-xs font-mono text-gray-600">Event ID: {detection.id.substring(0, 16)}...</p>
										</div>
									</div>
								</div>
							{/each}
						</div>
					</div>
				{/each}
			</div>
		{:else}
			<div class="mt-6 rounded-lg border border-green-200 bg-green-50 p-4 text-center">
				<Shield size={48} class="mx-auto text-green-600 mb-2" />
				<p class="font-semibold text-green-900">No threats detected</p>
				<p class="mt-1 text-sm text-green-700">All monitored events appear legitimate and secure.</p>
			</div>
		{/if}
	{:else}
		<div class="text-center py-8">
			<Shield size={64} class="mx-auto text-gray-300 mb-3" />
			<p class="text-gray-500">No data available for analysis yet.</p>
			<p class="mt-1 text-sm text-gray-400">Start sending events to see security insights here.</p>
		</div>
	{/if}
</div>