<template>
  <main>
    <section class="relative isolate overflow-hidden pb-16 pt-28 md:pb-20 md:pt-36">
      <div aria-hidden="true" class="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-br from-primary/10 via-transparent to-transparent"></div>
      <div class="container-page">
        <p class="text-sm font-semibold uppercase tracking-[0.18em] text-primary">{{ t('footer.services') }}</p>
        <h1 class="mt-4 text-4xl font-bold tracking-tight text-on-surface sm:text-5xl">{{ t('footer.services') }}</h1>
        <p class="mt-6 max-w-3xl text-base leading-relaxed text-on-surface-variant md:text-lg">{{ c.hero.intro }}</p>
        <div class="mt-8 flex flex-wrap gap-3">
          <a href="/#portfolio" class="btn-secondary">{{ t('hero.viewWork') }}</a>
          <a href="/#contact" class="btn-primary">{{ t('hero.getInTouch') }}</a>
        </div>
      </div>
    </section>

    <section class="section section-alt">
      <div class="container-page">
        <div class="grid gap-4 sm:grid-cols-2">
          <article v-for="item in c.about.services" :key="item.title" class="card p-6">
            <div class="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <span class="material-symbols-outlined text-[22px]">{{ item.icon }}</span>
            </div>
            <h2 class="mt-4 text-lg font-semibold text-on-surface">{{ item.title }}</h2>
            <p class="mt-2 text-sm leading-relaxed text-on-surface-variant">{{ item.body }}</p>
          </article>
        </div>
      </div>
    </section>
  </main>
</template>

<script setup lang="ts">
import { useSiteContent } from '~/composables/useSiteContent'
import { useI18n } from '~/composables/useI18n'

const { content: c, load } = useSiteContent()
const { t } = useI18n()
load()

useSeoMeta({
  title: () => `${t('footer.services')} | ${c.value.profile.name}`,
  description: () => c.value.hero.intro
})
</script>
