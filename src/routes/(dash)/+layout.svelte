<script lang="ts">
	import type { LayoutProps } from '../$types';
	import { Home, Users, FileText, Settings, House } from '@lucide/svelte';
	import { page } from '$app/stores';
	import { enhance } from '$app/forms';

	let { data, children }: LayoutProps = $props();

	const menuItems = [
		{ name: 'Home', icon: House, route: '/dash/home' },
		{ name: 'Sources', icon: Users, route: '/dash/sources' }
	];

	function isActive(currentPath: string, menuRoute: string) {
		if (menuRoute === '/dash/home') {
			return currentPath === '/dash/home';
		}
		return currentPath.startsWith(menuRoute);
	}
</script>

<div class="flex min-h-screen bg-linear-to-br from-gray-50 via-gray-100 to-gray-200 text-gray-900">
	<!-- Sidebar -->
	<aside
		class="flex w-64 flex-col rounded-r-2xl bg-white shadow-sm ring-1 ring-red-200 transition-all duration-300"
	>
		<!-- Brand -->
		<div class="flex items-center justify-between border-b border-gray-200 p-6">
			<h1 class="text-2xl font-semibold tracking-tight text-red-600">RedFlag</h1>
		</div>

		<!-- Menu -->
		<nav class="flex-1 space-y-2 px-4 py-6">
			{#each menuItems as item}
				<a
					href={item.route}
				
					class="flex items-center gap-3 rounded-lg px-4 py-2 text-sm font-medium transition-all hover:bg-red-50 focus:bg-red-100 {isActive($page.url.pathname, item.route) ? 'bg-red-50 text-red-600' : 'text-gray-700 hover:text-red-600'}"
				>
					<item.icon class="h-5 w-5 {isActive($page.url.pathname, item.route) ? 'text-red-600' : 'text-gray-400'}" />
					<span>{item.name}</span>
					{#if isActive($page.url.pathname, item.route)}
						<div class="ml-auto w-2 h-2 bg-red-600 rounded-full"></div>
					{/if}
				</a>
			{/each}
		</nav>

		<!-- Footer -->
		<footer class="border-t border-gray-100 p-4 text-xs text-gray-500">
			© {new Date().getFullYear()} RedFlag
		</footer>
	</aside>

	<!-- Main Content -->
	<main class="flex-1 overflow-auto p-8">
		{@render children()}
	</main>
</div>