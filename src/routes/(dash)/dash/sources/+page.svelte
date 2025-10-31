<script lang="ts">
	import { Layers, Network, Plus, X, ArrowRight, BrushCleaning, Copy, Check } from '@lucide/svelte';
	import type { PageProps } from './$types';
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { page } from '$app/state';

	let { data }: PageProps = $props();
	let addingSource = $state(false);
	let showForm = $state(false);

	// Track copy state per row
	let copiedMap: Record<string, boolean> = $state({});

	async function copyUrl(uuid: string) {
		const ingestUrl = `${page.url.origin}/ingest/${uuid}`;
		try {
			await navigator.clipboard.writeText(ingestUrl);
			copiedMap[uuid] = true;
			setTimeout(() => (copiedMap[uuid] = false), 200);
		} catch (err) {
			console.error('Copy failed:', err);
		}
	}
</script>

<!-- Sources Table -->
<div class="mt-8">
	<h2 class="mb-4 text-lg font-semibold">All Sources ({data.allSources.length})</h2>

	{#if data.allSources.length === 0}
		<div class="py-8 text-center text-gray-500">
			<BrushCleaning size={48} class="mx-auto mb-4 opacity-50" />
			<p>No sources found. Click "Add Source" to create your first source.</p>
		</div>
	{:else}
		<div class="overflow-x-auto rounded-lg border border-gray-200">
			<table class="table table-zebra">
				<thead>
					<tr>
						<th>Name</th>
						<th>Type</th>
						<th>Ingest URL</th>
						<th>Created</th>
						<th></th>
					</tr>
				</thead>
				<tbody>
					{#each data.allSources as source}
						<tr>
							<td class="font-medium">{source.name}</td>
							<td>
								<div class="flex items-center gap-2">
									{#if source.type === 'API Service'}
										<Network size={16} class="text-blue-500" />
									{:else}
										<Layers size={16} class="text-green-500" />
									{/if}
									{source.type}
								</div>
							</td>

							<!-- Ingest URL Column -->
							<td class="flex items-center gap-2 font-mono text-sm text-gray-500">
								<span class="max-w-[100px] truncate sm:max-w-[180px]">
									{source.uuid.slice(0, 8)}...
								</span>

								<button
									class="btn flex items-center gap-1 border-2 border-dashed btn-ghost btn-sm"
									onclick={() => copyUrl(source.uuid)}
									aria-label="Copy ingest URL"
								>
									{#if copiedMap[source.uuid]}
										<Check size={16} />
									{:else}
										<Copy size={16} />
									{/if}
								</button>
							</td>

							<td class="text-sm text-gray-500">
								{#if source.createdAt}
									{new Date(source.createdAt).toLocaleDateString()}
								{:else}
									-
								{/if}
							</td>

							<td>
								<a href={`/dash/sources/${source.id}`}>
									<button class="btn border-2 border-dashed text-red-600 btn-ghost btn-sm">
										<p>View</p>
										<ArrowRight size={16} />
									</button>
								</a>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</div>
