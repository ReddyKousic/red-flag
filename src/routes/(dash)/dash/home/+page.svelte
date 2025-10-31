<script lang="ts">
  import { onMount } from 'svelte';
  import {
    Chart,
    type ChartItem,
    registerables
  } from 'chart.js';
  import type { PageData } from './$types';
	import { Activity, AlertTriangle, Flag, Server, TrendingUp, Users } from '@lucide/svelte';
  


  export let data: PageData;

  let eventsByTypeChart: Chart;
  let eventsBySourceChart: Chart;
  let dailyEventsChart: Chart;
  let chartCanvas1: HTMLCanvasElement;
  let chartCanvas2: HTMLCanvasElement;
  let chartCanvas3: HTMLCanvasElement;

  onMount(() => {
    Chart.register(...registerables);

    // Red color palette for RedFlag
    const redPalette = {
      primary: '#dc2626', // red-600
      light: '#fecaca',   // red-200
      dark: '#991b1b',    // red-800
      accent: '#ef4444',  // red-500
      neutral: '#6b7280'  // gray-500
    };

    // 1. Events by Type Pie Chart
    if (chartCanvas1) {
      eventsByTypeChart = new Chart(chartCanvas1, {
        type: 'doughnut',
        data: {
          labels: data.charts.eventsByType.map(item => item.eventType),
          datasets: [{
            data: data.charts.eventsByType.map(item => item.count),
            backgroundColor: [
              redPalette.primary,
              '#f97316', '#eab308', '#22c55e',
              '#3b82f6', '#8b5cf6', '#ec4899',
              '#64748b', '#14b8a6', '#f59e0b'
            ],
            borderWidth: 1,
            borderColor: '#e5e7eb'
          }]
        },
        options: {
          responsive: true,
          cutout: '60%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: {
                color: '#374151',
                font: {
                  size: 11
                }
              }
            },
            title: {
              display: true,
              text: 'Events by Type',
              color: '#374151',
              font: {
                size: 14,
                weight: 'bold'
              }
            }
          }
        }
      });
    }

    // 2. Events by Source Bar Chart
    if (chartCanvas2) {
      eventsBySourceChart = new Chart(chartCanvas2, {
        type: 'bar',
        data: {
          labels: data.charts.eventsBySource.map(item => item.sourceName),
          datasets: [{
            label: 'Event Count',
            data: data.charts.eventsBySource.map(item => item.count),
            backgroundColor: data.charts.eventsBySource.map(item => 
              item.sourceType === 'API Service' ? redPalette.primary : redPalette.light
            ),
            borderColor: data.charts.eventsBySource.map(item => 
              item.sourceType === 'API Service' ? redPalette.dark : redPalette.primary
            ),
            borderWidth: 1
          }]
        },
        options: {
          responsive: true,
          plugins: {
            legend: {
              display: false
            },
            title: {
              display: true,
              text: 'Events by Source',
              color: '#374151',
              font: {
                size: 14,
                weight: 'bold'
              }
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              ticks: {
                color: '#6b7280'
              },
              grid: {
                color: '#f3f4f6'
              }
            },
            x: {
              ticks: {
                color: '#6b7280',
                maxRotation: 45
              },
              grid: {
                display: false
              }
            }
          }
        }
      });
    }

    // 3. Daily Events Line Chart
    if (chartCanvas3) {
      dailyEventsChart = new Chart(chartCanvas3, {
        type: 'line',
        data: {
          labels: data.charts.dailyEvents.map(item => {
            const date = new Date(item.date);
            return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          }),
          datasets: [{
            label: 'Daily Events',
            data: data.charts.dailyEvents.map(item => item.count),
            borderColor: redPalette.primary,
            backgroundColor: `${redPalette.light}40`,
            tension: 0.4,
            fill: true,
            borderWidth: 3
          }]
        },
        options: {
          responsive: true,
          plugins: {
            legend: {
              labels: {
                color: '#374151'
              }
            },
            title: {
              display: true,
              text: 'Daily Events (Last 30 Days)',
              color: '#374151',
              font: {
                size: 14,
                weight: 'bold'
              }
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              ticks: {
                color: '#6b7280'
              },
              grid: {
                color: '#f3f4f6'
              }
            },
            x: {
              ticks: {
                color: '#6b7280'
              },
              grid: {
                color: '#f3f4f6'
              }
            }
          }
        }
      });
    }

    return () => {
      eventsByTypeChart?.destroy();
      eventsBySourceChart?.destroy();
      dailyEventsChart?.destroy();
    };
  });

  function formatDate(date: string | Date) {
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function getEventTypeColor(eventType: string) {
    const colors: Record<string, string> = {
      'Login': 'bg-green-100 text-green-800 border-green-200',
      'Logout': 'bg-blue-100 text-blue-800 border-blue-200',
      'Forced Logout': 'bg-amber-100 text-amber-800 border-amber-200',
      'Session Mismatch': 'bg-amber-100 text-amber-800 border-amber-200',
      'Invalid Credentials': 'bg-red-100 text-red-800 border-red-200',
      'Token Expired': 'bg-amber-100 text-amber-800 border-amber-200',
      'Access Attempt': 'bg-blue-100 text-blue-800 border-blue-200',
      'Permission Denied': 'bg-red-100 text-red-800 border-red-200',
      'Session Created': 'bg-green-100 text-green-800 border-green-200',
      'Session Ended': 'bg-blue-100 text-blue-800 border-blue-200',
      'API Request': 'bg-purple-100 text-purple-800 border-purple-200',
      'API Response': 'bg-purple-100 text-purple-800 border-purple-200',
      'Heartbeat': 'bg-gray-100 text-gray-800 border-gray-200',
      'System Error': 'bg-red-100 text-red-800 border-red-200'
    };
    return colors[eventType] || 'bg-gray-100 text-gray-800 border-gray-200';
  }
</script>

<svelte:head>
  <title>Dashboard - RedFlag</title>
</svelte:head>

<div class="min-h-screen bg-gray-50 p-4">
  <div class="max-w-7xl mx-auto">
   

    <!-- Metric Cards -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
      <!-- Total Events -->
      <div class="bg-white rounded-lg border border-gray-200 p-4">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm font-medium text-gray-600">Total Events</p>
            <p class="text-2xl font-bold text-gray-900">{data.metrics.totalEvents.toLocaleString()}</p>
          </div>
          <div class="p-2 bg-red-50 rounded-lg">
            <Activity class="w-6 h-6 text-red-600" />
          </div>
        </div>
      </div>

      <!-- Today's Events -->
      <div class="bg-white rounded-lg border border-gray-200 p-4">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm font-medium text-gray-600">Today's Events</p>
            <p class="text-2xl font-bold text-gray-900">{data.metrics.todayEvents.toLocaleString()}</p>
          </div>
          <div class="p-2 bg-red-50 rounded-lg">
            <TrendingUp class="w-6 h-6 text-red-600" />
          </div>
        </div>
      </div>

      <!-- Active Sources -->
      <div class="bg-white rounded-lg border border-gray-200 p-4">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm font-medium text-gray-600">Active Sources</p>
            <p class="text-2xl font-bold text-gray-900">{data.metrics.totalSources}</p>
          </div>
          <div class="p-2 bg-red-50 rounded-lg">
            <Server class="w-6 h-6 text-red-600" />
          </div>
        </div>
      </div>

      <!-- Total Users -->
      <div class="bg-white rounded-lg border border-gray-200 p-4">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm font-medium text-gray-600">Total Users</p>
            <p class="text-2xl font-bold text-gray-900">{data.metrics.totalUsers}</p>
          </div>
          <div class="p-2 bg-red-50 rounded-lg">
            <Users class="w-6 h-6 text-red-600" />
          </div>
        </div>
      </div>

      <!-- Security Events -->
      <div class="bg-white rounded-lg border border-gray-200 p-4">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-sm font-medium text-gray-600">Security Events</p>
            <p class="text-2xl font-bold text-red-600">{data.metrics.securityEvents}</p>
          </div>
          <div class="p-2 bg-red-50 rounded-lg">
            <AlertTriangle class="w-6 h-6 text-red-600" />
          </div>
        </div>
      </div>
    </div>

    <!-- Charts Grid -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
      <!-- Events by Type -->
      <div class="bg-white rounded-lg border border-gray-200 p-6">
        <h2 class="text-lg font-semibold text-gray-900 mb-4">Events by Type</h2>
        <div class="h-80">
          <canvas bind:this={chartCanvas1} />
        </div>
      </div>

      <!-- Daily Events Timeline -->
      <div class="bg-white rounded-lg border border-gray-200 p-6">
        <h2 class="text-lg font-semibold text-gray-900 mb-4">Daily Events Trend</h2>
        <div class="h-80">
          <canvas bind:this={chartCanvas3} />
        </div>
      </div>

      <!-- Events by Source -->
      <div class="bg-white rounded-lg border border-gray-200 p-6 lg:col-span-2">
        <h2 class="text-lg font-semibold text-gray-900 mb-4">Events by Source</h2>
        <div class="h-80">
          <canvas bind:this={chartCanvas2} />
        </div>
      </div>
    </div>

    <!-- Recent Events Table -->
    <div class="bg-white rounded-lg border border-gray-200 overflow-hidden">
      <div class="p-6 border-b border-gray-200">
        <h2 class="text-lg font-semibold text-gray-900">Recent Events</h2>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full">
          <thead>
            <tr class="bg-gray-50 border-b border-gray-200">
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Event</th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Source</th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">IP Address</th>
              <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Timestamp</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-200">
            {#each data.recentEvents as event}
              <tr class="hover:bg-gray-50">
                <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{event.eventName}</td>
                <td class="px-6 py-4 whitespace-nowrap">
                  <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border {getEventTypeColor(event.eventType)}">
                    {event.eventType}
                  </span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{event.sourceName}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{event.ownerEmail || 'N/A'}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{event.ipAddress || 'N/A'}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{formatDate(event.createdAt)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>
  </div>
</div>

<style>
  canvas {
    max-width: 100%;
    height: auto;
  }
</style>