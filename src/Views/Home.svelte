<script lang="ts">
import dayjs from 'dayjs';
import { onMount, tick } from 'svelte';
import { fly } from 'svelte/transition';
// import { LinkedChart } from 'svelte-tiny-linked-charts';

import SvelteHeatmap from '@helpers/heatmap/SvelteHeatmap.svelte';

import { _ } from '@app/i18n';
import { _sale } from '@stores/Sale';
import Modal from '@shared/Modal.svelte';
import { AppUser } from '@stores/AppUser';
import { _state } from '@stores/AppState';
import { _expense } from '@stores/Expense';
import { _payment } from '@stores/Payment';
// import { weekData } from '@stores/AppData';
import { _purchase } from '@stores/Purchase';
import { twColors } from '@helpers/twColors';
// import Dropdown from '@shared/Dropdown.svelte';
import Loading from '@app/Shared/Loading.svelte';
import Tiles from '@components/Home/Tiles.svelte';
import { format_decimal, format_number } from '@helpers/helpers';

let years = [];
let data = null;
let week = null;
let loading = true;
let year = dayjs();
let loading2 = true;
let month = dayjs();
let selectYear = false;
let selectMonth = false;
let fontColor = '#404040';
let emptyColor = '#f5f5f4';

let acolors = [
  twColors.green[200],
  twColors.green[300],
  twColors.green[400],
  twColors.green[500],
  twColors.green[600],
  twColors.green[700],
  twColors.green[800],
  twColors.green[900],
];
let scolors = [
  twColors.primary[200],
  twColors.primary[300],
  twColors.primary[400],
  twColors.primary[500],
  twColors.primary[600],
  twColors.primary[700],
  twColors.primary[800],
  twColors.primary[900],
];
let pcolors = [
  twColors.yellow[200],
  twColors.yellow[300],
  twColors.yellow[400],
  twColors.yellow[500],
  twColors.yellow[600],
  twColors.yellow[700],
  twColors.yellow[800],
  twColors.yellow[900],
];
let ecolors = [
  twColors.purple[200],
  twColors.purple[300],
  twColors.purple[400],
  twColors.purple[500],
  twColors.purple[600],
  twColors.purple[700],
  twColors.purple[800],
  twColors.purple[900],
];

let months = [
  dayjs().month(0).format('MMM'),
  dayjs().month(1).format('MMM'),
  dayjs().month(2).format('MMM'),
  dayjs().month(3).format('MMM'),
  dayjs().month(4).format('MMM'),
  dayjs().month(5).format('MMM'),
  dayjs().month(6).format('MMM'),
  dayjs().month(7).format('MMM'),
  dayjs().month(8).format('MMM'),
  dayjs().month(9).format('MMM'),
  dayjs().month(10).format('MMM'),
  dayjs().month(11).format('MMM'),
];

onMount(async () => {
  for (let i = 2021; i < year.year() + 2; i++) {
    years.push(i);
  }
  if (years.length > 16) {
    years.splice(0, years.length - 16);
  }
  if (years.length % 4 != 0) {
    for (let i = 0; i < 4; i++) {
      if (years.length % 4 == 0) {
        break;
      }
      years[years.length] = Number(years[years.length - 1]) + 1;
    }
  }
  if (document.documentElement.classList.contains('dark')) {
    acolors.reverse();
    scolors.reverse();
    pcolors.reverse();
    ecolors.reverse();
    fontColor = '#e5e5e5';
    emptyColor = '#171717';
  }
  await WeekData();
  await YearData();
});

AppUser.subscribe(async () => {
  await tick();
  await WeekData();
  await YearData();
});

async function WeekData() {
  let start_date = month.date(1).format('YYYY-MM-DD');
  let end_date = month.date(month.daysInMonth()).add(1, 'day').format('YYYY-MM-DD');
  week = { sales: {}, expenses: {}, payments: {}, purchases: {} };
  week.sales = await _sale.$getFrom(start_date, end_date, $AppUser);
  week.expenses = await _expense.$getFrom(start_date, end_date, $AppUser);
  week.payments = await _payment.$getFrom(start_date, end_date, $AppUser);
  week.purchases = await _purchase.$getFrom(start_date, end_date, $AppUser);
  loading = false;
}

async function YearData() {
  loading2 = true;
  let s = year.startOf('year');
  let sd = year.startOf('year').format('YYYY-MM-DD');
  let ed = year.endOf('year').add(1, 'day').format('YYYY-MM-DD');
  data = { sales: [], expenses: [], payments: [], purchases: [] };
  let sales = await _sale.$getFrom(sd, ed, $AppUser);
  let expenses = await _expense.$getFrom(sd, ed, $AppUser);
  let payments = await _payment.$getFrom(sd, ed, $AppUser);
  let purchases = await _purchase.$getFrom(sd, ed, $AppUser);
  let date = sd.split('-');
  date[1] = 0;
  for (let i = 0; i < 12; i++) {
    let days = s.add(i, 'month').daysInMonth();
    date[1]++;
    date[2] = 0;
    for (let r = 0; r < days; r++) {
      date[2]++;
      let dd = date[0] + '-' + (date[1] < 10 ? '0' + date[1] : date[1]) + '-' + (date[2] < 10 ? '0' + date[2] : date[2]);
      // data.sales[dd] = data.sales[dd] ? { date: new Date(dd), value: format_decimal(data.sales[dd]) } : { date: new Date(dd), value: 0 };
      // data.expenses[dd] = data.expenses[dd]
      //   ? { date: new Date(dd), value: format_decimal(data.expenses[dd]) }
      //   : { date: new Date(dd), value: 0 };
      // data.purchases[dd] = data.purchases[dd]
      //   ? { date: new Date(dd), value: format_decimal(data.purchases[dd]) }
      //   : { date: new Date(dd), value: 0 };
      // if (!data.sales[dd]) {
      //   data.sales[dd] = 0;
      // }
      // if (!data.expenses[dd]) {
      //   data.expenses[dd] = 0;
      // }
      // if (!data.purchases[dd]) {
      //   data.purchases[dd] = 0;
      // }
      if (!sales[dd]) {
        data.sales.push({ date: new Date(dd), value: 0 });
      } else {
        data.sales.push({ date: new Date(dd), value: format_decimal(sales[dd]) });
      }
      if (!expenses[dd]) {
        data.expenses.push({ date: new Date(dd), value: 0 });
      } else {
        data.expenses.push({ date: new Date(dd), value: format_decimal(expenses[dd]) });
      }
      if (!payments[dd]) {
        data.payments.push({ date: new Date(dd), value: 0 });
      } else {
        data.payments.push({ date: new Date(dd), value: format_decimal(payments[dd]) });
      }
      if (!purchases[dd]) {
        data.purchases.push({ date: new Date(dd), value: 0 });
      } else {
        data.purchases.push({ date: new Date(dd), value: format_decimal(purchases[dd]) });
      }
    }
  }
  // data.sales = Object.keys(data.sales).map(d => ({ date: new Date(d), value: data.sales[d] }));
  // data.expenses = Object.keys(data.expenses).map(d => ({ date: new Date(d), value: data.expenses[d] }));
  // data.purchases = Object.keys(data.purchases).map(d => ({ date: new Date(d), value: data.purchases[d] }));
  loading2 = false;
}

async function changeMonth(m: any) {
  month = dayjs().month(months.indexOf(m)).year(year.year());
  selectMonth = false;
  await tick();
  await WeekData();
}

async function changeYear(y: any) {
  year = dayjs().year(y);
  month = dayjs().month(month.month()).year(year.year());
  selectYear = false;
  await tick();
  await WeekData();
  await YearData();
}
</script>

<svelte:head>
  <title>{$_('Home')} - {window.app_title}</title>
</svelte:head>

<div id="page" class="page" out:fly|global={{ duration: 100, y: 25 }} in:fly|global={{ duration: 200, y: 25, delay: 100 }}>
  <!-- <div class="border-b border-dark-200 dark:border-dark-700 px-4 py-2 flex items-center justify-between sm:px-6">
    <div class="flex-1 min-w-0 py-2">
      <h1 class="text-lg font-medium leading-6 sm:truncate">{$_('Home')}</h1>
    </div>
  </div> -->

  <div class="mt-6 px-4 sm:px-6">
    {#if loading}
      <Loading height="h-page" size="w-10 h-10" />
    {:else}
      <h2 class="flex items-center justify-between text-xs font-medium tracking-wide uppercase">
        {month.format('MMMM YYYY')}
        <button type="button" class="focus:ring-0 focus:outline-hidden" on:click={() => (selectMonth = true)}> {$_('Change')} </button>
      </h2>
      <ul class="my-3 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
        <li class="relative col-span-1 flex rounded-md">
          <!-- <LinkedChart week="{week?.sales}" /> -->
          <Tiles
            icon="sales"
            main={format_number(Object.keys(week.sales).reduce((a, k) => a + Number(week.sales[k]), 0))}
            sub={$_('Sales')}
            bg="bg-primary-500"
          />
        </li>
        <li class="relative col-span-1 flex rounded-md">
          <Tiles
            icon="purchases"
            main={format_number(Object.keys(week.purchases).reduce((a, k) => a + Number(week.purchases[k]), 0))}
            sub={$_('Purchases')}
            bg="bg-yellow-500"
          />
        </li>
        <li class="relative col-span-1 flex rounded-md">
          <Tiles
            icon="expenses"
            main={format_number(Object.keys(week.expenses).reduce((a, k) => a + Number(week.expenses[k]), 0))}
            sub={$_('Expenses')}
            bg="bg-purple-500"
          />
        </li>
        <li class="relative col-span-1 flex rounded-md">
          <Tiles
            icon="payments"
            main={format_number(Object.keys(week.payments).reduce((a, k) => a + Number(week.payments[k]), 0))}
            sub={$_('Payments')}
            bg="bg-green-500"
          />
        </li>
      </ul>
    {/if}
    {#if !loading && loading2}
      <Loading height="h-96" size="w-10 h-10" />
    {:else if !loading}
      <!-- <h2 class="mt-6 text-xs font-medium uppercase tracking-wide">{$_('Year Overview')}</h2> -->
      <div class="mt-6">
        <h2 class="text-xs font-medium tracking-wide uppercase">
          <div class="flex items-center justify-between">
            {year.format('YYYY')}
            <button type="button" class="focus:ring-0 focus:outline-hidden" on:click={() => (selectYear = true)}> {$_('Change')} </button>
          </div>
        </h2>
        <ul class="my-3 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
          <li class="relative col-span-1 flex rounded-md">
            <!-- <LinkedChart week="{week?.sales}" /> -->
            <Tiles
              icon="sales"
              main={format_number(data.sales.reduce((a, k) => a + Number(k.value), 0))}
              sub={$_('Sales')}
              bg="bg-primary-600"
            />
          </li>
          <li class="relative col-span-1 flex rounded-md">
            <Tiles
              icon="purchases"
              main={format_number(data.purchases.reduce((a, k) => a + Number(k.value), 0))}
              sub={$_('Purchases')}
              bg="bg-yellow-600"
            />
          </li>
          <li class="relative col-span-1 flex rounded-md">
            <Tiles
              icon="expenses"
              main={format_number(data.expenses.reduce((a, k) => a + Number(k.value), 0))}
              sub={$_('Expenses')}
              bg="bg-purple-600"
            />
          </li>
          <li class="relative col-span-1 flex rounded-md">
            <Tiles
              icon="payments"
              main={format_number(data.payments.reduce((a, k) => a + Number(k.value), 0))}
              sub={$_('Payments')}
              bg="bg-green-600"
            />
          </li>
        </ul>
        <h2 class="mt-8 text-center text-xs font-medium tracking-wide uppercase">
          {$_('Sales')} (<button type="button" class="focus:ring-0 focus:outline-hidden" on:click={() => (selectYear = true)}>
            {year.format('YYYY')}
          </button>)
        </h2>
        <SvelteHeatmap
          fontSize={7}
          cellRadius={2}
          view={'weekly'}
          colors={scolors}
          data={data.sales}
          dayLabelWidth={20}
          allowOverflow={false}
          fontColor={fontColor}
          monthLabelHeight={10}
          emptyColor={emptyColor}
          endDate={year.endOf('year').toDate()}
          startDate={year.startOf('year').toDate()}
          tooltipUnit={{ single: $_('Sale'), plural: $_('Sales') }}
        />
        <!-- tooltipUnit="{{ single: 'sale', plural: 'sales' }}" -->
        <!-- emptyColor="{'#404040'}" -->
        <!-- colors="{['#eef2ff', '#e0e7ff', '#c7d2fe', '#a5b4fc', '#818cf8', '#6366f1', '#4f46e5', '#4338ca', '#3730a3', '#312e81']}" -->

        <div class="mt-6">
          <h2 class="text-center text-xs font-medium tracking-wide uppercase">
            {$_('Purchases')} (<button type="button" class="focus:ring-0 focus:outline-hidden" on:click={() => (selectYear = true)}>
              {year.format('YYYY')}
            </button>)
          </h2>
          <SvelteHeatmap
            fontSize={7}
            cellRadius={2}
            view={'weekly'}
            colors={pcolors}
            dayLabelWidth={20}
            allowOverflow={false}
            data={data.purchases}
            fontColor={fontColor}
            monthLabelHeight={10}
            emptyColor={emptyColor}
            endDate={year.endOf('year').toDate()}
            startDate={year.startOf('year').toDate()}
            tooltipUnit={{ single: $_('Purchase'), plural: $_('Purchases') }}
          />
          <!-- <SvelteHeatmap
          allowOverflow="{true}"
          cellGap="{2}"
          cellRadius="{2}"
          data="{Object.keys(data.purchases).map(d => ({ date: new Date(d), value: data.purchases[d] }))}"
          dayLabelWidth="{20}"
          endDate="{year.toDate()}"
          monthGap="{10}"
          monthLabelHeight="{20}"
          colors="{acolors}"
          fontColor="{fontColor}"
          emptyColor="{emptyColor}"
          startDate="{year.startOf('year').toDate()}"
          view="{'monthly'}" /> -->
        </div>

        <div class="mt-6">
          <h2 class="text-center text-xs font-medium tracking-wide uppercase">
            {$_('Expenses')} (<button type="button" class="focus:ring-0 focus:outline-hidden" on:click={() => (selectYear = true)}>
              {year.format('YYYY')}
            </button>)
          </h2>
          <SvelteHeatmap
            fontSize={7}
            cellRadius={2}
            view={'weekly'}
            colors={ecolors}
            dayLabelWidth={20}
            data={data.expenses}
            allowOverflow={false}
            fontColor={fontColor}
            monthLabelHeight={10}
            emptyColor={emptyColor}
            endDate={year.endOf('year').toDate()}
            startDate={year.startOf('year').toDate()}
            tooltipUnit={{ single: $_('Expense'), plural: $_('Expenses') }}
          />
        </div>

        <div class="mt-6">
          <h2 class="text-center text-xs font-medium tracking-wide uppercase">
            {$_('Payments')} (<button type="button" class="focus:ring-0 focus:outline-hidden" on:click={() => (selectYear = true)}>
              {year.format('YYYY')}
            </button>)
          </h2>
          <SvelteHeatmap
            fontSize={7}
            cellRadius={2}
            view={'weekly'}
            colors={acolors}
            dayLabelWidth={20}
            data={data.payments}
            allowOverflow={false}
            fontColor={fontColor}
            monthLabelHeight={10}
            emptyColor={emptyColor}
            endDate={year.endOf('year').toDate()}
            startDate={year.startOf('year').toDate()}
            tooltipUnit={{ single: $_('Payment'), plural: $_('Payments') }}
          />
        </div>
      </div>
    {/if}
  </div>

  <!-- <div class="mt-8">
    <div class="align-middle inline-block min-w-full border-b border-dark-200 dark:border-dark-700">
      <table class="min-w-full">
        <thead>
          <tr class="border-t border-dark-200 dark:border-dark-700">
            <th
              class="px-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white ltr:text-left rtl:text-right text-xs font-medium  uppercase tracking-wider">
              <span class="lg:pl-2">Project</span>
            </th>
            <th
              class="px-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white ltr:text-left rtl:text-right text-xs font-medium  uppercase tracking-wider">
              Members
            </th>
            <th
              class="hidden md:table-cell px-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white ltr:text-right rtl:text-left text-xs font-medium  uppercase tracking-wider">
              Last updated
            </th>
            <th
              class="pr-6 py-3 border-b border-dark-200 dark:border-dark-700 bg-dark-50 dark:bg-dark-900 print:dark:bg-white ltr:text-right rtl:text-left text-xs font-medium  uppercase tracking-wider"
            ></th>
          </tr>
        </thead>
        <tbody class="bg-white dark:bg-dark-800 print:dark:bg-white divide-y divide-dark-100 dark:divide-dark-700">
          <tr>
            <td class="px-6 py-3 max-w-0 w-full whitespace-nowrap text-sm font-medium">
              <div class="flex items-center space-x-3 lg:pl-2">
                <div class="shrink-0 w-2.5 h-2.5 rounded-full bg-yellow-600" aria-hidden="true"></div>
                <a href="/#" class="truncate hover:text-dark-600">
                  <span>
                    GraphQL API
                    <span class=" font-normal">in Engineering</span>
                  </span>
                </a>
              </div>
            </td>
            <td class="px-6 py-3 text-sm  font-medium">
              <div class="flex items-center space-x-2">
                <div class="flex shrink-0 -space-x-1">
                  <img
                    class="max-w-none h-6 w-6 rounded-full ring-2 ring-white dark:ring-dark-700"
                    src="https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80"
                    alt="Dries Vincent" />

                  <img
                    class="max-w-none h-6 w-6 rounded-full ring-2 ring-white dark:ring-dark-700"
                    src="https://images.unsplash.com/photo-1517841905240-472988babdf9?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80"
                    alt="Lindsay Walton" />

                  <img
                    class="max-w-none h-6 w-6 rounded-full ring-2 ring-white dark:ring-dark-700"
                    src="https://images.unsplash.com/photo-1438761681033-6461ffad8d80?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80"
                    alt="Courtney Henry" />

                  <img
                    class="max-w-none h-6 w-6 rounded-full ring-2 ring-white dark:ring-dark-700"
                    src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80"
                    alt="Tom Cook" />
                </div>

                <span class="shrink-0 text-xs leading-5 font-medium">+8</span>
              </div>
            </td>
            <td class="hidden md:table-cell px-6 py-3 whitespace-nowrap text-sm text-right"> March 17, 2020 </td>
            <td class="pr-6">
              <Dropdown />
            </td>
          </tr>
          <tr>
            <td class="px-6 py-3 max-w-0 w-full whitespace-nowrap text-sm font-medium">
              <div class="flex items-center space-x-3 lg:pl-2">
                <div class="shrink-0 w-2.5 h-2.5 rounded-full bg-yellow-600" aria-hidden="true"></div>
                <a href="/#" class="truncate hover:text-dark-600">
                  <span>
                    GraphQL API
                    <span class=" font-normal">in Engineering</span>
                  </span>
                </a>
              </div>
            </td>
            <td class="px-6 py-3 text-sm  font-medium">
              <div class="flex items-center space-x-2">
                <div class="flex shrink-0 -space-x-1">
                  <img
                    class="max-w-none h-6 w-6 rounded-full ring-2 ring-white dark:ring-dark-700"
                    src="https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80"
                    alt="Dries Vincent" />

                  <img
                    class="max-w-none h-6 w-6 rounded-full ring-2 ring-white dark:ring-dark-700"
                    src="https://images.unsplash.com/photo-1517841905240-472988babdf9?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80"
                    alt="Lindsay Walton" />

                  <img
                    class="max-w-none h-6 w-6 rounded-full ring-2 ring-white dark:ring-dark-700"
                    src="https://images.unsplash.com/photo-1438761681033-6461ffad8d80?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80"
                    alt="Courtney Henry" />

                  <img
                    class="max-w-none h-6 w-6 rounded-full ring-2 ring-white dark:ring-dark-700"
                    src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-1.2.1&ixid=eyJhcHBfaWQiOjEyMDd9&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80"
                    alt="Tom Cook" />
                </div>

                <span class="shrink-0 text-xs leading-5 font-medium">+8</span>
              </div>
            </td>
            <td class="hidden md:table-cell px-6 py-3 whitespace-nowrap text-sm text-right"> March 17, 2020 </td>
            <td class="pr-6">
              <Dropdown />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div> -->
</div>

{#if selectMonth}
  <Modal on:close={() => (selectMonth = false)}>
    <h3 class="-mt-2 mb-6 text-lg leading-6 font-medium">{$_('Select Month')}</h3>
    <div class="flex flex-wrap justify-center gap-6">
      {#each months as m}
        <button
          type="button"
          style="min-width: 80px;"
          on:click={() => changeMonth(m)}
          class="rounded-md border px-5 py-3 {month.format('MMM') == m
            ? 'bg-primary-600 border-primary-600 dark:border-primary-600 cursor-default text-white'
            : 'dark:border-dark-700 hover:bg-dark-300 dark:hover:bg-dark-700'}"
        >
          {m}
        </button>
      {/each}
    </div>
  </Modal>
{/if}

{#if selectYear}
  <Modal on:close={() => (selectYear = false)}>
    <h3 class="-mt-2 mb-6 text-lg leading-6 font-medium">{$_('Select Year')}</h3>
    <div class="flex flex-wrap justify-center gap-6">
      {#each years as y}
        <button
          type="button"
          style="min-width: 80px;"
          on:click={() => changeYear(y)}
          class="rounded-md border px-5 py-3 {year.year() == y
            ? 'bg-primary-600 border-primary-600 dark:border-primary-600 text-white'
            : 'dark:border-dark-700 hover:bg-dark-300 dark:hover:bg-dark-700'}"
        >
          {y}
        </button>
      {/each}
    </div>
  </Modal>
{/if}
