<script setup>
 defineProps({ data: { type: Object, required: true } });
 const canvas = useCanvas();
</script>

<template>
 <OrchardKitBlock class="or-sec or-faq" :data-tone="data.tone">
  <div class="or-wrap or-faq__in">
   <OrchardHead :data="data" />
   <div class="or-faq__list">
    <details v-for="(item, index) in data.items" :key="index" class="or-faq__item" :open="Boolean(canvas) || (data.first_open && index === 0) || undefined" data-motion-item>
     <summary class="or-faq__q"><TbText :data="data" :field="`items.${index}.q`" /><span class="or-faq__icon" aria-hidden="true"></span></summary>
     <TbText :data="data" :field="`items.${index}.a`" tag="p" class="or-faq__a" multiline />
    </details>
   </div>
  </div>
 </OrchardKitBlock>
</template>

<style>
 .or-faq__in { display: grid; grid-template-columns: 1fr 1.4fr; gap: clamp(32px, 6vw, 80px); align-items: start; }
 .or-faq__list { border-top: 1px solid var(--color-line); }
 .or-faq__item { border-bottom: 1px solid var(--color-line); }

 .or-faq__q {
  list-style: none;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 24px;
  padding: 22px 0;
  cursor: pointer;
  font-family: var(--font-display);
  font-size: calc(22 * var(--or-hu));
  font-weight: var(--or-heading-weight);
  line-height: 1.3;
  color: var(--color-ink);
 }

 .or-faq__q::-webkit-details-marker { display: none; }

 .or-faq__icon { flex: none; position: relative; width: 32px; height: 32px; border-radius: 50%; background: var(--color-sage); }
 .or-faq__icon::before,
 .or-faq__icon::after { content: ''; position: absolute; left: 50%; top: 50%; width: 12px; height: 2px; background: var(--color-leaf); transform: translate(-50%, -50%); }
 .or-faq__icon::after { transform: translate(-50%, -50%) rotate(90deg); transition: transform 0.2s; }
 .or-faq__item[open] .or-faq__icon::after { transform: translate(-50%, -50%) rotate(0deg); }

 .or-faq__a { margin: 0; padding: 0 56px 24px 0; white-space: pre-line; color: var(--color-body); }

 @media (max-width: 860px) {
  .or-faq__in { grid-template-columns: 1fr; }
  .or-faq__q { font-size: calc(20 * var(--or-hu)); }
  .or-faq__a { padding-right: 0; }
 }
</style>
