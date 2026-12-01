<script>
import { _ } from '@app/i18n';
import { link } from 'svelte-spa-router';
</script>

<div class="w-full min-h-full px-4 py-6 md:py-0 sm:px-6 md:grid md:items-center lg:px-8">
  <div class="max-w-max mx-auto -translate-y-1/2">
    <main class="sm:flex">
      <!-- <p class="text-4xl font-extrabold text-primary-600 sm:text-5xl">404</p> -->
      <!-- <div class="sm:ml-6"> -->
      <!-- <div class="sm:border-l sm:border-dark-200 sm:dark:border-dark-700 sm:pl-6"> -->
      <div>
        <div class="sm:pl-6 text-center">
          <h1 class="text-4xl font-thin tracking-tight sm:text-5xl">
            {$_('Not Found')}
          </h1>
          <p class="mt-1 text-base">
            {$_('Sorry, we couldn’t find the resource you’re looking for.')}
          </p>
        </div>
        <!-- <div class="mt-10 flex space-x-3 sm:border-l sm:border-transparent sm:pl-6">
          <a
            href="/"
            use:link
            class="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-xs text-white bg-primary-600 hover:bg-primary-700 focus:outline-hidden focus:ring-2 focus:ring-offset-2 focus:ring-primary-500">
            {$_('Go back home')}
          </a>
          <a
            target="_blank"
            href="https://github.com/MianSaleem/SmartPOSApp/issues"
            class="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-primary-700 bg-primary-100 hover:bg-primary-200 focus:outline-hidden focus:ring-2 focus:ring-offset-2 focus:ring-primary-500">
            {$_('Contact support')}
          </a>
        </div> -->
      </div>
    </main>
  </div>
</div>
