<script lang="ts">
	import type { ActionData, PageProps } from './$types';
	import { AtSign, Lock } from '@lucide/svelte';
	import { enhance } from '$app/forms';
	let { data, form }: PageProps = $props();
	let login_start = $state(false);
</script>

<svelte:head>
	<title>RedFlag — Secure Login</title>
</svelte:head>

<section
	class="flex min-h-screen w-full items-center justify-center bg-linear-to-br from-gray-50 via-gray-100 to-gray-200 p-6"
>
	<div
		class="flex w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-white text-gray-900 ring-1 ring-red-200 transition-all duration-300 md:flex-row"
		aria-labelledby="portal-title"
	>
		<!-- LEFT: Login form -->
		<div class="flex w-full flex-col justify-center p-8 sm:p-12 md:w-md">
			<header class="mb-8">
				<h1 id="portal-title" class="text-3xl font-semibold tracking-tight text-red-600">
					RedFlag
				</h1>
				<p class="mt-2 text-sm text-gray-600">
					Application-Level Intrusion Detection System <br /> Monitor • Detect • Prevent
				</p>
			</header>

			{#if form?.error }
				<p class="mb-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
					{@html form?.error}
				</p>
			{/if}

			<form
				method="POST"
				class="space-y-5"
				use:enhance={() => {
					login_start = true;
					return async ({ update }) => {
						await update();
						login_start = false;
					};
				}}
			>
				<input type="text" name="bottrap" id="bottrap" class="hidden" />

				<!-- Email -->
				<label class="block">
					<span class="mb-1 block text-sm font-medium text-gray-700">Email address</span>
					<div
						class="flex items-center gap-3 rounded-lg border border-gray-300 bg-gray-50 px-4 py-3 focus-within:border-red-500 focus-within:ring-2 focus-within:ring-red-500/40"
					>
						<AtSign size="18" class="text-gray-400" aria-hidden="true" />
						<input
							type="email"
							name="email"
							class="w-full bg-transparent text-sm focus:outline-none"
							placeholder="admin@redflag.io"
							required
							aria-label="Email address"
						/>
					</div>
				</label>

				<!-- Password -->
				<label class="block">
					<span class="mb-1 block text-sm font-medium text-gray-700">Password</span>
					<div
						class="flex items-center gap-3 rounded-lg border border-gray-300 bg-gray-50 px-4 py-3 focus-within:border-red-500 focus-within:ring-2 focus-within:ring-red-500/40"
					>
						<Lock size="18" class="text-gray-400" aria-hidden="true" />
						<input
							type="password"
							name="password"
							class="w-full bg-transparent text-sm focus:outline-none"
							placeholder="••••••••"
							required
							aria-label="Password"
						/>
					</div>
				</label>

				<!-- Submit -->
				<button
					type="submit"
					class="w-full rounded-lg bg-red-600 py-3 text-sm font-medium text-white shadow-sm transition-all hover:bg-red-700 focus:ring-2 focus:ring-red-600/40 focus:ring-offset-1 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
					disabled={login_start}
					aria-busy={login_start}
				>
					{#if login_start}
						<span class="loading loading-spinner" aria-hidden="true"></span> Verifying...
					{:else}
						Log In
					{/if}
				</button>

				<!-- Help / links -->
				<div
					class="mt-4 flex flex-col justify-end gap-2 text-sm text-gray-500 sm:flex-row sm:items-center sm:justify-end"
				>
					<div class="text-sm text-gray-600">
						New to RedFlag?
						<a class="font-medium text-red-600 hover:underline" href="/signup">Sign up</a>
					</div>
				</div>
			</form>
		</div>

		<!-- RIGHT: Branding / Visual -->
		<aside
			class="relative hidden flex-1 flex-col justify-between overflow-hidden bg-linear-to-br from-red-100 via-white to-gray-100 p-10 text-gray-700 md:flex"
		>
			<div
				class="absolute inset-0 animate-pulse bg-[linear-gradient(transparent_95%,rgba(0,0,0,0.03)_95%),linear-gradient(90deg,transparent_95%,rgba(0,0,0,0.03)_95%)] bg-size-[30px_30px]"
			></div>

			<div class="relative z-10">
				<h2 class="text-2xl font-semibold text-red-600">Threat Detection in Real Time</h2>
				<p class="mt-3 max-w-sm text-sm text-gray-600">
					RedFlag identifies intrusion attempts at the application level before they become
					breaches.
				</p>
			</div>

			<footer class="relative z-10 mt-auto text-sm text-gray-500">
				<div class="mt-3 text-xs text-gray-600">
					© {new Date().getFullYear()} RedFlag — All rights reserved.
				</div>
			</footer>
		</aside>
	</div>
</section>

<style>
	@media (max-width: 768px) {
		section {
			min-height: 100dvh;
			padding: 1.25rem;
		}
		aside {
			display: none;
		}
	}
	input:focus,
	button:focus {
		outline: none;
	}
</style>
